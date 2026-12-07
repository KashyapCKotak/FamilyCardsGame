package com.cards.arcade

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var netManager: HotspotNetworkManager

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        enableImmersiveMode()

        webView = WebView(this)
        setContentView(webView)

        netManager = HotspotNetworkManager(this) { eventType, payloadJson ->
            runOnUiThread {
                val safeType = JSONObject.quote(eventType)
                val safePayload = JSONObject.quote(payloadJson)
                webView.evaluateJavascript(
                    "window.__onNativeNetEvent && window.__onNativeNetEvent($safeType, $safePayload);",
                    null
                )
            }
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = WebViewClient()
        webView.addJavascriptInterface(AndroidBridge(), "Android")
        webView.loadUrl("file:///android_asset/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript("window.__onAndroidBack ? window.__onAndroidBack() : 'EXIT'") { result ->
                    if (result == "\"EXIT\"" || result == "null") {
                        finish()
                    }
                }
            }
        })
    }

    private fun enableImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enableImmersiveMode()
    }

    override fun onDestroy() {
        netManager.destroy()
        webView.destroy()
        super.onDestroy()
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun vibrate(durationMs: Long) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                    vm.defaultVibrator.vibrate(
                        VibrationEffect.createOneShot(durationMs.coerceIn(5, 300), VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                } else {
                    @Suppress("DEPRECATION")
                    val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                    v.vibrate(VibrationEffect.createOneShot(durationMs.coerceIn(5, 300), VibrationEffect.DEFAULT_AMPLITUDE))
                }
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun getLocalIps(): String {
            return JSONArray(netManager.getLocalIpAddresses()).toString()
        }

        @JavascriptInterface
        fun startHost(roomCode: String, hostName: String, gameId: String) {
            netManager.startHost(roomCode, hostName, gameId)
        }

        @JavascriptInterface
        fun updateHostMeta(gameId: String, hostName: String) {
            netManager.updateHostMeta(gameId, hostName)
        }

        @JavascriptInterface
        fun stopHost() {
            netManager.stopHost()
        }

        @JavascriptInterface
        fun startDiscovery() {
            netManager.startDiscovery()
        }

        @JavascriptInterface
        fun stopDiscovery() {
            netManager.stopDiscovery()
        }

        @JavascriptInterface
        fun connectToHost(ip: String, port: Int) {
            netManager.connectToHost(ip, port)
        }

        @JavascriptInterface
        fun sendToHost(payloadJson: String) {
            netManager.sendToHost(payloadJson)
        }

        @JavascriptInterface
        fun sendToClient(clientId: String, payloadJson: String) {
            netManager.sendToClient(clientId, payloadJson)
        }

        @JavascriptInterface
        fun broadcastFromHost(payloadJson: String) {
            netManager.broadcastFromHost(payloadJson)
        }

        @JavascriptInterface
        fun stopNetworking() {
            netManager.stopAll()
        }
    }
}
