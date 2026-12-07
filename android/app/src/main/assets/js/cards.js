/**
 * Authentic SVG Card Renderer for UNO (112/108 cards) and Standard 52-Card + Jokers.
 * Produces crisp, scalable real-card artwork in every theme and card-back style.
 */
window.CardRenderer = (() => {
  let fourColorDeck = false;
  let cardBackStyle = 'crimson'; // crimson | royal | emerald | neon

  function setOptions({ fourColor, backStyle }) {
    if (typeof fourColor === 'boolean') fourColorDeck = fourColor;
    if (backStyle) cardBackStyle = backStyle;
  }

  // ---------- STANDARD PLAYING CARDS ----------
  const SUIT_META = {
    S: { sym: '♠', name: 'Spades', color2: '#1A1E28', color4: '#1A1E28' },
    H: { sym: '♥', name: 'Hearts', color2: '#D92626', color4: '#D92626' },
    D: { sym: '♦', name: 'Diamonds', color2: '#D92626', color4: '#1B6FE5' },
    C: { sym: '♣', name: 'Clubs', color2: '#1A1E28', color4: '#179443' }
  };

  // Standard Bicycle-style pip coordinates on a 100x140 canvas (center area x:28..72, y:28..112)
  const PIP_LAYOUTS = {
    2: [[50, 34, 0], [50, 106, 180]],
    3: [[50, 32, 0], [50, 70, 0], [50, 108, 180]],
    4: [[35, 34, 0], [65, 34, 0], [35, 106, 180], [65, 106, 180]],
    5: [[35, 34, 0], [65, 34, 0], [50, 70, 0], [35, 106, 180], [65, 106, 180]],
    6: [[35, 32, 0], [65, 32, 0], [35, 70, 0], [65, 70, 0], [35, 108, 180], [65, 108, 180]],
    7: [[35, 32, 0], [65, 32, 0], [50, 51, 0], [35, 70, 0], [65, 70, 0], [35, 108, 180], [65, 108, 180]],
    8: [[35, 32, 0], [65, 32, 0], [50, 51, 0], [35, 70, 0], [65, 70, 0], [50, 89, 180], [35, 108, 180], [65, 108, 180]],
    9: [[35, 30, 0], [65, 30, 0], [35, 56, 0], [65, 56, 0], [50, 70, 0], [35, 84, 180], [65, 84, 180], [35, 110, 180], [65, 110, 180]],
    10: [[35, 30, 0], [65, 30, 0], [50, 43, 0], [35, 56, 0], [65, 56, 0], [35, 84, 180], [65, 84, 180], [50, 97, 180], [35, 110, 180], [65, 110, 180]]
  };

  function suitPath(suit, size = 1) {
    // Centered around (0,0), radius ~8*size
    if (suit === 'S') {
      return `<path transform="scale(${size})" d="M0,-8 C-4,-3 -8,0 -8,3.5 C-8,6 -5.5,7.5 -3.2,7.5 C-1.8,7.5 -0.8,6.7 -0.4,6 L-2.2,9 L2.2,9 L0.4,6 C0.8,6.7 1.8,7.5 3.2,7.5 C5.5,7.5 8,6 8,3.5 C8,0 4,-3 0,-8 Z"/>`;
    }
    if (suit === 'H') {
      return `<path transform="scale(${size})" d="M0,8 C0,8 -8,2.2 -8,-2.8 C-8,-6 -5.5,-8 -3,-8 C-1.4,-8 -0.3,-7 0,-5.7 C0.3,-7 1.4,-8 3,-8 C5.5,-8 8,-6 8,-2.8 C8,2.2 0,8 0,8 Z"/>`;
    }
    if (suit === 'D') {
      return `<path transform="scale(${size})" d="M0,-8.5 L6.8,0 L0,8.5 L-6.8,0 Z"/>`;
    }
    // Clubs
    return `<path transform="scale(${size})" d="M0,-8.2 C-2.5,-8.2 -4.2,-6.5 -4.2,-4.2 C-4.2,-3.1 -3.7,-2.2 -3,-1.5 C-3.6,-1.7 -4.2,-1.8 -4.8,-1.8 C-7,-1.8 -8.5,-0.2 -8.5,2 C-8.5,4.2 -6.8,5.8 -4.6,5.8 C-2.8,5.8 -1.4,4.7 -0.7,3.3 L-2.2,8.5 L2.2,8.5 L0.7,3.3 C1.4,4.7 2.8,5.8 4.6,5.8 C6.8,5.8 8.5,4.2 8.5,2 C8.5,-0.2 7,-1.8 4.8,-1.8 C4.2,-1.8 3.6,-1.7 3,-1.5 C3.7,-2.2 4.2,-3.1 4.2,-4.2 C4.2,-6.5 2.5,-8.2 0,-8.2 Z"/>`;
  }

  function renderStandardBackSvg(styleOverride) {
    const style = styleOverride || cardBackStyle;
    const palettes = {
      crimson: { bg: '#B71C1C', accent: '#E53935', line: '#FFCDD2', rim: '#FFFFFF' },
      royal: { bg: '#15326B', accent: '#1E4BA8', line: '#FFD54F', rim: '#FFFDF7' },
      emerald: { bg: '#0E4432', accent: '#17664C', line: '#F4C542', rim: '#FFFDF7' },
      neon: { bg: '#18142C', accent: '#2E1F5E', line: '#00E5FF', rim: '#E0E7FF' }
    };
    const p = palettes[style] || palettes.crimson;
    const patId = `pat_${style}_${Math.random().toString(36).slice(2, 7)}`;
    return `
      <svg viewBox="0 0 100 140" class="card-svg" aria-hidden="true">
        <defs>
          <pattern id="${patId}" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="${p.bg}" />
            <path d="M6,0 L12,6 L6,12 L0,6 Z" fill="none" stroke="${p.line}" stroke-width="0.9" opacity="0.45"/>
            <circle cx="6" cy="6" r="1.4" fill="${p.line}" opacity="0.55"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="100" height="140" rx="10" fill="${p.rim}" />
        <rect x="6" y="6" width="88" height="128" rx="6" fill="url(#${patId})" stroke="${p.line}" stroke-width="1.5"/>
        <rect x="11" y="11" width="78" height="118" rx="4" fill="none" stroke="${p.line}" stroke-width="0.9" opacity="0.7"/>
        <circle cx="50" cy="70" r="18" fill="${p.accent}" stroke="${p.line}" stroke-width="1.6"/>
        <path d="M50,56 L58,70 L50,84 L42,70 Z" fill="${p.line}" opacity="0.9"/>
        <circle cx="50" cy="70" r="4.5" fill="${p.bg}"/>
      </svg>`;
  }

  function renderPrintedJokerSvg(isWildActive = false) {
    return `
      <svg viewBox="0 0 100 140" class="card-svg" aria-hidden="true">
        <rect x="0" y="0" width="100" height="140" rx="10" fill="#FFFDF7" />
        <rect x="4" y="4" width="92" height="132" rx="7" fill="none" stroke="#E0C878" stroke-width="1.2"/>
        <!-- Corner JOKER -->
        <text x="10" y="21" font-family="Georgia,serif" font-weight="900" font-size="11" fill="#C62828">★</text>
        <text x="10" y="33" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B" letter-spacing="0.5">J</text>
        <text x="10" y="41" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">O</text>
        <text x="10" y="49" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">K</text>
        <text x="10" y="57" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">E</text>
        <text x="10" y="65" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">R</text>
        <g transform="rotate(180 50 70)">
          <text x="10" y="21" font-family="Georgia,serif" font-weight="900" font-size="11" fill="#C62828">★</text>
          <text x="10" y="33" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">J</text>
          <text x="10" y="41" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">O</text>
          <text x="10" y="49" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">K</text>
          <text x="10" y="57" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">E</text>
          <text x="10" y="65" font-family="sans-serif" font-weight="900" font-size="8" fill="#1E293B">R</text>
        </g>
        <!-- Jester Emblem -->
        <circle cx="50" cy="70" r="26" fill="#F8F3E6" stroke="#D4AF37" stroke-width="1.5"/>
        <path d="M30,68 C30,52 40,46 50,56 C60,46 70,52 70,68 L62,74 L50,65 L38,74 Z" fill="#D32F2F"/>
        <path d="M38,74 L50,65 L62,74 L50,86 Z" fill="#1565C0"/>
        <circle cx="30" cy="68" r="3.5" fill="#FBC02D"/>
        <circle cx="50" cy="52" r="3.8" fill="#FBC02D"/>
        <circle cx="70" cy="68" r="3.5" fill="#FBC02D"/>
        <text x="50" y="106" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="10" fill="#B71C1C">JOKER</text>
        ${isWildActive ? `<rect x="26" y="114" width="48" height="13" rx="6" fill="#F59E0B"/><text x="50" y="123.5" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="8" fill="#111">WILD</text>` : ''}
      </svg>`;
  }

  function renderCourtCenter(rank, suit, color) {
    const gold = '#D4AF37';
    const royalBlue = '#1E3A8A';
    const royalRed = '#B91C1C';
    const trim = suit === 'H' || suit === 'D' ? royalRed : royalBlue;

    let emblem = '';
    if (rank === 'K') {
      // King's Crown + Crossed Scepter
      emblem = `
        <path d="M32,68 L35,48 L43,58 L50,42 L57,58 L65,48 L68,68 Z" fill="${gold}" stroke="#78350F" stroke-width="1.3"/>
        <rect x="32" y="68" width="36" height="5" rx="1.5" fill="${trim}"/>
        <circle cx="50" cy="40" r="2.5" fill="${trim}"/>
        <circle cx="35" cy="46" r="2" fill="${trim}"/>
        <circle cx="65" cy="46" r="2" fill="${trim}"/>
        <g transform="translate(50,90)" fill="${color}">${suitPath(suit, 1.25)}</g>`;
    } else if (rank === 'Q') {
      // Queen's Tiara + Rose/Diamond
      emblem = `
        <path d="M34,67 C34,54 42,46 50,42 C58,46 66,54 66,67 Z" fill="${gold}" stroke="#78350F" stroke-width="1.2"/>
        <path d="M40,67 L44,50 L50,58 L56,50 L60,67 Z" fill="${trim}" opacity="0.88"/>
        <circle cx="50" cy="41" r="2.8" fill="#FFFDF7" stroke="${trim}" stroke-width="1.3"/>
        <g transform="translate(50,89)" fill="${color}">${suitPath(suit, 1.25)}</g>`;
    } else {
      // Jack's Crest + Shield
      emblem = `
        <path d="M36,48 L64,48 L64,66 C64,76 50,83 50,83 C50,83 36,76 36,66 Z" fill="${trim}" stroke="${gold}" stroke-width="1.8"/>
        <g transform="translate(50,64)" fill="#FFFDF7">${suitPath(suit, 1.15)}</g>
        <text x="50" y="98" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="11" fill="${gold}">JACK</text>`;
    }

    return `
      <rect x="24" y="26" width="52" height="88" rx="4" fill="#FBF7EB" stroke="${gold}" stroke-width="1.4"/>
      <rect x="27" y="29" width="46" height="82" rx="2.5" fill="none" stroke="${trim}" stroke-width="0.7" opacity="0.45"/>
      ${emblem}`;
  }

  function renderStandardCardSvg(card, opts = {}) {
    if (!card) return renderStandardBackSvg();
    if (card.faceDown) return renderStandardBackSvg();
    if (card.rank === 'JOKER' || card.suit === 'JOKER') {
      return renderPrintedJokerSvg(opts.isWild);
    }
    const meta = SUIT_META[card.suit] || SUIT_META.S;
    const color = fourColorDeck ? meta.color4 : meta.color2;
    const rankStr = String(card.rank);
    const fontSize = rankStr === '10' ? '19' : '22.5';
    const letterSpacing = rankStr === '10' ? '-1.6' : '0';

    let centerHtml = '';
    if (rankStr === 'A') {
      centerHtml = `<g transform="translate(50,70)" fill="${color}">${suitPath(card.suit, 3.0)}</g>`;
    } else if (['J', 'Q', 'K'].includes(rankStr)) {
      centerHtml = renderCourtCenter(rankStr, card.suit, color);
    } else {
      const pips = PIP_LAYOUTS[Number(rankStr)] || [];
      centerHtml = pips
        .map(([px, py, rot]) => `<g transform="translate(${px},${py}) rotate(${rot})" fill="${color}">${suitPath(card.suit, 1.12)}</g>`)
        .join('');
    }

    return `
      <svg viewBox="0 0 100 140" class="card-svg" aria-label="${rankStr} of ${meta.name}">
        <rect x="0" y="0" width="100" height="140" rx="10" fill="#FFFDF7" />
        <rect x="2.5" y="2.5" width="95" height="135" rx="8.5" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
        <!-- Top-Left Corner -->
        <text x="15" y="25" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="${fontSize}" letter-spacing="${letterSpacing}" fill="${color}">${rankStr}</text>
        <g transform="translate(15,39)" fill="${color}">${suitPath(card.suit, 0.96)}</g>
        <!-- Bottom-Right Corner -->
        <g transform="rotate(180 50 70)">
          <text x="15" y="25" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="${fontSize}" letter-spacing="${letterSpacing}" fill="${color}">${rankStr}</text>
          <g transform="translate(15,39)" fill="${color}">${suitPath(card.suit, 0.96)}</g>
        </g>
        ${centerHtml}
        ${opts.isWild ? `<rect x="28" y="122" width="44" height="13" rx="6.5" fill="#F59E0B" stroke="#FFFDF7" stroke-width="1"/><text x="50" y="131.5" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="8" fill="#111">JOKER</text>` : ''}
      </svg>`;
  }

  // ---------- UNO CARDS (per uno rules.md) ----------
  const UNO_COLORS = {
    R: { hex: '#E52521', dark: '#A61714', label: 'Red' },
    B: { hex: '#1B6FE5', dark: '#10499D', label: 'Blue' },
    G: { hex: '#1CA649', dark: '#117030', label: 'Green' },
    Y: { hex: '#F3B71A', dark: '#C48E0A', label: 'Yellow' },
    W: { hex: '#19191E', dark: '#0D0D10', label: 'Wild' }
  };

  function renderUnoBackSvg() {
    return `
      <svg viewBox="0 0 100 140" class="card-svg" aria-hidden="true">
        <rect x="0" y="0" width="100" height="140" rx="10" fill="#FFFFFF" />
        <rect x="4" y="4" width="92" height="132" rx="7" fill="#151519" />
        <ellipse cx="50" cy="70" rx="38" ry="52" transform="rotate(24 50 70)" fill="#E52521" stroke="#FFFFFF" stroke-width="1.6"/>
        <g transform="rotate(-22 50 70)">
          <text x="50" y="79" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-weight="900" font-size="31" fill="#000000" stroke="#000000" stroke-width="5" stroke-linejoin="round" letter-spacing="1" dx="2" dy="2.5">UNO</text>
          <text x="50" y="79" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-weight="900" font-size="31" fill="#FFD41D" stroke="#FFFFFF" stroke-width="1.5" paint-order="stroke" letter-spacing="1">UNO</text>
        </g>
      </svg>`;
  }

  function renderUnoCenterSymbol(card, fgColor) {
    const v = card.value;
    if (/^[0-9]$/.test(v)) {
      const underline = (v === '6' || v === '9')
        ? `<line x1="39" y1="90" x2="61" y2="90" stroke="${fgColor}" stroke-width="4" stroke-linecap="round"/>`
        : '';
      return `
        <text x="51.5" y="88.5" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="54" fill="rgba(0,0,0,0.28)">${v}</text>
        <text x="50" y="87" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="54" fill="${fgColor}">${v}</text>
        ${underline}`;
    }
    if (v === 'SKIP') {
      return `
        <circle cx="50" cy="70" r="20" fill="none" stroke="${fgColor}" stroke-width="6.5"/>
        <line x1="36" y1="84" x2="64" y2="56" stroke="${fgColor}" stroke-width="6.5" stroke-linecap="round"/>`;
    }
    if (v === 'REV') {
      return `
        <g fill="${fgColor}">
          <path d="M32,64 L54,42 L54,51 L68,51 L68,61 L54,61 L54,70 Z" transform="rotate(-12 50 56)"/>
          <path d="M68,76 L46,98 L46,89 L32,89 L32,79 L46,79 L46,70 Z" transform="rotate(-12 50 84)"/>
        </g>`;
    }
    if (v === '+2') {
      return `
        <g transform="rotate(-8 50 70)">
          <rect x="44" y="45" width="22" height="32" rx="3.5" fill="${fgColor}" stroke="#FFFFFF" stroke-width="2"/>
          <rect x="33" y="59" width="22" height="32" rx="3.5" fill="${fgColor}" stroke="#FFFFFF" stroke-width="2"/>
        </g>`;
    }
    if (v === 'WILD') {
      return `
        <g transform="rotate(24 50 70)">
          <clipPath id="wildClip_${card.id || 'w'}"><ellipse cx="50" cy="70" rx="26" ry="38"/></clipPath>
          <g clip-path="url(#wildClip_${card.id || 'w'})">
            <rect x="20" y="28" width="30" height="42" fill="#E52521"/>
            <rect x="50" y="28" width="30" height="42" fill="#1B6FE5"/>
            <rect x="20" y="70" width="30" height="42" fill="#F3B71A"/>
            <rect x="50" y="70" width="30" height="42" fill="#1CA649"/>
          </g>
          <ellipse cx="50" cy="70" rx="26" ry="38" fill="none" stroke="#FFFFFF" stroke-width="2"/>
        </g>`;
    }
    if (v === '+4') {
      return `
        <rect x="28" y="61" width="17" height="25" rx="2.8" transform="rotate(-8 36 73)" fill="#1CA649" stroke="#FFFFFF" stroke-width="1.5"/>
        <rect x="37" y="47" width="17" height="25" rx="2.8" transform="rotate(-4 45 59)" fill="#1B6FE5" stroke="#FFFFFF" stroke-width="1.5"/>
        <rect x="47" y="61" width="17" height="25" rx="2.8" transform="rotate(4 55 73)" fill="#E52521" stroke="#FFFFFF" stroke-width="1.5"/>
        <rect x="55" y="48" width="17" height="25" rx="2.8" transform="rotate(10 63 60)" fill="#F3B71A" stroke="#FFFFFF" stroke-width="1.5"/>`;
    }
    if (v === 'SWAP') {
      return `
        <circle cx="50" cy="70" r="24" fill="none" stroke="#E52521" stroke-width="4" stroke-dasharray="38 115" stroke-dashoffset="0"/>
        <circle cx="50" cy="70" r="24" fill="none" stroke="#1B6FE5" stroke-width="4" stroke-dasharray="38 115" stroke-dashoffset="-38"/>
        <circle cx="50" cy="70" r="24" fill="none" stroke="#1CA649" stroke-width="4" stroke-dasharray="38 115" stroke-dashoffset="-76"/>
        <circle cx="50" cy="70" r="24" fill="none" stroke="#F3B71A" stroke-width="4" stroke-dasharray="38 115" stroke-dashoffset="-114"/>
        <path d="M36,64 L54,64 L54,57 L65,67 L54,77 L54,70 L36,70 Z" fill="#18181D"/>
        <path d="M64,76 L46,76 L46,83 L35,73 L46,63 L46,70 L64,70 Z" fill="#E52521"/>`;
    }
    // CUSTOM
    return `
      <rect x="29" y="51" width="42" height="38" rx="6" fill="#FFFBEB" stroke="#1B6FE5" stroke-width="2.2" stroke-dasharray="4 2"/>
      <text x="50" y="68" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="9.5" fill="#18181D">CUSTOM</text>
      <text x="50" y="80" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11" fill="#E52521">RULE</text>`;
  }

  function renderUnoCorner(v, fill) {
    if (v === 'SKIP') {
      return `<circle cx="15" cy="19" r="5.5" fill="none" stroke="${fill}" stroke-width="2.2"/><line x1="11" y1="23" x2="19" y2="15" stroke="${fill}" stroke-width="2.2"/>`;
    }
    if (v === 'REV') {
      return `<text x="15" y="23" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="${fill}">⇄</text>`;
    }
    if (v === 'WILD') {
      return `
        <circle cx="15" cy="18" r="6" fill="#E52521"/>
        <path d="M15,12 A6,6 0 0,1 21,18 L15,18 Z" fill="#1B6FE5"/>
        <path d="M15,24 A6,6 0 0,1 9,18 L15,18 Z" fill="#F3B71A"/>
        <path d="M21,18 A6,6 0 0,1 15,24 L15,18 Z" fill="#1CA649"/>`;
    }
    if (v === 'SWAP') {
      return `<text x="15" y="23" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="12" fill="${fill}">⇆</text>`;
    }
    if (v === 'CUSTOM') {
      return `<text x="15" y="23" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="12" fill="${fill}">✎</text>`;
    }
    const under = (v === '6' || v === '9') ? `<line x1="11" y1="31" x2="23" y2="31" stroke="${fill}" stroke-width="2.2"/>` : '';
    const fs = v.length > 1 ? '17.5' : '21.5';
    return `<text x="17" y="27" text-anchor="middle" font-family="'Arial Black', sans-serif" font-weight="900" font-size="${fs}" fill="${fill}">${v}</text>${under}`;
  }

  function renderUnoCardSvg(card) {
    if (!card || card.faceDown) return renderUnoBackSvg();
    const cMeta = UNO_COLORS[card.color] || UNO_COLORS.W;
    const isWild = card.color === 'W';
    const activeColorHex = card.chosenColor ? (UNO_COLORS[card.chosenColor]?.hex || cMeta.hex) : cMeta.hex;
    const fgSymbolColor = isWild ? '#18181D' : cMeta.hex;
    const cornerText = renderUnoCorner(card.value, '#FFFFFF');

    return `
      <svg viewBox="0 0 100 140" class="card-svg" aria-label="${cMeta.label} ${card.value}">
        <rect x="0" y="0" width="100" height="140" rx="10" fill="#FFFFFF" />
        <rect x="4" y="4" width="92" height="132" rx="7" fill="${cMeta.hex}" />
        <rect x="6.5" y="6.5" width="87" height="127" rx="5.5" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>
        <!-- White Tilted Oval -->
        <ellipse cx="50" cy="70" rx="36" ry="50" transform="rotate(24 50 70)" fill="#FFFFFF" stroke="${isWild && card.chosenColor ? activeColorHex : 'rgba(0,0,0,0.08)'}" stroke-width="${isWild && card.chosenColor ? '3' : '1'}"/>
        <!-- Center -->
        ${renderUnoCenterSymbol(card, fgSymbolColor)}
        <!-- Top-Left & Bottom-Right Corners -->
        ${cornerText}
        <g transform="rotate(180 50 70)">${cornerText}</g>
        ${isWild && card.chosenColor ? `<circle cx="82" cy="19" r="7" fill="${activeColorHex}" stroke="#FFFFFF" stroke-width="2"/>` : ''}
      </svg>`;
  }

  return {
    setOptions,
    renderStandardCardSvg,
    renderStandardBackSvg,
    renderUnoCardSvg,
    renderUnoBackSvg,
    SUIT_META,
    UNO_COLORS
  };
})();
