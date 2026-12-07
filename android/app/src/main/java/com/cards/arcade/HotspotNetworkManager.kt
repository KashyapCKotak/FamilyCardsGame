package com.cards.arcade

import android.content.Context
import android.net.wifi.WifiManager
import android.util.Log
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.*
import java.net.*
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Handles zero-internet Hotspot / Local Wi-Fi multiplayer:
 * - Host runs a lightweight TCP JSON-line server + UDP broadcast beacon
 * - Clients discover rooms via UDP beacon (or direct IP connect) and exchange JSON-line messages
 */
class HotspotNetworkManager(
    private val context: Context,
    private val onEventToWebView: (eventType: String, payloadJson: String) -> Unit
) {
    companion object {
        private const val TAG = "HotspotNet"
        const val TCP_PORT = 45455
        const val UDP_PORT = 45454
    }

    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    // Host state
    private var serverSocket: ServerSocket? = null
    private var hostJob: Job? = null
    private var beaconJob: Job? = null
    private val clients = ConcurrentHashMap<String, ClientConn>()
    private var currentRoomInfo: JSONObject? = null

    // Client state
    private var clientSocket: Socket? = null
    private var clientWriter: BufferedWriter? = null
    private var clientJob: Job? = null

    // Discovery state
    private var discoveryJob: Job? = null
    private var multicastLock: WifiManager.MulticastLock? = null
    private val discoveredRooms = ConcurrentHashMap<String, Pair<Long, JSONObject>>()

    private data class ClientConn(
        val id: String,
        val socket: Socket,
        val writer: BufferedWriter
    )

    fun getLocalIpAddresses(): List<String> {
        val ips = mutableListOf<String>()
        try {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return ips
            for (intf in interfaces) {
                if (!intf.isUp || intf.isLoopback) continue
                for (addr in intf.inetAddresses) {
                    if (addr is Inet4Address && !addr.isLoopbackAddress) {
                        val ip = addr.hostAddress ?: continue
                        if (!ip.startsWith("127.")) {
                            // Prioritize typical Wi-Fi / Hotspot interfaces first
                            if (intf.name.contains("ap", true) ||
                                intf.name.contains("wlan", true) ||
                                intf.name.contains("swlan", true)
                            ) {
                                ips.add(0, ip)
                            } else {
                                ips.add(ip)
                            }
                        }
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "IP lookup error", e)
        }
        return ips.distinct()
    }

    fun startHost(roomCode: String, hostName: String, gameId: String) {
        stopAll()
        val ips = getLocalIpAddresses()
        val primaryIp = ips.firstOrNull() ?: "192.168.43.1"

        currentRoomInfo = JSONObject().apply {
            put("roomCode", roomCode)
            put("hostName", hostName)
            put("gameId", gameId)
            put("ip", primaryIp)
            put("allIps", JSONArray(ips))
            put("port", TCP_PORT)
        }

        hostJob = scope.launch {
            try {
                val ss = ServerSocket()
                ss.reuseAddress = true
                ss.bind(InetSocketAddress(TCP_PORT))
                serverSocket = ss

                emitEvent("host_started", currentRoomInfo.toString())

                while (isActive) {
                    val sock = ss.accept()
                    sock.tcpNoDelay = true
                    val clientId = "c_${System.currentTimeMillis()}_${sock.port}"
                    val writer = BufferedWriter(OutputStreamWriter(sock.getOutputStream(), Charsets.UTF_8))
                    val conn = ClientConn(clientId, sock, writer)
                    clients[clientId] = conn

                    launch {
                        handleHostClient(conn)
                    }
                }
            } catch (e: Exception) {
                if (isActive) {
                    Log.e(TAG, "Host server error", e)
                    emitEvent("net_error", JSONObject().put("message", e.message ?: "Host error").toString())
                }
            }
        }

        beaconJob = scope.launch {
            var udpSocket: DatagramSocket? = null
            try {
                udpSocket = DatagramSocket()
                udpSocket.broadcast = true
                while (isActive) {
                    val room = currentRoomInfo
                    if (room != null) {
                        val payload = JSONObject().apply {
                            put("magic", "CARD_ARCADE_V1")
                            put("roomCode", room.optString("roomCode"))
                            put("hostName", room.optString("hostName"))
                            put("gameId", room.optString("gameId"))
                            put("port", TCP_PORT)
                            put("playerCount", clients.size + 1)
                        }.toString().toByteArray(Charsets.UTF_8)

                        val targets = getBroadcastAddresses()
                        for (addr in targets) {
                            try {
                                val pkt = DatagramPacket(payload, payload.size, addr, UDP_PORT)
                                udpSocket.send(pkt)
                            } catch (_: Exception) {
                            }
                        }
                    }
                    delay(1000)
                }
            } catch (e: Exception) {
                Log.w(TAG, "Beacon stopped: ${e.message}")
            } finally {
                udpSocket?.close()
            }
        }
    }

    fun updateHostMeta(gameId: String, hostName: String) {
        currentRoomInfo?.let {
            it.put("gameId", gameId)
            it.put("hostName", hostName)
        }
    }

    private suspend fun handleHostClient(conn: ClientConn) {
        try {
            val reader = BufferedReader(InputStreamReader(conn.socket.getInputStream(), Charsets.UTF_8))
            emitEvent("client_connected", JSONObject().put("clientId", conn.id).toString())
            while (currentCoroutineContext().isActive) {
                val line = reader.readLine() ?: break
                if (line.isNotBlank()) {
                    val wrapper = JSONObject().apply {
                        put("clientId", conn.id)
                        put("msg", JSONObject(line))
                    }
                    emitEvent("host_message", wrapper.toString())
                }
            }
        } catch (e: Exception) {
            Log.d(TAG, "Client ${conn.id} disconnected: ${e.message}")
        } finally {
            clients.remove(conn.id)
            try { conn.socket.close() } catch (_: Exception) {}
            emitEvent("client_disconnected", JSONObject().put("clientId", conn.id).toString())
        }
    }

    fun sendToClient(clientId: String, jsonPayload: String) {
        val conn = clients[clientId] ?: return
        scope.launch {
            try {
                synchronized(conn.writer) {
                    conn.writer.write(jsonPayload)
                    conn.writer.newLine()
                    conn.writer.flush()
                }
            } catch (e: Exception) {
                Log.w(TAG, "Send to client failed: ${e.message}")
            }
        }
    }

    fun broadcastFromHost(jsonPayload: String) {
        val list = clients.values.toList()
        scope.launch {
            for (conn in list) {
                try {
                    synchronized(conn.writer) {
                        conn.writer.write(jsonPayload)
                        conn.writer.newLine()
                        conn.writer.flush()
                    }
                } catch (e: Exception) {
                    Log.w(TAG, "Broadcast failed for ${conn.id}: ${e.message}")
                }
            }
        }
    }

    fun startDiscovery() {
        stopDiscovery()
        discoveredRooms.clear()
        try {
            val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            multicastLock = wm?.createMulticastLock("CardArcadeDiscovery")?.apply {
                setReferenceCounted(false)
                acquire()
            }
        } catch (_: Exception) {}

        discoveryJob = scope.launch {
            var socket: DatagramSocket? = null
            try {
                socket = DatagramSocket(null).apply {
                    reuseAddress = true
                    soTimeout = 1000
                    bind(InetSocketAddress(UDP_PORT))
                }
                val buf = ByteArray(2048)
                while (isActive) {
                    try {
                        val packet = DatagramPacket(buf, buf.size)
                        socket.receive(packet)
                        val str = String(packet.data, 0, packet.length, Charsets.UTF_8)
                        val obj = JSONObject(str)
                        if (obj.optString("magic") == "CARD_ARCADE_V1") {
                            val senderIp = packet.address.hostAddress ?: continue
                            obj.put("ip", senderIp)
                            val key = "$senderIp:${obj.optString("roomCode")}"
                            discoveredRooms[key] = System.currentTimeMillis() to obj
                            emitRoomsList()
                        }
                    } catch (_: SocketTimeoutException) {
                        // Prune stale rooms > 4s
                        val now = System.currentTimeMillis()
                        val removed = discoveredRooms.entries.removeIf { now - it.value.first > 4500 }
                        if (removed) emitRoomsList()
                    }
                }
            } catch (e: Exception) {
                if (isActive) {
                    Log.w(TAG, "Discovery error: ${e.message}")
                }
            } finally {
                socket?.close()
            }
        }
    }

    private fun emitRoomsList() {
        val arr = JSONArray()
        discoveredRooms.values.forEach { arr.put(it.second) }
        emitEvent("rooms_found", arr.toString())
    }

    fun stopDiscovery() {
        discoveryJob?.cancel()
        discoveryJob = null
        try {
            if (multicastLock?.isHeld == true) multicastLock?.release()
        } catch (_: Exception) {}
        multicastLock = null
    }

    fun connectToHost(ip: String, port: Int = TCP_PORT) {
        stopClient()
        stopDiscovery()
        clientJob = scope.launch {
            try {
                val sock = Socket()
                sock.tcpNoDelay = true
                sock.connect(InetSocketAddress(ip.trim(), port), 5000)
                clientSocket = sock
                val writer = BufferedWriter(OutputStreamWriter(sock.getOutputStream(), Charsets.UTF_8))
                clientWriter = writer
                val reader = BufferedReader(InputStreamReader(sock.getInputStream(), Charsets.UTF_8))

                emitEvent("client_joined", JSONObject().put("ip", ip).toString())

                while (isActive) {
                    val line = reader.readLine() ?: break
                    if (line.isNotBlank()) {
                        emitEvent("client_message", line)
                    }
                }
            } catch (e: Exception) {
                if (isActive) {
                    Log.e(TAG, "Client connection error", e)
                    emitEvent("net_error", JSONObject().put("message", "Could not connect to $ip:$port (${e.message})").toString())
                }
            } finally {
                emitEvent("client_left", "{}")
            }
        }
    }

    fun sendToHost(jsonPayload: String) {
        val writer = clientWriter ?: return
        scope.launch {
            try {
                synchronized(writer) {
                    writer.write(jsonPayload)
                    writer.newLine()
                    writer.flush()
                }
            } catch (e: Exception) {
                Log.w(TAG, "Send to host failed: ${e.message}")
            }
        }
    }

    fun stopClient() {
        clientJob?.cancel()
        clientJob = null
        try { clientSocket?.close() } catch (_: Exception) {}
        clientSocket = null
        clientWriter = null
    }

    fun stopHost() {
        beaconJob?.cancel()
        beaconJob = null
        hostJob?.cancel()
        hostJob = null
        clients.values.forEach { try { it.socket.close() } catch (_: Exception) {} }
        clients.clear()
        try { serverSocket?.close() } catch (_: Exception) {}
        serverSocket = null
        currentRoomInfo = null
    }

    fun stopAll() {
        stopDiscovery()
        stopClient()
        stopHost()
    }

    fun destroy() {
        stopAll()
        scope.cancel()
    }

    private fun getBroadcastAddresses(): List<InetAddress> {
        val list = CopyOnWriteArrayList<InetAddress>()
        try {
            list.add(InetAddress.getByName("255.255.255.255"))
            val interfaces = NetworkInterface.getNetworkInterfaces()
            while (interfaces.hasMoreElements()) {
                val intf = interfaces.nextElement()
                if (!intf.isUp || intf.isLoopback) continue
                for (ia in intf.interfaceAddresses) {
                    ia.broadcast?.let { list.add(it) }
                }
            }
        } catch (_: Exception) {}
        return list.distinct()
    }

    private fun emitEvent(eventType: String, payloadJson: String) {
        onEventToWebView(eventType, payloadJson)
    }
}
