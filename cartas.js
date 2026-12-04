/* Truco Acker · Cartas do baralho espanhol desenhadas em SVG (arte própria).
   Naipes: ouros (moedas), copas (taças), espadas e paus (porretes).
   Figuras: 10 = Valete (pajem), 11 = Cavalo, 12 = Rei.
   Uso: Cartas.instalar() uma vez; depois Cartas.frente(numero, naipe) e Cartas.verso(). */
(function () {
    'use strict';

    const NAIPES = ['paus', 'copas', 'espadas', 'ouros'];
    const NOMES_NAIPE = { paus: 'Paus', copas: 'Copas', espadas: 'Espadas', ouros: 'Ouros' };
    const COR = { ouros: '#b7800f', copas: '#b3202a', espadas: '#1d5aa6', paus: '#2c7a34' };
    const NOME_NUMERO = { 1: 'Ás', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 10: 'Valete', 11: 'Cavalo', 12: 'Rei' };
    // "Pintas": interrupções na moldura que identificam o naipe no baralho espanhol.
    const PINTAS = { ouros: 0, copas: 1, espadas: 2, paus: 3 };

    const DEFS = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="tc-papel" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fffdf6"/><stop offset=".55" stop-color="#fbf4e2"/><stop offset="1" stop-color="#f1e5c8"/>
  </linearGradient>
  <radialGradient id="tc-ouro" cx=".38" cy=".32" r=".75">
    <stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#f2c548"/><stop offset=".8" stop-color="#c88a14"/><stop offset="1" stop-color="#8f5d08"/>
  </radialGradient>
  <linearGradient id="tc-ouro-l" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#a86f0c"/><stop offset=".3" stop-color="#ffe38a"/><stop offset=".6" stop-color="#e0a92c"/><stop offset="1" stop-color="#93600a"/>
  </linearGradient>
  <linearGradient id="tc-aco" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#7d93ad"/><stop offset=".45" stop-color="#f4f8ff"/><stop offset=".55" stop-color="#c9d6e6"/><stop offset="1" stop-color="#5c718b"/>
  </linearGradient>
  <linearGradient id="tc-madeira" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5a3412"/><stop offset=".35" stop-color="#b87a3e"/><stop offset=".6" stop-color="#93582a"/><stop offset="1" stop-color="#4a2a0e"/>
  </linearGradient>
  <linearGradient id="tc-vermelho" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e0434b"/><stop offset="1" stop-color="#8e1119"/>
  </linearGradient>
  <linearGradient id="tc-verso" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#7d1420"/><stop offset=".5" stop-color="#a51d2c"/><stop offset="1" stop-color="#5c0d16"/>
  </linearGradient>
  <pattern id="tc-trama" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="16" height="16" fill="none"/>
    <path d="M0 8H16M8 0V16" stroke="#f3c66b" stroke-opacity=".28" stroke-width="1.2"/>
    <circle cx="8" cy="8" r="1.8" fill="#f3c66b" fill-opacity=".45"/>
  </pattern>

  <!-- OUROS: moeda de ouro com rosácea -->
  <symbol id="tc-s-ouros" viewBox="-50 -50 100 100">
    <circle r="47" fill="url(#tc-ouro)" stroke="#7a4f06" stroke-width="2.5"/>
    <circle r="38" fill="none" stroke="#8a5a0a" stroke-width="2"/>
    <circle r="38" fill="none" stroke="#ffe9a3" stroke-width="1" stroke-dasharray="2 4" opacity=".8"/>
    <g fill="#eab845" stroke="#8a5a0a" stroke-width="1.6">
      <ellipse rx="7" ry="20" transform="translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(45) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(90) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(135) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(180) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(225) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(270) translate(0 -14)"/>
      <ellipse rx="7" ry="20" transform="rotate(315) translate(0 -14)"/>
    </g>
    <circle r="9" fill="url(#tc-vermelho)" stroke="#6b0a10" stroke-width="1.6"/>
    <circle r="3" cx="-2.5" cy="-2.5" fill="#fff" opacity=".55"/>
    <path d="M-30 -24 A38 38 0 0 1 -6 -37" fill="none" stroke="#fff8d6" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  </symbol>

  <!-- COPAS: taça dourada com faixa vermelha -->
  <symbol id="tc-s-copas" viewBox="-50 -60 100 120">
    <path d="M-30 52 Q0 34 30 52 Z" fill="url(#tc-ouro-l)" stroke="#7a4f06" stroke-width="2"/>
    <ellipse cy="52" rx="30" ry="5" fill="#d9a233" stroke="#7a4f06" stroke-width="2"/>
    <rect x="-6" y="8" width="12" height="34" fill="url(#tc-ouro-l)" stroke="#7a4f06" stroke-width="2"/>
    <ellipse cy="24" rx="12" ry="6" fill="url(#tc-ouro-l)" stroke="#7a4f06" stroke-width="2"/>
    <path d="M-40 -46 H40 C40 -8 22 10 0 11 C-22 10 -40 -8 -40 -46 Z" fill="url(#tc-ouro-l)" stroke="#7a4f06" stroke-width="2.2"/>
    <path d="M-38.5 -32 H38.5 C37 -22 34 -16 31 -12 H-31 C-34 -16 -37 -22 -38.5 -32 Z" fill="url(#tc-vermelho)" stroke="#6b0a10" stroke-width="1.6"/>
    <circle cx="0" cy="-22" r="5" fill="#2f6fc0" stroke="#163b6b" stroke-width="1.4"/>
    <circle cx="-20" cy="-22" r="3.4" fill="#fff0b5" stroke="#7a4f06"/>
    <circle cx="20" cy="-22" r="3.4" fill="#fff0b5" stroke="#7a4f06"/>
    <ellipse cy="-46" rx="40" ry="7" fill="#f6dc85" stroke="#7a4f06" stroke-width="2.2"/>
    <ellipse cy="-46" rx="33" ry="4" fill="#6b0a10" opacity=".55"/>
    <path d="M-30 -6 C-24 2 -14 6 -6 7" fill="none" stroke="#fff6cf" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
  </symbol>

  <!-- ESPADAS: espada vertical com guarda dourada -->
  <symbol id="tc-s-espadas" viewBox="-20 -62 40 124">
    <path d="M-6 -18 L6 -18 L5.2 46 L0 60 L-5.2 46 Z" fill="url(#tc-aco)" stroke="#27415f" stroke-width="1.6"/>
    <path d="M0 -16 V48" stroke="#5c718b" stroke-width="1.2"/>
    <rect x="-18" y="-26" width="36" height="8" rx="4" fill="url(#tc-ouro-l)" stroke="#7a4f06" stroke-width="1.5"/>
    <circle cx="-17" cy="-22" r="4.2" fill="#f2c548" stroke="#7a4f06" stroke-width="1.4"/>
    <circle cx="17" cy="-22" r="4.2" fill="#f2c548" stroke="#7a4f06" stroke-width="1.4"/>
    <rect x="-4.5" y="-50" width="9" height="24" rx="2" fill="#8e1a22" stroke="#4d0a0f" stroke-width="1.4"/>
    <path d="M-4.5 -45 L4.5 -42 M-4.5 -39 L4.5 -36 M-4.5 -33 L4.5 -30" stroke="#f2c548" stroke-width="1.3"/>
    <circle cy="-54" r="6" fill="url(#tc-ouro)" stroke="#7a4f06" stroke-width="1.5"/>
  </symbol>

  <!-- PAUS: porrete de madeira com nós e brotos -->
  <symbol id="tc-s-paus" viewBox="-22 -62 44 124">
    <path d="M-7 56 C-9 22 -16 -18 -15 -44 C-14 -62 14 -62 15 -44 C16 -18 9 22 7 56 C4 60 -4 60 -7 56 Z" fill="url(#tc-madeira)" stroke="#3b2109" stroke-width="2"/>
    <path d="M-4 -46 C-6 -20 -3 10 -2 46" stroke="#e2a66a" stroke-width="2" fill="none" opacity=".55"/>
    <g fill="#5a3412" stroke="#2c1806" stroke-width="1.2">
      <ellipse cx="-14" cy="-30" rx="5" ry="3.4" transform="rotate(-25 -14 -30)"/>
      <ellipse cx="13" cy="-14" rx="5" ry="3.4" transform="rotate(25 13 -14)"/>
      <ellipse cx="-11" cy="6" rx="4.4" ry="3" transform="rotate(-25 -11 6)"/>
      <ellipse cx="9" cy="28" rx="4" ry="2.8" transform="rotate(25 9 28)"/>
    </g>
    <g fill="#3f9a3e" stroke="#1f5a20" stroke-width="1">
      <path d="M-15 -31 C-24 -38 -26 -30 -20 -27 Z"/>
      <path d="M14 -15 C23 -22 25 -14 19 -11 Z"/>
      <path d="M-12 5 C-20 0 -21 8 -16 10 Z"/>
    </g>
    <path d="M-9 -50 C-6 -56 4 -57 8 -52" stroke="#f0c08a" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/>
  </symbol>
</defs>
</svg>`;

    function instalar() {
        if (document.getElementById('tc-defs')) return;
        const holder = document.createElement('div');
        holder.id = 'tc-defs';
        holder.innerHTML = DEFS;
        document.body.prepend(holder);
    }

    const VB = { ouros: [100, 100], copas: [100, 120], espadas: [40, 124], paus: [44, 124] };

    // Desenha um símbolo do naipe centrado em (x, y) com altura h e rotação rot.
    function simbolo(naipe, x, y, h, rot = 0) {
        const [vw, vh] = VB[naipe];
        const w = h * vw / vh;
        const t = rot ? ` transform="rotate(${rot} ${x} ${y})"` : '';
        return `<use href="#tc-s-${naipe}" x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"${t}/>`;
    }

    // Posições [x, y, rotação, altura] para moedas e taças.
    const GRADE_REDONDA = {
        1: [[100, 150, 0, 120]],
        2: [[100, 94, 0, 60], [100, 206, 0, 60]],
        3: [[100, 76, 0, 54], [100, 150, 0, 54], [100, 224, 0, 54]],
        4: [[73, 94, 0, 48], [127, 94, 0, 48], [73, 206, 0, 48], [127, 206, 0, 48]],
        5: [[73, 86, 0, 46], [127, 86, 0, 46], [100, 150, 0, 46], [73, 214, 0, 46], [127, 214, 0, 46]],
        6: [[74, 78, 0, 46], [126, 78, 0, 46], [74, 150, 0, 46], [126, 150, 0, 46], [74, 222, 0, 46], [126, 222, 0, 46]],
        7: [[74, 72, 0, 42], [126, 72, 0, 42], [74, 124, 0, 42], [126, 124, 0, 42], [100, 176, 0, 42], [74, 228, 0, 42], [126, 228, 0, 42]],
    };
    // Espadas e paus cruzados, como no baralho espanhol.
    const GRADE_LONGA = {
        1: [[100, 150, 0, 236]],
        2: [[100, 150, -28, 190], [100, 150, 28, 190]],
        3: [[100, 150, -30, 186], [100, 150, 30, 186], [100, 150, 0, 196]],
        4: [[74, 96, -10, 100], [126, 96, 10, 100], [74, 204, 10, 100], [126, 204, -10, 100]],
        5: [[72, 94, -10, 92], [128, 94, 10, 92], [100, 150, 0, 92], [72, 206, 10, 92], [128, 206, -10, 92]],
        6: [[72, 78, -8, 70], [128, 78, 8, 70], [72, 150, 8, 70], [128, 150, -8, 70], [72, 222, -8, 70], [128, 222, 8, 70]],
        7: [[70, 76, -8, 64], [130, 76, 8, 64], [100, 114, 0, 58], [70, 158, 8, 64], [130, 158, -8, 64], [70, 228, -8, 62], [130, 228, 8, 62]],
    };

    function moldura(naipe) {
        const c = COR[naipe];
        const n = PINTAS[naipe];
        let s = `<rect x="16" y="16" width="168" height="268" rx="10" fill="none" stroke="${c}" stroke-width="2.4"/>`;
        // Pintas: pequenos cortes na moldura de cima e de baixo
        if (n) {
            const larg = 12, gap = 8, total = n * larg + (n - 1) * gap;
            let x = 100 - total / 2;
            for (let i = 0; i < n; i++) {
                s += `<rect x="${x}" y="12" width="${larg}" height="8" fill="#fcf7ea"/><rect x="${x}" y="280" width="${larg}" height="8" fill="#fcf7ea"/>`;
                x += larg + gap;
            }
        }
        return s;
    }

    function indice(numero, naipe) {
        const c = COR[naipe];
        const txt = `<text x="0" y="0" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="30" fill="${c}" text-anchor="middle">${numero}</text>`;
        const mini = simbolo(naipe, 0, 22, naipe === 'ouros' ? 16 : 22);
        return `<g transform="translate(34 46)"><rect x="-15" y="-27" width="30" height="62" fill="#fcf7ea"/>${txt}${mini}</g>`
            + `<g transform="translate(166 254) rotate(180)"><rect x="-15" y="-27" width="30" height="62" fill="#fcf7ea"/>${txt}${mini}</g>`;
    }

    // Paletas das figuras por naipe
    const ROUPA = {
        ouros: { a: '#c0392b', b: '#1f5fa8', c: '#f2c548' },
        copas: { a: '#1f5fa8', b: '#c0392b', c: '#f2c548' },
        espadas: { a: '#2c7a34', b: '#c0392b', c: '#f2c548' },
        paus: { a: '#c0392b', b: '#2c7a34', c: '#f2c548' },
    };
    const PELE = '#f3cfa6', CONT = '#3a2410';

    function figura(numero, naipe) {
        const r = ROUPA[naipe];
        const fundo = `<rect x="22" y="22" width="156" height="256" rx="6" fill="${COR[naipe]}" opacity=".07"/>`;
        let corpo = '';
        if (numero === 10) {
            // Valete: pajem em pé, chapéu com pena, segura o naipe ao lado
            corpo = `
<g stroke="${CONT}" stroke-width="2" stroke-linejoin="round">
  <path d="M84 232 L80 268 H94 L98 232 Z" fill="${r.b}"/><path d="M116 232 L120 268 H106 L102 232 Z" fill="${r.b}"/>
  <path d="M76 266 h20 v6 h-22 Z M124 266 h-20 v6 h22 Z" fill="#3a2410"/>
  <path d="M70 128 Q100 116 130 128 L136 236 Q100 246 64 236 Z" fill="${r.a}"/>
  <path d="M70 128 Q100 116 130 128 L126 150 Q100 140 74 150 Z" fill="${r.c}"/>
  <path d="M100 136 V238" stroke="${r.c}" stroke-width="3"/>
  <path d="M66 206 Q100 216 134 206 L136 224 Q100 234 64 224 Z" fill="${r.b}"/>
  <path d="M70 132 Q54 160 60 196 L72 194 Q70 166 80 144 Z" fill="${r.a}"/>
  <path d="M130 132 Q150 150 152 172 L140 176 Q136 158 122 146 Z" fill="${r.a}"/>
  <circle cx="64" cy="198" r="7" fill="${PELE}"/><circle cx="148" cy="174" r="7" fill="${PELE}"/>
  <rect x="93" y="104" width="14" height="16" fill="${PELE}"/>
  <ellipse cx="100" cy="88" rx="20" ry="23" fill="${PELE}"/>
  <path d="M80 86 Q78 60 100 60 Q122 60 120 86 Q116 74 100 72 Q84 74 80 86 Z" fill="#7a4a1c"/>
  <path d="M74 70 Q100 46 128 66 L124 74 Q100 62 78 76 Z" fill="${r.b}"/>
  <path d="M120 62 Q140 40 152 48 Q138 52 126 68 Z" fill="${r.c}"/>
</g>
<circle cx="93" cy="88" r="2" fill="${CONT}"/><circle cx="107" cy="88" r="2" fill="${CONT}"/>
<path d="M94 99 Q100 103 106 99" stroke="${CONT}" stroke-width="1.8" fill="none"/>
${simbolo(naipe, 148, naipe === 'ouros' || naipe === 'copas' ? 140 : 118, naipe === 'ouros' ? 44 : naipe === 'copas' ? 50 : 96, naipe === 'espadas' || naipe === 'paus' ? 12 : 0)}`;
        } else if (numero === 11) {
            // Cavalo: cavaleiro montado, de lado
            corpo = `
<g stroke="${CONT}" stroke-width="2" stroke-linejoin="round">
  <path d="M46 190 Q40 214 54 222" fill="none" stroke="#5a3412" stroke-width="7" stroke-linecap="round"/>
  <path d="M58 228 L54 268 H64 L70 232 Z M78 232 L80 268 H90 L90 232 Z M118 232 L116 268 H126 L130 230 Z M138 226 L144 266 H154 L148 222 Z" fill="#d9c3a0"/>
  <path d="M52 266 h14 v6 h-16 Z M78 266 h14 v6 h-16 Z M114 266 h14 v6 h-16 Z M142 264 h14 v6 h-16 Z" fill="#3a2410"/>
  <ellipse cx="100" cy="208" rx="54" ry="30" fill="#f4ead6"/>
  <path d="M136 196 Q146 160 154 140 L176 150 Q170 166 160 170 Q154 196 150 208 Z" fill="#f4ead6"/>
  <path d="M154 140 L172 136 Q182 146 176 156 Z" fill="#f4ead6"/>
  <path d="M150 142 Q140 160 138 188" fill="none" stroke="#7a4a1c" stroke-width="6"/>
  <path d="M60 186 Q100 176 140 190 L138 214 Q100 202 62 210 Z" fill="${r.b}"/>
  <path d="M86 150 Q100 142 114 150 L118 196 H82 Z" fill="${r.a}"/>
  <path d="M86 150 Q100 142 114 150 L113 164 Q100 158 87 164 Z" fill="${r.c}"/>
  <path d="M92 196 L88 228 H102 L104 196 Z" fill="${r.b}"/>
  <path d="M114 154 Q132 150 140 136 L148 142 Q138 162 118 168 Z" fill="${r.a}"/>
  <circle cx="146" cy="136" r="6" fill="${PELE}"/>
  <rect x="94" y="130" width="12" height="14" fill="${PELE}"/>
  <ellipse cx="100" cy="116" rx="16" ry="18" fill="${PELE}"/>
  <path d="M82 114 Q80 90 100 88 Q120 90 118 114 L114 108 Q100 98 86 108 Z" fill="#8c99a8"/>
  <path d="M100 88 Q96 66 112 58 Q108 74 112 88 Z" fill="${r.b}"/>
</g>
<circle cx="167" cy="146" r="1.8" fill="${CONT}"/>
<circle cx="95" cy="116" r="1.8" fill="${CONT}"/><circle cx="106" cy="116" r="1.8" fill="${CONT}"/>
<path d="M95 125 Q100 128 105 125" stroke="${CONT}" stroke-width="1.6" fill="none"/>
${simbolo(naipe, 150, naipe === 'ouros' || naipe === 'copas' ? 98 : 84, naipe === 'ouros' ? 40 : naipe === 'copas' ? 46 : 90, naipe === 'espadas' || naipe === 'paus' ? 14 : 0)}`;
        } else {
            // Rei: coroa, barba, manto com arminho
            corpo = `
<g stroke="${CONT}" stroke-width="2" stroke-linejoin="round">
  <path d="M60 140 Q100 122 140 140 L156 270 H44 Z" fill="${r.b}"/>
  <path d="M80 138 Q100 130 120 138 L126 270 H74 Z" fill="${r.a}"/>
  <path d="M100 140 V270" stroke="${r.c}" stroke-width="4"/>
  <path d="M58 140 Q100 118 142 140 Q130 156 100 154 Q70 156 58 140 Z" fill="#fbf7ee"/>
  <g fill="${CONT}" stroke="none"><circle cx="74" cy="142" r="1.8"/><circle cx="90" cy="148" r="1.8"/><circle cx="110" cy="148" r="1.8"/><circle cx="126" cy="142" r="1.8"/></g>
  <path d="M46 262 h108 v8 h-108 Z" fill="#fbf7ee"/>
  <path d="M62 150 Q46 180 56 214 L70 210 Q64 184 74 160 Z" fill="${r.b}"/>
  <path d="M138 150 Q156 170 154 192 L142 194 Q140 176 128 162 Z" fill="${r.b}"/>
  <circle cx="62" cy="214" r="7" fill="${PELE}"/><circle cx="148" cy="194" r="7" fill="${PELE}"/>
  <path d="M60 214 L58 262" stroke="#7a4a1c" stroke-width="4"/>
  <circle cx="60" cy="212" r="5" fill="#f2c548"/>
  <ellipse cx="100" cy="98" rx="20" ry="23" fill="${PELE}"/>
  <path d="M80 100 Q82 136 100 138 Q118 136 120 100 Q112 112 100 112 Q88 112 80 100 Z" fill="#e8e1d4"/>
  <path d="M78 76 L82 56 L91 68 L100 50 L109 68 L118 56 L122 76 Z" fill="url(#tc-ouro-l)"/>
  <rect x="78" y="74" width="44" height="8" rx="2" fill="url(#tc-ouro-l)"/>
  <circle cx="100" cy="66" r="3" fill="#c0262d" stroke="none"/>
</g>
<circle cx="93" cy="96" r="2" fill="${CONT}"/><circle cx="107" cy="96" r="2" fill="${CONT}"/>
<path d="M92 108 Q100 104 108 108" stroke="${CONT}" stroke-width="2" fill="none"/>
${simbolo(naipe, 150, naipe === 'ouros' || naipe === 'copas' ? 160 : 140, naipe === 'ouros' ? 44 : naipe === 'copas' ? 50 : 96, naipe === 'espadas' || naipe === 'paus' ? 10 : 0)}`;
        }
        return fundo + corpo;
    }

    function frente(numero, naipe) {
        let miolo;
        if (numero >= 10) miolo = figura(numero, naipe);
        else {
            const grade = (naipe === 'espadas' || naipe === 'paus') ? GRADE_LONGA : GRADE_REDONDA;
            miolo = grade[numero].map(([x, y, rot, h]) => simbolo(naipe, x, y, h, rot)).join('');
            if (numero === 1) miolo = `<circle cx="100" cy="150" r="76" fill="${COR[naipe]}" opacity=".07"/>` + miolo;
        }
        return `<svg class="tc-svg" viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${nome(numero, naipe)}">
<rect x="1" y="1" width="198" height="298" rx="16" fill="url(#tc-papel)" stroke="#c9b48a" stroke-width="2"/>
${moldura(naipe)}${miolo}${indice(numero, naipe)}</svg>`;
    }

    function verso() {
        return `<svg class="tc-svg" viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<rect x="1" y="1" width="198" height="298" rx="16" fill="url(#tc-verso)" stroke="#3d070d" stroke-width="2"/>
<rect x="12" y="12" width="176" height="276" rx="10" fill="url(#tc-trama)" stroke="#f3c66b" stroke-opacity=".8" stroke-width="2"/>
<rect x="20" y="20" width="160" height="260" rx="8" fill="none" stroke="#f3c66b" stroke-opacity=".45" stroke-width="1"/>
<g transform="translate(100 150)">
  <ellipse rx="46" ry="58" fill="#5c0d16" stroke="#f3c66b" stroke-width="3"/>
  <ellipse rx="38" ry="50" fill="none" stroke="#f3c66b" stroke-opacity=".55" stroke-width="1.2"/>
  <text y="-2" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="34" fill="#f6d27a" text-anchor="middle">TA</text>
  <text y="24" font-family="Georgia,'Times New Roman',serif" font-size="10" letter-spacing="2" fill="#f6d27a" text-anchor="middle">TRUCO</text>
  <path d="M-22 34 H22" stroke="#f3c66b" stroke-width="1.2"/>
</g></svg>`;
    }

    function nome(numero, naipe) {
        const n = numero === 1 ? 'Ás' : NOME_NUMERO[numero];
        return n + ' de ' + NOMES_NAIPE[naipe];
    }

    window.Cartas = { instalar, frente, verso, nome, NAIPES, NOMES_NAIPE, COR, NOME_NUMERO };
})();
