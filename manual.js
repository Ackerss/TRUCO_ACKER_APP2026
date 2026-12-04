/* Truco Acker · Manual interativo (sem dependências, funciona offline). */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
    const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v === null ? padrao : JSON.parse(v); } catch (e) { return padrao; } };
    const MOVIMENTO_REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    Cartas.instalar();

    /* ================= Som (gerado, sem arquivos) ================= */
    const Som = {
        ligado: ler('manual_som', true),
        ctx: null,
        iniciar() {
            if (this.ctx || !this.ligado) return;
            try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
        },
        tocar(tipo) {
            if (!this.ligado) return;
            this.iniciar();
            const c = this.ctx; if (!c) return;
            if (c.state === 'suspended') c.resume();
            const t = c.currentTime;
            const g = c.createGain(); g.connect(c.destination);
            if (tipo === 'carta' || tipo === 'mesa') {
                const dur = tipo === 'carta' ? .09 : .14;
                const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
                const d = buf.getChannelData(0);
                for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, tipo === 'carta' ? 2 : 4);
                const src = c.createBufferSource(); src.buffer = buf;
                const f = c.createBiquadFilter(); f.type = tipo === 'carta' ? 'highpass' : 'lowpass'; f.frequency.value = tipo === 'carta' ? 1800 : 900;
                src.connect(f); f.connect(g);
                g.gain.value = tipo === 'carta' ? .07 : .16;
                src.start(t);
            } else {
                const notas = tipo === 'ganha' ? [660, 880, 1320] : tipo === 'erro' ? [300, 220] : tipo === 'truco' ? [392, 523] : [880];
                notas.forEach((fq, i) => {
                    const o = c.createOscillator(); const gg = c.createGain();
                    o.type = tipo === 'erro' ? 'sawtooth' : 'triangle'; o.frequency.value = fq;
                    o.connect(gg); gg.connect(c.destination);
                    const t0 = t + i * .09;
                    gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(tipo === 'erro' ? .04 : .07, t0 + .02);
                    gg.gain.exponentialRampToValueAtTime(.0001, t0 + .35);
                    o.start(t0); o.stop(t0 + .4);
                });
            }
        },
    };

    /* ================= Narração (voz Francisca em MP3; sem o arquivo, usa a voz do aparelho) ================= */
    const Voz = {
        ligado: ler('manual_voz', true),
        atual: null,
        pronto: false, // só fala depois do primeiro toque (regra dos navegadores)
        parar() {
            if (this.atual) { this.atual.pause(); this.atual.onerror = null; this.atual = null; }
            try { speechSynthesis.cancel(); } catch (e) { /* sem voz do aparelho */ }
        },
        falar(chave, forcar = false) {
            this.parar();
            if ((!this.ligado && !forcar) || !this.pronto) return;
            const texto = (self.FALAS || {})[chave];
            if (!texto) return;
            const a = new Audio();
            this.atual = a;
            let reserva = false;
            const usarReserva = () => {
                if (reserva || this.atual !== a) return; reserva = true;
                this.atual = null;
                try {
                    const u = new SpeechSynthesisUtterance(texto);
                    u.lang = 'pt-BR';
                    const vozes = speechSynthesis.getVoices().filter(v => /^pt(-|_)BR/i.test(v.lang));
                    u.voice = vozes.find(v => /francisca/i.test(v.name)) || vozes[0] || null;
                    speechSynthesis.speak(u);
                } catch (e) { /* sem voz */ }
            };
            // fetch (sem Range) para o service worker entregar o MP3 do cache quando estiver offline
            fetch('audio/manual/' + chave + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(blob => {
                if (this.atual !== a) return;
                a.src = URL.createObjectURL(blob);
                a.onended = () => URL.revokeObjectURL(a.src);
                a.onerror = usarReserva;
                return a.play().catch(err => { if (err && err.name !== 'NotAllowedError' && err.name !== 'AbortError') usarReserva(); });
            }).catch(usarReserva);
        },
    };
    const liberarVoz = () => { Voz.pronto = true; };
    document.addEventListener('pointerdown', liberarVoz, { once: true, capture: true });
    document.addEventListener('keydown', liberarVoz, { once: true, capture: true });

    /* ================= Palco: cartas, animações e sobreposições ================= */
    const palco = $('palco'), mesa = $('mesa'), hud = $('hud');
    const svgCache = new Map();
    function svgFrente(n, s) { const k = n + s; if (!svgCache.has(k)) svgCache.set(k, Cartas.frente(n, s)); return svgCache.get(k); }
    const SVG_VERSO = Cartas.verso();

    const P = {
        instante: false,   // monta sem animar (ao voltar um passo)
        pular: false,      // termina rápido o que estiver animando
        anims: new Set(),
        timers: new Set(),
        cartas: [],
        extras: [],
        camada: 0,
        get rapido() { return this.instante || this.pular; },
    };

    function T(p) {
        return `translate(-50%, -50%) translateZ(${(p.z || 0).toFixed(2)}px) rotate(${p.r || 0}deg) scale(${p.s ?? 1})`;
    }
    function aplicar(c, p) {
        c.p = p;
        c.el.style.left = p.x + '%';
        c.el.style.top = p.y + '%';
        c.el.style.transform = T(p);
        c.giro.style.transform = p.aberta ? 'rotateY(0deg)' : 'rotateY(180deg)';
    }

    P.carta = function (n, s, pose = {}) {
        const el = document.createElement('div');
        el.className = 'carta';
        const giro = document.createElement('div'); giro.className = 'giro';
        if (n) giro.innerHTML = `<div class="face frente">${svgFrente(n, s)}</div><div class="face verso">${SVG_VERSO}</div>`;
        el.append(giro);
        mesa.append(el);
        const c = { el, giro, n, s };
        P.camada++;
        aplicar(c, { x: 50, y: 50, r: 0, s: 1, aberta: true, ...pose, z: (pose.z || 0) + P.camada * .25 });
        P.cartas.push(c);
        return c;
    };
    P.fantasma = function (txt, pose) {
        const c = P.carta(0, '', pose);
        c.el.classList.add('fantasma');
        c.giro.innerHTML = `<div class="face frente">${txt}</div>`;
        return c;
    };
    P.remover = function (c) {
        c.el.remove();
        P.cartas = P.cartas.filter(x => x !== c);
    };

    function animar(el, kf, opt) {
        if (P.rapido) return Promise.resolve();
        const a = el.animate(kf, { fill: 'both', ...opt });
        P.anims.add(a);
        return a.finished.catch(() => {}).then(() => { P.anims.delete(a); a.cancel(); });
    }

    P.mover = async function (c, novo, o = {}) {
        const de = c.p;
        P.camada++;
        const para = { ...de, ...novo };
        para.z = (novo.zBase || 0) + P.camada * .25;
        if (novo.aberta !== undefined && novo.aberta !== de.aberta) P.virar(c, novo.aberta, o.dur || 600, o.atraso || 0);
        if (P.rapido) { aplicar(c, para); return; }
        const dur = (o.dur || 600) * (MOVIMENTO_REDUZIDO ? .5 : 1);
        const arco = o.arco ?? 40;
        const meio = { ...para, z: para.z + arco, s: (para.s ?? 1) * (arco ? 1.08 : 1), r: (de.r + para.r) / 2 + (o.giroMeio || 0) };
        const kf = [
            { left: de.x + '%', top: de.y + '%', transform: T(de) },
            { offset: .5, transform: T(meio) },
            { left: para.x + '%', top: para.y + '%', transform: T(para) },
        ];
        c.p = para;
        if (!o.mudo) setTimeout(() => !P.rapido && Som.tocar('carta'), o.atraso || 0);
        await animar(c.el, kf, { duration: dur, delay: o.atraso || 0, easing: o.ease || 'cubic-bezier(.25,.8,.25,1)' });
        aplicar(c, para);
        if (o.pouso && !P.rapido) Som.tocar('mesa');
    };
    P.virar = async function (c, aberta, dur = 600, atraso = 0) {
        const de = c.p.aberta;
        c.p = { ...c.p, aberta };
        const fim = aberta ? 'rotateY(0deg)' : 'rotateY(180deg)';
        if (P.rapido || de === aberta) { c.giro.style.transform = fim; return; }
        await animar(c.giro, [
            { transform: de ? 'rotateY(0deg)' : 'rotateY(180deg)' },
            { transform: 'rotateY(90deg) translateZ(14px)', offset: .5 },
            { transform: fim },
        ], { duration: dur, delay: atraso, easing: 'ease-in-out' });
        c.giro.style.transform = fim;
    };
    P.esperar = function (ms) {
        if (P.rapido) return Promise.resolve();
        return new Promise(res => {
            const t = setTimeout(() => { P.timers.delete(entry); res(); }, ms * (MOVIMENTO_REDUZIDO ? .7 : 1));
            const entry = { t, res };
            P.timers.add(entry);
        });
    };
    P.pularTudo = function () {
        P.pular = true;
        for (const a of [...P.anims]) { try { a.finish(); } catch (e) { a.cancel(); } }
        for (const e of [...P.timers]) { clearTimeout(e.t); e.res(); }
        P.timers.clear();
    };
    P.classe = (c, cls, on = true) => c.el.classList.toggle(cls, on);
    P.inclinar = function (graus) { mesa.style.setProperty('--incl', graus + 'deg'); };

    // Rótulos: na mesa (inclinados junto) ou no palco (de frente)
    P.rotulo = function (txt, x, y, cls = '', naMesa = true) {
        const el = document.createElement('div');
        el.className = 'rotulo ' + cls + (P.rapido ? '' : ' entrar');
        el.innerHTML = txt;
        el.style.left = x + '%'; el.style.top = y + '%';
        if (naMesa) el.style.transform = `translate(-50%, -50%) translateZ(${(P.camada + 40) * .25}px)`;
        (naMesa ? mesa : palco).append(el);
        P.extras.push(el);
        return el;
    };
    P.tirar = function (el) {
        if (!el) return;
        P.extras = P.extras.filter(x => x !== el);
        if (P.rapido) { el.remove(); return; }
        el.classList.add('sai');
        el.style.transition = 'opacity .3s'; el.style.opacity = '0';
        setTimeout(() => el.remove(), 350);
    };
    const BALAO = { eu: [50, 72], dir: [80, 42], par: [50, 22], esq: [20, 42], centro: [50, 47] };
    P.balao = function (lugar, txt, cls = '') {
        const [x, y] = BALAO[lugar] || lugar;
        const el = document.createElement('div');
        el.className = 'balao ' + cls;
        if (P.rapido) el.style.animation = 'none';
        el.innerHTML = txt;
        el.style.left = x + '%'; el.style.top = y + '%';
        palco.append(el);
        P.extras.push(el);
        if (!P.rapido) Som.tocar(cls.includes('calmo') ? 'ping' : 'truco');
        return el;
    };
    P.faixa = function (titulo, sub = '', cls = '', y = 50) {
        const el = document.createElement('div');
        el.className = 'faixa ' + cls;
        if (P.rapido) el.style.animation = 'none';
        el.innerHTML = `<b>${titulo}</b>${sub}`;
        el.style.top = y + '%';
        palco.append(el);
        P.extras.push(el);
        return el;
    };
    P.placar = function (nos, eles, pop = null) {
        $('chip-placar').classList.remove('oculto');
        $('pl-nos').textContent = nos; $('pl-eles').textContent = eles;
        if (pop && !P.rapido) {
            const el = $(pop === 'nos' ? 'pl-nos' : 'pl-eles');
            el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
            Som.tocar('ganha');
        }
    };
    P.valendo = function (v, pop = false) {
        const chip = $('chip-valendo');
        chip.classList.toggle('oculto', v === null);
        if (v === null) return;
        const n = $('vl'); n.textContent = v;
        if (pop && !P.rapido) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }
    };
    let chipTombos = null;
    P.tombos = function (lista) {
        if (!chipTombos) {
            chipTombos = document.createElement('span');
            chipTombos.className = 'chip';
            hud.insertBefore(chipTombos, $('chip-valendo'));
        }
        if (!lista) { chipTombos.remove(); chipTombos = null; return; }
        chipTombos.innerHTML = 'Tombos <span class="tombos">' + lista.map(t => `<i class="${t || ''}"></i>`).join('') + '</span>';
    };
    P.festa = function (cor = '#ffe3a1') {
        if (P.rapido || MOVIMENTO_REDUZIDO) return;
        const cores = [cor, '#ffffff', '#f3c66b', '#7fe0a8'];
        for (let i = 0; i < 26; i++) {
            const d = document.createElement('div');
            d.className = 'particula';
            d.style.left = '50%'; d.style.top = '50%';
            d.style.background = cores[i % cores.length];
            palco.append(d);
            const ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 120;
            d.animate([
                { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
                { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 60}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
            ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.3,1)' }).finished.then(() => d.remove());
        }
    };
    P.limpar = function () {
        mesa.innerHTML = '';
        palco.querySelectorAll('.balao, .faixa, .rotulo, .particula, .app-mini').forEach(e => e.remove());
        P.cartas = []; P.extras = []; P.camada = 0;
        P.valendo(null);
        $('chip-placar').classList.add('oculto');
        P.tombos(null);
        P.inclinar(22);
        palco.onclick = null;
    };

    /* ================= Mesa de 4 jogadores ================= */
    // Ordem de jogo: anti-horária (para a direita). Você → direita → parceiro → esquerda.
    const ORDEM = ['eu', 'dir', 'par', 'esq'];
    const L = {
        eu: { mao: i => ({ x: 50 + (i - 1) * 13, y: 87, r: (i - 1) * 4, s: 1.12 }), jog: { x: 50, y: 67 }, nome: 'Você', time: 'nos', rot: [79, 93] },
        dir: { mao: i => ({ x: 91, y: 50 + (1 - i) * 10, r: -90 }), jog: { x: 70, y: 50 }, nome: 'Eles', time: 'eles', rot: [91, 76] },
        par: { mao: i => ({ x: 50 + (1 - i) * 9, y: 11, r: 180 }), jog: { x: 50, y: 33 }, nome: 'Parceiro', time: 'nos', rot: [25, 19] },
        esq: { mao: i => ({ x: 9, y: 50 + (i - 1) * 10, r: 90 }), jog: { x: 30, y: 50 }, nome: 'Eles', time: 'eles', rot: [8, 30] },
    };
    const MONTE = { x: 84, y: 14 };
    const VIRA = { x: 72, y: 15, r: -8 };

    function nomes() {
        for (const k of ORDEM) P.rotulo(L[k].nome, L[k].rot[0], L[k].rot[1], L[k].time);
    }

    function monte(pose = { x: 50, y: 50 }) {
        const c = P.carta(1, 'ouros', { ...pose, aberta: false });
        c.el.classList.add('monte');
        c.giro.querySelector('.verso').style.boxShadow = '1px 1px 0 #e8dcc0, 2px 2px 0 #b9a77f, 3px 3px 0 #e8dcc0, 4px 4px 0 #b9a77f, 6px 7px 10px rgba(0,0,0,.55)';
        return c;
    }

    async function embaralhar(centro = { x: 50, y: 50 }) {
        const pilha = [];
        for (let i = 0; i < 8; i++) pilha.push(P.carta(1, 'copas', { ...centro, aberta: false, r: (i % 2 ? 2 : -2) }));
        for (let volta = 0; volta < 2; volta++) {
            await Promise.all(pilha.map((c, i) => P.mover(c, { x: centro.x + (i % 2 ? 9 : -9), r: i % 2 ? 14 : -14 }, { dur: 260, arco: 10, atraso: i * 25, mudo: i % 3 !== 0 })));
            await Promise.all(pilha.map((c, i) => P.mover(c, { x: centro.x, r: (i % 2 ? 2 : -2) }, { dur: 240, arco: 6, atraso: i * 35, mudo: i % 2 === 0 })));
        }
        pilha.forEach(P.remover);
        return monte(centro);
    }

    // maos: { eu: [[n, naipe], ...], ... }; começa por quem está à direita do embaralhador
    async function distribuir(m, maos, { inicio = 'eu', abrirEu = true, abrirTodas = false, ja = {} } = {}) {
        const ordem = [...ORDEM.slice(ORDEM.indexOf(inicio)), ...ORDEM.slice(0, ORDEM.indexOf(inicio))];
        const res = { eu: [...(ja.eu || [])], dir: [...(ja.dir || [])], par: [...(ja.par || [])], esq: [...(ja.esq || [])] };
        const voos = [];
        for (let i = 0; i < 3; i++) {
            for (const k of ordem) {
                if (i < (ja[k]?.length || 0)) continue;
                const [n, s] = maos[k][i];
                const c = P.carta(n, s, { ...m.p, aberta: false, r: 0, s: 1 });
                res[k].push(c);
                voos.push(P.mover(c, { ...L[k].mao(i), aberta: false }, { dur: 420, arco: 50, giroMeio: 90, pouso: false }));
                await P.esperar(95);
            }
        }
        await Promise.all(voos);
        if (abrirEu || abrirTodas) await Promise.all(res.eu.map((c, i) => P.virar(c, true, 520, i * 90)));
        if (abrirTodas) await Promise.all(['dir', 'par', 'esq'].flatMap(k => res[k].map((c, i) => P.virar(c, true, 520, i * 60))));
        return res;
    }

    async function jogar(lugar, c, extra = {}) {
        const j = L[lugar].jog;
        const r = extra.r ?? ((Math.round((c.n * 7 + c.s.length * 3) % 11) - 5));
        await P.mover(c, { x: j.x, y: j.y, r, s: 1.12, aberta: true, ...extra }, { dur: 520, arco: 70, pouso: true });
    }

    async function recolher(cartas, time) {
        const alvo = time === 'nos' ? { x: 16, y: 80 } : time === 'eles' ? { x: 84, y: 24 } : { x: 50, y: 50 };
        cartas.forEach(c => { P.classe(c, 'brilho', false); P.classe(c, 'apagada', false); P.classe(c, 'erro', false); });
        await Promise.all(cartas.map((c, i) => P.mover(c, { ...alvo, r: 90 + i * 4, s: .8, aberta: false }, { dur: 480, arco: 20, atraso: i * 50, mudo: i > 0 })));
    }

    /* ================= Força das cartas ================= */
    const SEQ = [4, 5, 6, 7, 10, 11, 12, 1, 2, 3]; // da mais fraca para a mais forte
    const FORCA_NAIPE = { ouros: 0, espadas: 1, copas: 2, paus: 3 };
    const manilhaDe = vira => SEQ[(SEQ.indexOf(vira) + 1) % 10];
    function forca(n, s, manilha) {
        if (n === manilha) return 100 + FORCA_NAIPE[s];
        return SEQ.indexOf(n);
    }
    const NOME_N = n => ({ 1: 'Ás (1)', 10: 'Valete (10)', 11: 'Cavalo (11)', 12: 'Rei (12)' }[n] || String(n));
    const nomeCarta = (n, s) => Cartas.nome(n, s);
    const PLURAL_N = n => ({ 1: 'Ases (1)', 10: 'Valetes (10)', 11: 'Cavalos (11)', 12: 'Reis (12)' }[n] || String(n));
    const sorte = arr => arr[Math.floor(Math.random() * arr.length)];

    /* ================= Regras escritas (linguagem simples) ================= */
    const GLOSSARIO = [
        ['Partida', 'O jogo inteiro, até 12 pontos. Uma partida tem várias mãos.'],
        ['Mão', 'Uma rodada. Cada jogador recebe 3 cartas. Vale 1 ponto, ou mais se alguém pedir truco.'],
        ['Tombo', 'Cada uma das até 3 jogadas da mão. Cada um joga 1 carta e a mais forte ganha. Quem fizer 2 tombos leva a mão.'],
        ['Monte e cortar', 'Monte é o maço de cartas. Cortar é dividir o monte em dois antes de dar as cartas.'],
        ['Naipes', 'Os 4 desenhos das cartas. Na mesa: paus (o porrete), copa (a taça), espada e ouro (a moeda).'],
        ['Figuras', 'Valete (10), Cavalo (11) e Rei (12). Cada figura segura o desenho do seu naipe: Rei com a taça é Rei de Copas.'],
        ['Vira', 'A carta que fica virada para cima na mesa depois de dar as cartas. Ela mostra quais são as manilhas.'],
        ['Manilha', 'As 4 cartas logo acima do vira. São as mais fortes daquela mão.'],
        ['Zap', 'A manilha de Paus. É a carta mais forte de todas.'],
        ['Espadilha', 'A manilha de Espadas (a terceira mais forte).'],
        ['Mole', 'A manilha de Ouros. "Tenho mole" = tenho a manilha de Ouros. É só outro nome.'],
        ['Empachar', 'Empatar: a carta mais alta de cada equipe tem o mesmo número. Manilha nunca empacha.'],
        ['Matar', 'Jogar uma carta maior que a do adversário.'],
        ['Truco, Seis, Nove e Doze', 'Pedidos para a mão valer mais: 3, 6, 9 e 12 pontos.'],
        ['Correr', 'Desistir da mão. Quem pediu leva os pontos que a mão valia antes do pedido.'],
        ['Facão', 'Blefe: pedir truco sem ter carta boa, esperando que o outro lado corra.'],
        ['Embaralhador', 'Quem embaralha e dá as cartas. A cada mão passa para o próximo jogador.'],
        ['Mão de 11', 'Quando uma equipe chega a 11 pontos, ela decide se joga a mão ou corre.'],
        ['Escurinha e Escurona', 'Jeitos de jogar no escuro quando a partida empata em 11 a 11.'],
        ['Botão −1 do placar', 'Tira 1 ponto de uma equipe, se marcou errado.'],
    ];
    const htmlGlossario = () => '<dl class="glossario-lista">' + GLOSSARIO.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('') + '</dl>';
    const R = {
        resumo: `<p>O resumo do jogo inteiro:</p>
<ul><li>Jogam <strong>4 pessoas, 2 contra 2</strong>. O parceiro senta na sua frente. (Também dá para jogar 1 contra 1.)</li><li>Cada um recebe <strong>3 cartas</strong>. Uma carta é virada na mesa: o <strong>vira</strong>. Ele mostra as cartas mais fortes da mão, as <strong>manilhas</strong>.</li><li>Cada um joga 1 carta por vez. A mais forte ganha o <strong>tombo</strong>. Quem fizer <strong>2 tombos</strong> ganha a <strong>mão</strong>.</li><li>Ganhou a mão: <strong>+1 ponto</strong>. Com <strong>truco</strong>, a mão vale mais.</li><li>A primeira equipe a fazer <strong>12 pontos</strong> ganha a partida.</li></ul>
<h3>Palavras do truco</h3>` + htmlGlossario(),
        baralho: `<p>Regras do truco de Santa Catarina, com <strong>baralho espanhol</strong>: 40 cartas, <strong>sem os 8, os 9 e os curingas</strong>.</p>
<ul><li>São 4 naipes: <strong>Paus</strong> (o porrete), <strong>Copas</strong> (a taça, na mesa se diz "copa"), <strong>Espadas</strong> (a espada) e <strong>Ouros</strong> (a moeda de ouro).</li><li>Cada naipe tem as cartas <strong>1 (Ás) a 7</strong> e as figuras <strong>10 (Valete)</strong>, <strong>11 (Cavalo)</strong> e <strong>12 (Rei)</strong>.</li><li>Toda figura <strong>segura o desenho do seu naipe</strong>. Ex.: o Rei com a taça na mão é o Rei de Copas.</li></ul>
<p class="destaque"><strong>Objetivo:</strong> a primeira equipe (ou jogador) a fazer <strong>12 pontos</strong> ganha a partida.</p>`,
        forca: `<p>Fora as manilhas, a força das cartas nunca muda. Da <strong>mais forte</strong> para a <strong>mais fraca</strong>:</p>
<p class="destaque"><strong>3 &gt; 2 &gt; Ás (1) &gt; Rei (12) &gt; Cavalo (11) &gt; Valete (10) &gt; 7 &gt; 6 &gt; 5 &gt; 4</strong></p>
<p>Nas cartas normais o naipe não conta: 2 contra 2 é empate (<strong>empachou</strong>).</p>`,
        manilhas: `<p>Depois de dar as cartas, vira-se uma carta na mesa: o <strong>vira</strong>.</p>
<p>As <strong>manilhas</strong> são as cartas <strong>logo acima do vira</strong>, na ordem de força. São as 4 cartas mais fortes daquela mão e mudam a cada mão.</p>
<ul><li>Vira 5 → manilhas são os <strong>6</strong>.</li><li>Vira 7 → manilhas são os <strong>10 (Valetes)</strong>, porque não existem 8 e 9.</li><li>Vira 12 (Rei) → manilhas são os <strong>Ases (1)</strong>.</li><li>Vira 3 → manilhas são os <strong>4</strong> (a fila recomeça).</li></ul>`,
        naipes: `<p>Entre as manilhas quem decide é o <strong>naipe</strong>. Por isso <strong>manilha nunca empacha</strong>: a de naipe mais forte sempre ganha.</p>
<p><strong>Manilhas, da mais forte para a mais fraca:</strong></p><ol><li><strong>Zap</strong> (Paus)</li><li><strong>Copas</strong></li><li><strong>Espadilha</strong> (Espadas)</li><li><strong>Ouros</strong>, também chamada de <strong>Mole</strong>. "Tenho mole" = tenho a manilha de Ouros.</li></ol>
<p class="destaque">Qualquer manilha, até a de Ouros, ganha de qualquer carta normal, inclusive do 3.</p>`,
        mao: `<ul><li>Uma rodada se chama <strong>mão</strong>. Cada jogador recebe <strong>3 cartas</strong>.</li><li>Quem embaralha passa o monte para o jogador da <strong>esquerda dele</strong> cortar. Com 4 jogadores, quem cortou pega uma carta do corte, olha e <strong>passa para o parceiro</strong>: ela é a <strong>primeira das 3 cartas</strong> dele, e quem dá as cartas entrega só mais 2 para ele. Depois devolve o monte para quem embaralhou.</li><li>As cartas são dadas a começar pelo jogador da <strong>direita</strong> de quem embaralhou. Esse jogador também <strong>joga primeiro</strong>.</li><li>A mão tem até 3 <strong>tombos</strong>. Em cada tombo, cada um joga 1 carta, e a vez passa para o jogador <strong>à sua direita</strong>. A carta mais forte ganha o tombo, e quem ganhou começa o próximo.</li><li>A equipe que ganhar <strong>2 dos 3 tombos</strong> ganha a mão e marca <strong>1 ponto</strong>.</li></ul>`,
        empate: `<p><strong>Empachar</strong> é empatar: a carta mais alta de cada equipe tem o mesmo número (e não é manilha).</p>
<ul><li><strong>Empachou o 1º tombo:</strong> ninguém ganhou ainda. Quem ganhar o 2º tombo leva a mão.</li><li><strong>Empachou o 1º e o 2º:</strong> quem ganhar o 3º tombo leva a mão.</li><li><strong>Empachou o 2º ou o 3º tombo:</strong> quem ganhou o 1º tombo leva a mão.</li><li><strong>Empataram os 3 tombos:</strong> ninguém marca ponto. A mão é anulada e o baralho passa para o próximo.</li></ul>
<p class="destaque">Atenção: quem pede truco <strong>já vendo as cartas da mesa</strong> tem que matar. Se empachar, perde a mão. Veja o capítulo "Truco empachado".</p>`,
        truco: `<p>Qualquer jogador pode pedir <strong>Truco!</strong>, mesmo fora da sua vez. O jogo continua com quem ia jogar. A outra equipe responde:</p>
<ul><li><strong>Aceito:</strong> a mão passa a valer <strong>3 pontos</strong>.</li><li><strong>Corro:</strong> a mão acaba na hora e quem pediu ganha <strong>1 ponto</strong>.</li><li><strong>Seis!:</strong> é aceitar o truco e aumentar para 6. Os 3 pontos já estão valendo, e agora quem pediu o truco decide: <strong>corre</strong> (entrega os 3), <strong>aceita</strong> os 6 ou pede <strong>Nove</strong>. Depois a outra equipe pode pedir <strong>Doze</strong>.</li></ul>
<p>Quem pediu não aumenta o próprio pedido: os aumentos vão sempre alternando entre as equipes. Dá para aumentar na hora ou mais tarde, na mesma mão. <strong>Quem pediu</strong> é sempre quem fez o último pedido.</p>
<p><strong>Quanto vale cada pedido:</strong></p>
<ul><li>Truco: aceito vale <strong>3</strong>; se correrem, quem pediu leva <strong>1</strong>.</li><li>Seis: aceito vale <strong>6</strong>; se correrem, <strong>3</strong>.</li><li>Nove: aceito vale <strong>9</strong>; se correrem, <strong>6</strong>.</li><li>Doze: aceito vale <strong>12</strong>; se correrem, <strong>9</strong>.</li></ul>`,
        empachado: `<p class="aviso"><strong>Atenção: truco empachado</strong><br>Quem pede truco (ou Seis, Nove, Doze) <strong>já vendo as cartas da mesa</strong>, por exemplo sendo o último a jogar, e é aceito, <strong>tem que matar</strong>: jogar carta maior. Se a carta dele <strong>empachar ou for menor</strong>, a equipe dele <strong>perde a mão na hora</strong> e os pontos vão para a outra equipe. A carta do <strong>parceiro</strong> conta como sua, porque você já viu: se a maior carta da sua dupla empachar ou perder, vocês perdem a mão.</p>
<ul><li>Se a outra equipe <strong>correr</strong>, quem pediu ganha os pontos e não precisa mostrar a carta, mesmo que fosse blefe.</li><li>Se o truco foi pedido <strong>antes</strong> de ver as cartas da mesa, o empache segue a regra normal (veja o capítulo Empachou).</li><li>Manilha nunca empacha, porque o naipe decide. Então ela é segura.</li></ul>`,
        onze: `<p>Quando uma equipe chega a <strong>11 pontos</strong>, começa a <strong>mão de 11</strong>:</p>
<ul><li>As duas duplas podem olhar as cartas do <strong>próprio parceiro</strong>. (No 1 contra 1, cada um vê só as suas.)</li><li><strong>Só a equipe que tem 11</strong> decide se joga.</li><li><strong>Aceitou:</strong> a mão vale <strong>3 pontos</strong> e ninguém pode pedir truco.</li><li><strong>Correu:</strong> os adversários ganham <strong>1 ponto</strong>, sem jogar as cartas.</li></ul>`,
        escura: `<p>Empatou em <strong>11 a 11</strong>: ninguém mais pode pedir truco, e quem ganhar a mão ganha a partida. Os jogadores combinam como jogar:</p>
<ul><li><strong>Escurinha:</strong> as cartas ficam viradas para baixo. Só quem está na vez olha as <strong>próprias</strong> cartas, escolhe uma e joga, sem mostrar nem falar nada para o parceiro.</li><li><strong>Escurona:</strong> ninguém olha carta nenhuma. Cada um joga uma carta na sorte, no escuro. Ganha quem fizer 2 tombos, como numa mão normal.</li></ul>
<p class="destaque">No placar do app, em 11 a 11 aparece só o botão +1.</p>`,
        app: `<p>O app só marca os pontos; o jogo é na mesa. Toque, na equipe que ganhou, o botão do valor da mão:</p>
<ul><li><strong>+1</strong>: mão normal, ou correram do Truco.</li><li><strong>+3</strong>: Truco aceito, ou correram do Seis.</li><li><strong>+6</strong>: Seis aceito, ou correram do Nove.</li><li><strong>+9</strong>: Nove aceito, ou correram do Doze.</li><li><strong>+12</strong>: Doze aceito.</li></ul>
<p>Na <strong>mão de 11</strong> o app pergunta Aceitar ou Correr. Aceitando, só aparece o +3. Correndo, o adversário ganha 1 ponto. Em <strong>11 a 11</strong> só aparece o +1. Errou? Use <strong>Desfazer</strong> ou <strong>Corrigir placar</strong>.</p>
<p><strong>Mão anulada</strong> (os 3 tombos empataram): não marque ponto. Toque em <strong>Próximo</strong>, ao lado do embaralhador, para passar o baralho.</p>`,
    };

    /* ================= Capítulos ================= */
    const CAPS = [];

    // 0. Resumo em 1 minuto
    let mesaR = null;
    CAPS.push({
        id: 'resumo', titulo: 'Resumo em 1 minuto', sub: 'O jogo inteiro, bem rapidinho', mini: [3, 'paus'], regra: R.resumo,
        montar() { P.inclinar(22); mesaR = {}; },
        passos: [
            {
                t: 'O truco é jogado em <b>4 pessoas</b>, <b>2 contra 2</b>. Seu <b>parceiro</b> senta na sua frente, e os adversários ficam dos lados.',
                async f() {
                    for (const k of ORDEM) { P.rotulo(L[k].nome, L[k].rot[0], L[k].rot[1], L[k].time); Som.tocar('ping'); await P.esperar(350); }
                    mesaR.faixa = P.faixa('<span class="nos">Nós</span> × <span class="eles">Eles</span>', '<span style="font-weight:500">Você e seu parceiro contra a outra dupla</span>');
                },
            },
            {
                t: 'Cada um recebe <b>3 cartas</b>. Uma carta é virada na mesa: o <b>vira</b>. Ele mostra quais são as cartas mais fortes da mão, as <b>manilhas</b>.',
                async f() {
                    P.tirar(mesaR.faixa);
                    const m = monte({ x: 50, y: 50 });
                    mesaR.mao = await distribuir(m, MAOS, { inicio: 'eu' });
                    const v = P.carta(4, 'paus', { ...m.p, aberta: false });
                    await P.mover(m, { ...MONTE }, { dur: 450, arco: 10, mudo: true });
                    await P.mover(v, { ...VIRA, aberta: true }, { dur: 650, arco: 60, pouso: true });
                    P.rotulo('Vira', VIRA.x, VIRA.y + 15, 'ouro');
                    P.classe(mesaR.mao.eu[2], 'manilha');
                    P.valendo(1);
                },
            },
            {
                t: 'Cada um joga <b>1 carta</b> por vez. A mais forte ganha o <b>tombo</b>. Quem ganhar <b>2 dos 3 tombos</b> ganha a <b>mão</b>.',
                async f() {
                    const m = mesaR.mao;
                    P.tombos([null, null, null]);
                    for (const k of ORDEM) { await jogar(k, m[k][0]); await P.esperar(200); }
                    P.classe(m.eu[0], 'brilho'); [m.dir[0], m.par[0], m.esq[0]].forEach(c => P.classe(c, 'apagada'));
                    Som.tocar('ganha');
                    P.tombos(['nos', null, null]);
                    await P.esperar(1000);
                    await recolher(ORDEM.map(k => m[k][0]), 'nos');
                    await P.esperar(300);
                    P.tombos(['nos', 'eles', null]); await P.esperar(600);
                    P.tombos(['nos', 'eles', 'nos']);
                    Som.tocar('ganha');
                },
            },
            {
                t: 'Ganhou a mão: <b>+1 ponto</b>. Pedindo <b>truco</b>, a mão vale mais. A primeira equipe a fazer <b>12 pontos</b> ganha a partida.',
                async f() {
                    const m = mesaR.mao;
                    await recolher(ORDEM.flatMap(k => m[k].slice(1)), 'nos');
                    P.tombos(null);
                    P.placar(0, 0);
                    await P.esperar(300);
                    P.placar(1, 0, 'nos');
                    await P.esperar(900);
                    const b = P.balao('eu', 'TRUCO!', 'nos');
                    P.valendo(3, true);
                    await P.esperar(1200);
                    P.tirar(b);
                    for (const [a, e] of [[4, 2], [7, 5], [9, 8], [12, 8]]) { P.placar(a, e, 'nos'); await P.esperar(420); }
                    P.valendo(null);
                    P.festa();
                    P.faixa('12 pontos: vitória!', '<span style="font-weight:500">Agora veja cada parte com calma</span>');
                },
            },
        ],
    });

    // 1. O baralho
    CAPS.push({
        id: 'baralho', titulo: 'O baralho e o objetivo', sub: '40 cartas, 4 naipes, vence quem fizer 12', mini: [1, 'paus'], regra: R.baralho,
        montar() { P.inclinar(12); },
        passos: [
            {
                t: 'O truco usa o <b>baralho espanhol</b>: são <b>40 cartas</b>. Veja o leque abrindo na mesa.',
                async f() {
                    const amostra = [[1, 'paus'], [3, 'copas'], [12, 'espadas'], [7, 'ouros'], [11, 'paus'], [2, 'copas'], [10, 'ouros'], [5, 'espadas'], [6, 'paus']];
                    const m = monte({ x: 50, y: 62 });
                    const cs = amostra.map(([n, s]) => P.carta(n, s, { x: 50, y: 62, aberta: false }));
                    P.remover(m);
                    await Promise.all(cs.map((c, i) => {
                        const ang = (i - 4) * 13;
                        return P.mover(c, { x: 50 + Math.sin(ang * Math.PI / 180) * 34, y: 64 - Math.cos(ang * Math.PI / 180) * 26, r: ang, s: 1.25 }, { dur: 650, arco: 20, atraso: i * 60, mudo: i % 2 === 1 });
                    }));
                    await Promise.all(cs.map((c, i) => P.virar(c, true, 560, i * 90)));
                },
            },
            {
                t: 'São <b>4 naipes</b>, cada um com seu desenho: <b>Paus</b> é o porrete, <b>Copas</b> é a taça, <b>Espadas</b> é a espada e <b>Ouros</b> é a moeda de ouro. Na mesa a gente fala: <b>paus</b>, <b>copa</b>, <b>espada</b> e <b>ouro</b>.',
                async f() {
                    const velhas = [...P.cartas];
                    await Promise.all(velhas.map((c, i) => P.mover(c, { x: 50, y: 120, r: 0, aberta: false }, { dur: 450, arco: 10, atraso: i * 30, mudo: true })));
                    velhas.forEach(P.remover);
                    const xs = [17, 39, 61, 83];
                    const ases = Cartas.NAIPES.map((s, i) => P.carta(1, s, { x: xs[i], y: -30, aberta: false, s: 1.5 }));
                    await Promise.all(ases.map((c, i) => P.mover(c, { y: 46, aberta: true, r: 0 }, { dur: 700, arco: 90, atraso: i * 140, pouso: true })));
                    const nomesN = ['Paus', 'Copas', 'Espadas', 'Ouros'];
                    xs.forEach((x, i) => P.rotulo(nomesN[i], x, 82, 'grande'));
                },
            },
            {
                t: 'Cada naipe tem <b>10 cartas</b>: do <b>1 ao 7</b> e as figuras <b>10 Valete</b>, <b>11 Cavalo</b> e <b>12 Rei</b>. Toda figura <b>segura o desenho do seu naipe</b>: este Rei segura a <b>taça</b>, então é o <b>Rei de Copas</b>.',
                async f() {
                    for (const c of [...P.cartas]) { await P.mover(c, { y: 130, aberta: false }, { dur: 300, arco: 0, mudo: true }); P.remover(c); }
                    P.extras.slice().forEach(P.tirar);
                    const ns = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
                    const cs = ns.map((n, i) => P.carta(n, 'copas', { x: 50, y: 50, aberta: false, s: 1 }));
                    await Promise.all(cs.map((c, i) => {
                        const linha = i < 5 ? 0 : 1, col = i % 5;
                        return P.mover(c, { x: 14 + col * 18, y: linha ? 72 : 30, aberta: true, s: 1.12 }, { dur: 620, arco: 60, atraso: i * 80, mudo: i % 2 === 1 });
                    }));
                    [7, 8, 9].forEach(i => P.classe(cs[i], 'brilho'));
                    P.rotulo('Valete', 50, 95, 'ouro'); P.rotulo('Cavalo', 68, 95, 'ouro'); P.rotulo('Rei', 86, 95, 'ouro');
                },
            },
            {
                t: 'O <b>8 e o 9 não existem</b> neste baralho (nem curingas). Ganha a partida a equipe que fizer <b>12 pontos</b> primeiro.',
                async f() {
                    P.cartas.forEach(c => P.classe(c, 'brilho', false));
                    const f8 = P.fantasma('8', { x: 40, y: 50, s: 1.2, z: 30 });
                    const f9 = P.fantasma('9', { x: 60, y: 50, s: 1.2, z: 30 });
                    [f8, f9].forEach(f => { const r = document.createElement('div'); r.className = 'risco'; f.el.append(r); });
                    await P.esperar(900);
                    Som.tocar('erro');
                    await Promise.all([P.mover(f8, { x: -20, r: -40 }, { dur: 700, arco: 30 }), P.mover(f9, { x: 120, r: 40 }, { dur: 700, arco: 30 })]);
                    P.remover(f8); P.remover(f9);
                    P.placar(0, 0);
                    P.faixa('Objetivo: 12 pontos', '<span style="font-weight:500">A primeira equipe a chegar em 12 vence.</span>');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Experimente</h3><p>Escolha um naipe para ver as 10 cartas. Toque numa carta para ver de perto.</p><div class="opcoes" id="x-naipes"></div>';
            const op = box.querySelector('#x-naipes');
            Cartas.NAIPES.forEach(s => {
                const b = document.createElement('button'); b.type = 'button'; b.textContent = Cartas.NOMES_NAIPE[s];
                b.onclick = () => {
                    op.querySelectorAll('button').forEach(x => x.classList.toggle('ativo', x === b));
                    Voz.falar('baralho_x');
                    cena(async () => {
                        P.inclinar(10);
                        const ns = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
                        const cs = ns.map(n => P.carta(n, s, { x: 50, y: 110, aberta: false }));
                        await Promise.all(cs.map((c, i) => P.mover(c, { x: 14 + (i % 5) * 18, y: i < 5 ? 28 : 72, aberta: true, s: 1.12 }, { dur: 600, arco: 50, atraso: i * 60, mudo: i % 2 === 1 })));
                        cs.forEach(c => { c.el.classList.add('tocavel'); c.el.onclick = ev => { ev.stopPropagation(); zoom(c); }; });
                        legenda('Experimente', `Naipe de <b>${Cartas.NOMES_NAIPE[s]}</b>. Toque numa carta para ver de perto.`);
                    });
                };
                op.append(b);
            });
            let foco = null;
            async function zoom(c) {
                if (foco) { const [f, pose] = foco; foco = null; await P.mover(f, pose, { dur: 450, arco: 20 }); if (f === c) return; }
                foco = [c, { ...c.p }];
                await P.mover(c, { x: 50, y: 50, s: 3, r: 0 }, { dur: 550, arco: 60 });
                legenda('Experimente', `<b>${nomeCarta(c.n, c.s)}</b>. Toque de novo para devolver.`);
            }
        },
    });

    // 2. Força das cartas
    CAPS.push({
        id: 'forca', titulo: 'A força das cartas', sub: 'Do 3 (mais forte) ao 4 (mais fraco)', mini: [3, 'copas'], regra: R.forca,
        montar() { P.inclinar(14); },
        passos: [
            {
                t: 'Fora as <b>manilhas</b> (que você vê no próximo capítulo), a força das cartas nunca muda. Da mais forte para a mais fraca: <b>3 &gt; 2 &gt; Ás &gt; Rei &gt; Cavalo &gt; Valete &gt; 7 &gt; 6 &gt; 5 &gt; 4</b>.',
                async f() {
                    const ordem = [[3, 'ouros'], [2, 'espadas'], [1, 'copas'], [12, 'paus'], [11, 'ouros'], [10, 'copas'], [7, 'espadas'], [6, 'paus'], [5, 'copas'], [4, 'ouros']];
                    const cs = ordem.map(([n, s]) => P.carta(n, s, { x: 50, y: -40, aberta: false, s: 1 }));
                    for (let i = 0; i < cs.length; i++) {
                        const linha = i < 5 ? 0 : 1;
                        P.mover(cs[i], { x: 14 + (i % 5) * 18, y: linha ? 70 : 28, aberta: true, s: 1.1, r: 0 }, { dur: 650, arco: 120, pouso: true, giroMeio: 30 });
                        await P.esperar(170);
                    }
                    await P.esperar(700);
                    cs.forEach((c, i) => P.rotulo((i + 1) + 'º', 14 + (i % 5) * 18, i < 5 ? 49 : 91, i < 3 ? 'ouro' : ''));
                },
            },
            {
                t: 'Exemplo: <b>3 de Ouros</b> contra <b>Rei de Copas</b>. O 3 é mais forte, então <b>o 3 ganha</b>.',
                async f() {
                    const velhas = [...P.cartas];
                    P.extras.slice().forEach(P.tirar);
                    await Promise.all(velhas.map((c, i) => P.mover(c, { x: 50, y: 50, r: 0, aberta: false, s: 1 }, { dur: 420, arco: 10, atraso: i * 25, mudo: true })));
                    velhas.forEach(P.remover);
                    const a = P.carta(3, 'ouros', { x: 30, y: 120, aberta: false, s: 1.8 });
                    const b = P.carta(12, 'copas', { x: 70, y: -30, aberta: false, s: 1.8 });
                    await Promise.all([P.mover(a, { y: 52, aberta: true, r: -6 }, { dur: 700, arco: 80, pouso: true }), P.mover(b, { y: 48, aberta: true, r: 6 }, { dur: 700, arco: 80, atraso: 250, pouso: true })]);
                    await P.esperar(500);
                    P.classe(a, 'brilho'); P.classe(b, 'apagada'); Som.tocar('ganha');
                    P.rotulo('Ganha', 30, 92, 'ouro grande');
                },
            },
            {
                t: 'Nas cartas normais o <b>naipe não importa</b>: <b>2 de Copas</b> contra <b>2 de Espadas</b> <b>empata</b>. No truco isso se chama <b>empachar</b>.',
                async f() {
                    const velhas = [...P.cartas];
                    P.extras.slice().forEach(P.tirar);
                    await Promise.all(velhas.map((c, i) => P.mover(c, { y: 140, aberta: false }, { dur: 400, arco: 0, atraso: i * 60, mudo: true })));
                    velhas.forEach(P.remover);
                    const a = P.carta(2, 'copas', { x: 30, y: 120, aberta: false, s: 1.8 });
                    const b = P.carta(2, 'espadas', { x: 70, y: -30, aberta: false, s: 1.8 });
                    await Promise.all([P.mover(a, { y: 52, aberta: true, r: -6 }, { dur: 700, arco: 80, pouso: true }), P.mover(b, { y: 48, aberta: true, r: 6 }, { dur: 700, arco: 80, atraso: 250, pouso: true })]);
                    await P.esperar(400);
                    P.classe(a, 'erro'); P.classe(b, 'erro'); Som.tocar('erro');
                    P.faixa('Empachou!', '<span style="font-weight:500">Mesmo valor = empate</span>', '', 86);
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Desafio: qual é mais forte?</h3><p>Sem manilha. Toque na carta que ganha.</p><div class="opcoes"><button type="button" id="x-novo">Nova rodada</button></div><p class="resposta" id="x-resp"></p>';
            let acertos = 0, total = 0;
            const resp = box.querySelector('#x-resp');
            box.querySelector('#x-novo').onclick = rodada;
            function rodada() {
                resp.textContent = ''; resp.className = 'resposta';
                Voz.falar('forca_x');
                let a, b;
                do { a = [sorte(SEQ), sorte(Cartas.NAIPES)]; b = [sorte(SEQ), sorte(Cartas.NAIPES)]; } while (a[0] === b[0]);
                cena(async () => {
                    P.inclinar(12);
                    const ca = P.carta(a[0], a[1], { x: 30, y: 120, aberta: false, s: 1.8 });
                    const cb = P.carta(b[0], b[1], { x: 70, y: 120, aberta: false, s: 1.8 });
                    await Promise.all([P.mover(ca, { y: 50, aberta: true, r: -5 }, { dur: 650, arco: 70 }), P.mover(cb, { y: 50, aberta: true, r: 5 }, { dur: 650, arco: 70, atraso: 150 })]);
                    legenda('Desafio', 'Qual carta ganha? <b>Toque nela</b>.');
                    let respondido = false;
                    [ca, cb].forEach(c => {
                        c.el.classList.add('tocavel');
                        c.el.onclick = ev => {
                            ev.stopPropagation();
                            if (respondido) return; respondido = true;
                            const venc = SEQ.indexOf(ca.n) > SEQ.indexOf(cb.n) ? ca : cb;
                            [ca, cb].forEach(x => x.el.classList.remove('tocavel'));
                            P.classe(venc, 'brilho'); P.classe(venc === ca ? cb : ca, 'apagada');
                            total++;
                            Voz.falar(c === venc ? 'acertou' : 'errou');
                            if (c === venc) { acertos++; resp.textContent = `Acertou! ${acertos} de ${total}.`; resp.className = 'resposta ok'; Som.tocar('ganha'); P.festa(); }
                            else { resp.textContent = `Não. ${NOME_N(venc.n)} é mais forte. ${acertos} de ${total}.`; resp.className = 'resposta nao'; Som.tocar('erro'); }
                            legenda('Desafio', `${nomeCarta(venc.n, venc.s)} ganha. Toque em <b>Nova rodada</b> para outra.`);
                        };
                    });
                });
            }
        },
    });

    // 3. Vira e manilhas
    async function mostrarVira(vira, naipeVira, { manter = false } = {}) {
        const man = manilhaDe(vira);
        if (!manter) {
            const velhas = [...P.cartas];
            P.extras.slice().forEach(P.tirar);
            await Promise.all(velhas.map((c, i) => P.mover(c, { y: 130, aberta: false }, { dur: 380, arco: 0, atraso: i * 40, mudo: true })));
            velhas.forEach(P.remover);
        }
        const v = P.carta(vira, naipeVira, { x: 50, y: 50, aberta: false, s: 1.3 });
        await P.mover(v, { x: 50, y: 30, s: 1.9, aberta: true, r: -4 }, { dur: 800, arco: 90, pouso: true });
        P.rotulo('VIRA', 50, 58, 'ouro grande');
        await P.esperar(500);
        const xs = [17, 39, 61, 83];
        const ms = Cartas.NAIPES.map((s, i) => P.carta(man, s, { x: 50, y: 30, aberta: false, s: 1 }));
        await Promise.all(ms.map((c, i) => P.mover(c, { x: xs[i], y: 78, aberta: true, s: 1.3, r: 0 }, { dur: 700, arco: 70, atraso: i * 120 })));
        ms.forEach(c => P.classe(c, 'manilha'));
        P.rotulo('Manilhas: ' + NOME_N(man), 50, 100, 'grande');
        return ms;
    }
    CAPS.push({
        id: 'manilhas', titulo: 'O vira e as manilhas', sub: 'As 4 cartas mais fortes mudam a cada mão', mini: [6, 'espadas'], regra: R.manilhas,
        montar() { P.inclinar(14); },
        passos: [
            {
                t: 'Depois de dar as cartas, uma carta é virada na mesa: é o <b>vira</b>. Aqui o vira é o <b>5 de Copas</b>.',
                async f() {
                    const m = monte({ x: 50, y: 50 });
                    await P.esperar(300);
                    const v = P.carta(5, 'copas', { x: 50, y: 50, aberta: false, s: 1 });
                    await P.mover(v, { x: 50, y: 30, s: 1.9, aberta: true, r: -4 }, { dur: 850, arco: 110, pouso: true });
                    await P.mover(m, { x: 88, y: 13 }, { dur: 500, arco: 10, mudo: true });
                    P.rotulo('VIRA', 50, 58, 'ouro grande');
                },
            },
            {
                t: 'As <b>manilhas</b> são as cartas <b>logo acima do vira</b>. Vira 5 → manilhas são os <b>6</b>. São as 4 cartas mais fortes desta mão.',
                async f() {
                    const xs = [17, 39, 61, 83];
                    const ms = Cartas.NAIPES.map(s => P.carta(6, s, { x: 50, y: 30, aberta: false }));
                    await Promise.all(ms.map((c, i) => P.mover(c, { x: xs[i], y: 78, aberta: true, s: 1.3 }, { dur: 700, arco: 70, atraso: i * 120 })));
                    ms.forEach(c => P.classe(c, 'manilha'));
                    Som.tocar('ganha');
                    P.rotulo('Manilhas: 6', 50, 100, 'grande');
                },
            },
            {
                t: 'Vira <b>7</b> → manilhas são os <b>10 (Valetes)</b>, porque 8 e 9 não existem.',
                async f() { await mostrarVira(7, 'espadas'); },
            },
            {
                t: 'Vira <b>12 (Rei)</b> → manilhas são os <b>Ases (1)</b>. Vira <b>3</b> → manilhas são os <b>4</b>: depois da carta mais forte, a fila recomeça.',
                async f() { await mostrarVira(12, 'ouros'); },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Experimente</h3><p>Escolha o vira e veja quais são as manilhas.</p><div class="opcoes numeros" id="x-vira"></div>';
            const op = box.querySelector('#x-vira');
            [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].forEach(n => {
                const b = document.createElement('button'); b.type = 'button'; b.textContent = n;
                b.setAttribute('aria-label', 'Vira ' + NOME_N(n));
                b.onclick = () => {
                    op.querySelectorAll('button').forEach(x => x.classList.toggle('ativo', x === b));
                    Voz.falar('vira_' + n);
                    cena(async () => {
                        P.inclinar(14);
                        await mostrarVira(n, sorte(Cartas.NAIPES), { manter: true });
                        legenda('Experimente', `Vira <b>${NOME_N(n)}</b> → manilhas são os <b>${PLURAL_N(manilhaDe(n))}</b>.`);
                    });
                };
                op.append(b);
            });
        },
    });

    // 4. Ordem das manilhas
    CAPS.push({
        id: 'naipes', titulo: 'Qual manilha ganha?', sub: 'Zap, Copas, Espadilha e Ouros', mini: [5, 'paus'], regra: R.naipes,
        montar() { P.inclinar(14); },
        passos: [
            {
                t: 'Com vira <b>4</b>, as manilhas são os <b>5</b>. Entre elas manda o naipe: <b>Zap (Paus)</b> &gt; <b>Copas</b> &gt; <b>Espadilha (Espadas)</b> &gt; <b>Ouros</b>. A manilha de Ouros também se chama <b>Mole</b>: "tenho mole" quer dizer "tenho a manilha de Ouros".',
                async f() {
                    const v = P.carta(4, 'copas', { x: 50, y: 50, aberta: false, s: 1 });
                    await P.mover(v, { x: 86, y: 14, aberta: true, s: 1, r: 8 }, { dur: 700, arco: 60 });
                    P.rotulo('Vira 4', 86, 34, 'ouro');
                    const dados = [['paus', 'Zap', 1], ['copas', 'Copas', 2], ['espadas', 'Espadilha', 3], ['ouros', 'Ouros (Mole)', 4]];
                    const xs = [17, 39, 61, 83], ys = [44, 50, 56, 62];
                    for (let i = 0; i < 4; i++) {
                        const [s, nome, pos] = dados[i];
                        const c = P.carta(5, s, { x: xs[i], y: -30, aberta: false, s: 1.35 });
                        await P.mover(c, { y: ys[i], aberta: true, zBase: (4 - i) * 6 }, { dur: 620, arco: 100, pouso: true });
                        P.classe(c, 'manilha');
                        P.rotulo(pos + 'º ' + nome, xs[i], ys[i] + 27, i === 0 ? 'ouro' : '');
                    }
                },
            },
            {
                t: '<b>Manilha nunca empacha.</b> 5 de Copas contra 5 de Ouros: <b>Copas ganha</b>, porque o naipe é mais forte.',
                async f() {
                    const velhas = [...P.cartas];
                    P.extras.slice().forEach(P.tirar);
                    await Promise.all(velhas.map((c, i) => P.mover(c, { y: 130, aberta: false }, { dur: 380, arco: 0, atraso: i * 40, mudo: true })));
                    velhas.forEach(P.remover);
                    const a = P.carta(5, 'copas', { x: 30, y: 120, aberta: false, s: 1.8 });
                    const b = P.carta(5, 'ouros', { x: 70, y: -30, aberta: false, s: 1.8 });
                    await Promise.all([P.mover(a, { y: 50, aberta: true, r: -6 }, { dur: 700, arco: 80, pouso: true }), P.mover(b, { y: 50, aberta: true, r: 6 }, { dur: 700, arco: 80, atraso: 250, pouso: true })]);
                    await P.esperar(500);
                    P.classe(a, 'brilho'); P.classe(b, 'apagada'); Som.tocar('ganha');
                    P.rotulo('Copas ganha', 30, 90, 'ouro grande');
                },
            },
            {
                t: 'Até a manilha mais fraca (<b>Ouros</b>) ganha de qualquer carta normal, inclusive do <b>3</b>.',
                async f() {
                    const velhas = [...P.cartas];
                    P.extras.slice().forEach(P.tirar);
                    await Promise.all(velhas.map((c, i) => P.mover(c, { y: 130, aberta: false }, { dur: 380, arco: 0, atraso: i * 40, mudo: true })));
                    velhas.forEach(P.remover);
                    const a = P.carta(3, 'espadas', { x: 30, y: 120, aberta: false, s: 1.8 });
                    const b = P.carta(5, 'ouros', { x: 70, y: -30, aberta: false, s: 1.8 });
                    await Promise.all([P.mover(a, { y: 50, aberta: true, r: -6 }, { dur: 700, arco: 80, pouso: true }), P.mover(b, { y: 50, aberta: true, r: 6 }, { dur: 700, arco: 80, atraso: 250, pouso: true })]);
                    await P.esperar(500);
                    P.classe(b, 'brilho'); P.classe(a, 'apagada'); Som.tocar('ganha');
                    P.rotulo('Manilha ganha', 70, 90, 'ouro grande');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Desafio: qual ganha?</h3><p>Olhe o vira, descubra as manilhas e toque na carta que ganha.</p><div class="opcoes"><button type="button" id="x-novo">Nova rodada</button></div><p class="resposta" id="x-resp"></p>';
            const resp = box.querySelector('#x-resp');
            let acertos = 0, total = 0;
            box.querySelector('#x-novo').onclick = () => {
                resp.textContent = ''; resp.className = 'resposta';
                Voz.falar('naipes_x');
                const vira = sorte(SEQ), man = manilhaDe(vira);
                const tipo = Math.random();
                let a, b;
                if (tipo < .45) { const [s1, s2] = [...Cartas.NAIPES].sort(() => Math.random() - .5); a = [man, s1]; b = [man, s2]; }
                else if (tipo < .8) { a = [man, sorte(Cartas.NAIPES)]; do { b = [sorte(SEQ), sorte(Cartas.NAIPES)]; } while (b[0] === man || b[0] === vira); }
                else { do { a = [sorte(SEQ), sorte(Cartas.NAIPES)]; b = [sorte(SEQ), sorte(Cartas.NAIPES)]; } while (a[0] === b[0] || a[0] === man || b[0] === man); }
                if (Math.random() < .5) [a, b] = [b, a];
                cena(async () => {
                    P.inclinar(12);
                    const v = P.carta(vira, 'copas', { x: 50, y: 50, aberta: false, s: 1 });
                    await P.mover(v, { x: 50, y: 20, aberta: true, s: 1.2 }, { dur: 600, arco: 50 });
                    P.rotulo('Vira ' + NOME_N(vira), 50, 40, 'ouro');
                    const ca = P.carta(a[0], a[1], { x: 28, y: 130, aberta: false, s: 1.6 });
                    const cb = P.carta(b[0], b[1], { x: 72, y: 130, aberta: false, s: 1.6 });
                    await Promise.all([P.mover(ca, { y: 70, aberta: true, r: -5 }, { dur: 650, arco: 70 }), P.mover(cb, { y: 70, aberta: true, r: 5 }, { dur: 650, arco: 70, atraso: 150 })]);
                    legenda('Desafio', 'Qual carta ganha? <b>Toque nela</b>.');
                    let feito = false;
                    [ca, cb].forEach(c => {
                        c.el.classList.add('tocavel');
                        c.el.onclick = ev => {
                            ev.stopPropagation(); if (feito) return; feito = true;
                            [ca, cb].forEach(x => x.el.classList.remove('tocavel'));
                            const venc = forca(ca.n, ca.s, man) > forca(cb.n, cb.s, man) ? ca : cb;
                            P.classe(venc, 'brilho'); P.classe(venc === ca ? cb : ca, 'apagada');
                            total++;
                            const porque = venc.n === man && (venc === ca ? cb : ca).n === man ? 'as duas são manilhas e o naipe decide' : venc.n === man ? 'é manilha' : 'é mais alta';
                            Voz.falar(c === venc ? 'acertou' : 'errou');
                            if (c === venc) { acertos++; resp.textContent = `Acertou! ${acertos} de ${total}.`; resp.className = 'resposta ok'; Som.tocar('ganha'); P.festa(); }
                            else { resp.textContent = `Não. ${acertos} de ${total}.`; resp.className = 'resposta nao'; Som.tocar('erro'); }
                            legenda('Desafio', `<b>${nomeCarta(venc.n, venc.s)}</b> ganha: ${porque}.`);
                        };
                    });
                });
            };
        },
    });

    // 5. A mão e os tombos
    const MAOS = {
        eu: [[3, 'copas'], [7, 'espadas'], [5, 'ouros']],
        dir: [[2, 'ouros'], [12, 'copas'], [6, 'paus']],
        par: [[4, 'copas'], [11, 'ouros'], [1, 'espadas']],
        esq: [[10, 'paus'], [2, 'copas'], [6, 'espadas']],
    };
    let mesa5 = null;
    CAPS.push({
        id: 'mao', titulo: 'A mão e os tombos', sub: 'Quem ganha 2 de 3 tombos leva o ponto', mini: [12, 'ouros'], regra: R.mao,
        montar() { P.inclinar(22); nomes(); P.placar(0, 0); mesa5 = { mao: null, monte: null, corte: null }; },
        passos: [
            {
                t: 'Nesta mão, quem embaralha é o jogador da <b>sua esquerda</b>. Depois, o <b>seu parceiro</b> (na sua frente) corta o monte, olha uma carta do corte e <b>passa para você</b>. Ela já é a <b>sua primeira carta</b>.',
                async f() {
                    const quem = P.rotulo('Embaralha', 9, 76, 'ouro');
                    const m = await embaralhar({ x: 24, y: 50 });
                    await P.mover(m, { x: 50, y: 22 }, { dur: 600, arco: 30 });
                    P.tirar(quem);
                    const corte = P.rotulo('Corta', 50, 33, 'ouro');
                    const topo = P.carta(...MAOS.eu[0], { ...m.p, aberta: false });
                    await P.mover(topo, { x: 60, y: 24, r: 10 }, { dur: 420, arco: 25 });
                    await P.esperar(250);
                    P.tirar(corte);
                    const passa = P.rotulo('Passa para você', 50, 58, 'nos');
                    await P.mover(topo, { x: 50, y: 74, r: 0, s: 1.1 }, { dur: 650, arco: 40 });
                    await P.virar(topo, true, 450);
                    await P.esperar(900);
                    await P.virar(topo, false, 350);
                    await P.mover(topo, { ...L.eu.mao(0), aberta: false }, { dur: 450, arco: 20 });
                    mesa5.corte = topo;
                    P.tirar(passa);
                    await P.mover(m, { x: 50, y: 50 }, { dur: 500, arco: 20 });
                    mesa5.monte = m;
                },
            },
            {
                t: 'Todos ficam com <b>3 cartas</b>. Você já tem a carta do corte, então recebe <b>só mais 2</b>. A distribuição começa por <b>você</b>, que está à direita de quem embaralhou. Por isso, você também <b>joga primeiro</b>.',
                async f() {
                    mesa5.mao = await distribuir(mesa5.monte, MAOS, { inicio: 'eu', ja: mesa5.corte ? { eu: [mesa5.corte] } : {} });
                },
            },
            {
                t: 'Vira-se o <b>vira</b>: <b>4 de Paus</b>. Então as <b>manilhas são os 5</b>. Você tem o <b>5 de Ouros</b>, uma manilha!',
                async f() {
                    const v = P.carta(4, 'paus', { ...mesa5.monte.p, aberta: false });
                    await P.mover(mesa5.monte, { ...MONTE }, { dur: 450, arco: 10, mudo: true });
                    await P.mover(v, { ...VIRA, aberta: true }, { dur: 650, arco: 60, pouso: true });
                    mesa5.vira = v;
                    P.classe(mesa5.mao.eu[2], 'manilha');
                    P.valendo(1);
                },
            },
            {
                t: '<b>1º tombo</b>: cada um joga uma carta, e a vez passa para o jogador <b>à sua direita</b>. A mais forte ganha. Seu <b>3</b> é a maior: <b class="nos">Nós</b> ganhamos o 1º tombo.',
                async f() {
                    const m = mesa5.mao;
                    P.tombos([null, null, null]);
                    await jogar('eu', m.eu[0]); await P.esperar(250);
                    await jogar('dir', m.dir[0]); await P.esperar(250);
                    await jogar('par', m.par[0]); await P.esperar(250);
                    await jogar('esq', m.esq[0]); await P.esperar(450);
                    P.classe(m.eu[0], 'brilho'); [m.dir[0], m.par[0], m.esq[0]].forEach(c => P.classe(c, 'apagada'));
                    Som.tocar('ganha');
                    P.tombos(['nos', null, null]);
                    await P.esperar(1100);
                    await recolher([m.eu[0], m.dir[0], m.par[0], m.esq[0]], 'nos');
                },
            },
            {
                t: '<b>2º tombo</b>: quem ganhou começa. O <b>2 de Copas</b> deles ganha do Rei e do Cavalo: <b class="eles">Eles</b> ganham o 2º tombo.',
                async f() {
                    const m = mesa5.mao;
                    await jogar('eu', m.eu[1]); await P.esperar(250);
                    await jogar('dir', m.dir[1]); await P.esperar(250);
                    await jogar('par', m.par[1]); await P.esperar(250);
                    await jogar('esq', m.esq[1]); await P.esperar(450);
                    P.classe(m.esq[1], 'brilho'); [m.eu[1], m.dir[1], m.par[1]].forEach(c => P.classe(c, 'apagada'));
                    Som.tocar('ganha');
                    P.tombos(['nos', 'eles', null]);
                    await P.esperar(1100);
                    await recolher([m.eu[1], m.dir[1], m.par[1], m.esq[1]], 'eles');
                },
            },
            {
                t: '<b>3º tombo</b> decide. Sua manilha (<b>5 de Ouros</b>) ganha até do Ás. <b class="nos">Nós</b> fizemos 2 de 3 tombos: <b>+1 ponto</b>!',
                async f() {
                    const m = mesa5.mao;
                    await jogar('esq', m.esq[2]); await P.esperar(250);
                    await jogar('eu', m.eu[2]); await P.esperar(250);
                    await jogar('dir', m.dir[2]); await P.esperar(250);
                    await jogar('par', m.par[2]); await P.esperar(450);
                    P.classe(m.eu[2], 'brilho'); [m.esq[2], m.dir[2], m.par[2]].forEach(c => P.classe(c, 'apagada'));
                    P.tombos(['nos', 'eles', 'nos']);
                    await P.esperar(600);
                    P.placar(1, 0, 'nos');
                    P.festa('#70d2ff');
                    P.faixa('+1 ponto para Nós', '<span style="font-weight:500">2 tombos de 3</span>', '', 22);
                },
            },
        ],
    });

    // 6. Empachada
    async function duelo(lista, resultado) {
        // lista: [[nNos, sNos, nEles, sEles, quem], ...] quem: 'nos' | 'eles' | 'emp'
        const xs = [31, 57, 83];
        P.rotulo('Eles', 9, 26, 'eles'); P.rotulo('Nós', 9, 74, 'nos');
        ['1º', '2º', '3º'].forEach((t, i) => P.rotulo(t + ' tombo', xs[i], 97, ''));
        const marcas = [null, null, null];
        P.tombos(marcas);
        for (let i = 0; i < lista.length; i++) {
            const [a, sa, b, sb, quem] = lista[i];
            const cn = P.carta(a, sa, { x: xs[i], y: 130, aberta: false, s: 1.25 });
            const ce = P.carta(b, sb, { x: xs[i], y: -30, aberta: false, s: 1.25 });
            await Promise.all([P.mover(cn, { y: 74, aberta: true, r: -3 }, { dur: 600, arco: 70, pouso: true }), P.mover(ce, { y: 26, aberta: true, r: 3 }, { dur: 600, arco: 70, atraso: 200, pouso: true })]);
            await P.esperar(350);
            if (quem === 'emp') { P.classe(cn, 'erro'); P.classe(ce, 'erro'); Som.tocar('erro'); P.rotulo('=', xs[i], 50, 'ouro grande'); }
            else { const [v, p] = quem === 'nos' ? [cn, ce] : [ce, cn]; P.classe(v, 'brilho'); P.classe(p, 'apagada'); Som.tocar('ganha'); }
            marcas[i] = quem; P.tombos(marcas);
            await P.esperar(700);
        }
        if (resultado) {
            const [tit, sub, cls] = resultado;
            P.faixa(tit, `<span style="font-weight:500">${sub}</span>`, cls);
        }
    }
    function limparMesa() { P.limpar(); P.inclinar(16); }
    CAPS.push({
        id: 'empate', titulo: 'Empachou! E agora?', sub: 'O que acontece quando as cartas empatam', mini: [2, 'espadas'], regra: R.empate,
        montar() { P.inclinar(16); },
        passos: [
            {
                t: '<b>Empachar</b> é empatar: a carta mais alta de cada equipe tem o <b>mesmo número</b> (por exemplo, 2 contra 2). Com <b>manilha</b> isso nunca acontece.',
                async f() { await duelo([[3, 'copas', 3, 'espadas', 'emp']]); },
            },
            {
                t: '<b>Empachou o 1º tombo:</b> ninguém ganhou ainda. Quem ganhar o <b>2º tombo</b> leva a mão inteira. Se o 2º também empachar, o <b>3º</b> decide.',
                async f() {
                    limparMesa();
                    await duelo([[3, 'copas', 3, 'espadas', 'emp'], [1, 'ouros', 7, 'paus', 'nos']], ['Nós levam a mão', 'Ganhamos o 2º depois do empate']);
                },
            },
            {
                t: '<b>Empachou o 2º ou o 3º:</b> quem ganhou o <b>1º tombo</b> leva a mão.',
                async f() {
                    limparMesa();
                    await duelo([[12, 'ouros', 2, 'paus', 'eles'], [7, 'copas', 7, 'ouros', 'emp']], ['Eles levam a mão', 'Ganharam o 1º tombo']);
                },
            },
            {
                t: '<b>Empataram os 3 tombos:</b> ninguém ganha ponto. A mão é anulada e o baralho passa para o próximo.',
                async f() {
                    limparMesa();
                    await duelo([[3, 'ouros', 3, 'paus', 'emp'], [2, 'copas', 2, 'espadas', 'emp'], [12, 'paus', 12, 'copas', 'emp']], ['Mão anulada', 'Ninguém marca ponto', 'alerta']);
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Teste rápido</h3><p id="x-perg"></p><div class="opcoes" id="x-op"></div><p class="resposta" id="x-resp"></p>';
            const PERG = [
                { q: '1º tombo empachou. Eles ganharam o 2º. Quem leva a mão?', ops: ['Nós', 'Eles', 'Ninguém'], c: 1 },
                { q: 'Nós ganhamos o 1º. O 2º empachou. Quem leva?', ops: ['Nós', 'Eles', 'Joga o 3º'], c: 0 },
                { q: 'Vira 4. Nós: 5 de Copas. Eles: 5 de Ouros. Empacha?', ops: ['Sim', 'Não, Copas ganha', 'Não, Ouros ganha'], c: 1 },
                { q: 'Os 3 tombos empataram. Quantos pontos?', ops: ['1 para cada', 'Nenhum', '1 para quem deu as cartas'], c: 1 },
            ];
            let i = 0;
            const perg = box.querySelector('#x-perg'), op = box.querySelector('#x-op'), resp = box.querySelector('#x-resp');
            function mostrar(falar = false) {
                const p = PERG[i % PERG.length];
                if (falar) Voz.falar('empate_q' + (i % PERG.length + 1));
                perg.textContent = p.q; resp.textContent = ''; resp.className = 'resposta'; op.innerHTML = '';
                p.ops.forEach((t, k) => {
                    const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
                    b.onclick = () => {
                        op.querySelectorAll('button').forEach(x => x.disabled = true);
                        b.classList.add(k === p.c ? 'certo' : 'errado');
                        if (k !== p.c) op.children[p.c].classList.add('certo');
                        resp.textContent = k === p.c ? 'Isso mesmo!' : 'Quase. A certa está em verde.';
                        resp.className = 'resposta ' + (k === p.c ? 'ok' : 'nao');
                        Som.tocar(k === p.c ? 'ganha' : 'erro');
                        Voz.falar(k === p.c ? 'acertou' : 'errou');
                        const n = document.createElement('button'); n.type = 'button'; n.textContent = 'Próxima pergunta';
                        n.onclick = () => { i++; mostrar(true); };
                        op.append(n);
                    };
                    op.append(b);
                });
            }
            mostrar();
        },
    });

    // 7. Truco
    function mesaFechada(maos = MAOS) {
        nomes();
        const res = {};
        for (const k of ORDEM) res[k] = maos[k].map(([n, s], i) => P.carta(n, s, { ...L[k].mao(i), aberta: k === 'eu' }));
        P.carta(4, 'paus', { ...VIRA, aberta: true });
        monte(MONTE);
        return res;
    }
    CAPS.push({
        id: 'truco', titulo: 'Truco, Seis, Nove e Doze', sub: 'Como a aposta sobe e quanto vale correr', mini: [1, 'espadas'], regra: R.truco,
        montar() { P.inclinar(22); mesaFechada(); P.placar(0, 0); P.valendo(1); },
        passos: [
            {
                t: 'Uma mão normal vale <b>1 ponto</b>. Qualquer um pode pedir <b>Truco!</b>, mesmo fora da vez. Se aceitarem, a mão passa a valer <b>3</b>.',
                async f() {
                    await P.esperar(400);
                    P.balao('eu', 'TRUCO!', 'nos');
                    await P.esperar(500);
                    P.valendo(3, true);
                },
            },
            {
                t: 'Eles têm 3 escolhas: <b>aceitar</b> (vale 3), <b>correr</b> (você ganha 1 ponto) ou <b>aumentar</b>: <b>Seis!</b> Os 3 já valem, e agora a sua equipe decide: corre e entrega os 3, ou aceita os 6.',
                async f() {
                    P.balao('dir', 'SEIS!', 'eles');
                    await P.esperar(500);
                    P.valendo(6, true);
                },
            },
            {
                t: 'A sua equipe pode aumentar de novo: <b>Nove!</b>',
                async f() {
                    P.balao('par', 'NOVE!', 'nos');
                    await P.esperar(500);
                    P.valendo(9, true);
                },
            },
            {
                t: 'E eles respondem com <b>Doze!</b> É o máximo: a mão vale <b>12</b>, ou seja, decide a partida.',
                async f() {
                    P.balao('esq', 'DOZE!', 'eles');
                    await P.esperar(500);
                    P.valendo(12, true);
                    P.festa('#ff9fae');
                },
            },
            {
                t: 'Se alguém <b>corre</b>, quem pediu leva o que a mão <b>já valia antes</b> do pedido.',
                async f() {
                    P.extras.filter(e => e.classList.contains('balao')).forEach(P.tirar);
                    P.faixa('Quanto vale correr?', '<span style="font-weight:500;display:block;margin-top:6px;text-align:left;line-height:1.6">Correu do Truco → <b style="display:inline;font-size:1em">1</b><br>Correu do Seis → <b style="display:inline;font-size:1em">3</b><br>Correu do Nove → <b style="display:inline;font-size:1em">6</b><br>Correu do Doze → <b style="display:inline;font-size:1em">9</b></span>');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Simule o truco</h3><p>Você controla as duas equipes. Peça e responda para ver o resultado.</p><div class="opcoes" id="x-op"></div><p class="resposta" id="x-resp"></p>';
            const op = box.querySelector('#x-op'), resp = box.querySelector('#x-resp');
            const PEDIDOS = { 3: 'TRUCO!', 6: 'SEIS!', 9: 'NOVE!', 12: 'DOZE!' };
            const PROX = { 1: 3, 3: 6, 6: 9, 9: 12 };
            let vale, placar;
            function inicio() {
                vale = 1; placar = [0, 0]; resp.textContent = '';
                Voz.falar('truco_sim');
                cena(async () => { P.inclinar(22); mesaFechada(); P.placar(0, 0); P.valendo(1); legenda('Simulação', 'A mão vale <b>1</b>. Quem pede truco?'); });
                botoes([['Nós pedimos Truco', 'nos', () => pedir(0)], ['Eles pedem Truco', 'eles', () => pedir(1)]]);
            }
            function botoes(lista) {
                op.innerHTML = '';
                lista.forEach(([t, cls, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = cls; b.onclick = fn; op.append(b); });
            }
            function nomeT(t) { return t === 0 ? 'Nós' : 'Eles'; }
            function pedir(time) {
                const novo = PROX[vale];
                const antes = vale;
                P.pular = false; P.instante = false;
                P.extras.filter(e => e.classList.contains('balao') || e.classList.contains('faixa')).forEach(P.tirar);
                P.balao(time === 0 ? sorte(['eu', 'par']) : sorte(['dir', 'esq']), PEDIDOS[novo], time === 0 ? 'nos' : 'eles');
                P.valendo(novo, true);
                const outro = 1 - time;
                Voz.falar('truco_pedido');
                legenda('Simulação', `<b>${nomeT(time)}</b> pediram <b>${PEDIDOS[novo].replace('!', '')}</b>. O que <b>${nomeT(outro)}</b> fazem?`);
                const ops = [
                    [`${nomeT(outro)}: Aceitar`, outro ? 'eles' : 'nos', () => aceitar(novo)],
                    [`${nomeT(outro)}: Correr`, outro ? 'eles' : 'nos', () => correr(time, antes)],
                ];
                if (novo < 12) ops.push([`${nomeT(outro)}: ${PEDIDOS[PROX[novo]].replace('!', '')}`, outro ? 'eles' : 'nos', () => { vale = novo; pedir(outro); }]);
                botoes(ops);
            }
            function aceitar(v) {
                vale = v;
                Voz.falar('truco_aceito');
                P.extras.filter(e => e.classList.contains('balao')).forEach(P.tirar);
                P.balao('centro', 'Aceito!', 'calmo');
                legenda('Simulação', `Aceitaram. A mão vale <b>${v}</b>: quem ganhar os tombos marca <b>+${v}</b> no placar.`);
                resp.textContent = `No app: botão +${v} para quem vencer a mão.`; resp.className = 'resposta ok';
                botoes([['Recomeçar', '', inicio]]);
            }
            function correr(quemPediu, v) {
                placar[quemPediu] += v;
                Voz.falar('truco_correu');
                P.extras.filter(e => e.classList.contains('balao')).forEach(P.tirar);
                P.placar(placar[0], placar[1], quemPediu === 0 ? 'nos' : 'eles');
                P.faixa(`+${v} para ${nomeT(quemPediu)}`, '<span style="font-weight:500">O outro lado correu</span>');
                legenda('Simulação', `Correram. <b>${nomeT(quemPediu)}</b> ganham <b>${v}</b> ${v === 1 ? 'ponto' : 'pontos'} (o que a mão valia antes do pedido).`);
                resp.textContent = `No app: botão +${v} para ${nomeT(quemPediu)}.`; resp.className = 'resposta ok';
                botoes([['Recomeçar', '', inicio]]);
            }
            botoes([['Começar simulação', '', inicio]]);
        },
    });

    // 8. Truco empachado
    CAPS.push({
        id: 'empachado', titulo: 'Cuidado: truco empachado', sub: 'Pediu truco vendo a mesa? Tem que matar', mini: [7, 'copas'], regra: R.empachado,
        montar() {
            P.inclinar(22);
            const m = mesaFechada({ ...MAOS, eu: [[2, 'copas'], [7, 'espadas'], [6, 'copas']], dir: [[2, 'ouros'], [12, 'copas'], [6, 'paus']] });
            mesa8 = m; P.placar(0, 0); P.valendo(1);
        },
        passos: [
            {
                t: 'Os outros três já jogaram. A maior carta da mesa é o <b>2 de Ouros</b>, deles. Você é o <b>último</b> a jogar e já vê tudo.',
                async f() {
                    for (const k of ['dir', 'par', 'esq']) { await jogar(k, mesa8[k][0]); await P.esperar(250); }
                    P.classe(mesa8.dir[0], 'brilho');
                    P.rotulo('Maior da mesa', L.dir.jog.x, L.dir.jog.y - 13, 'eles');
                },
            },
            {
                t: 'Vendo as cartas, você pede <b>Truco</b> e eles <b>aceitam</b>: vale <b>3</b>. Agora você <b>tem que matar</b>: jogar carta maior que o 2.',
                async f() {
                    P.balao('eu', 'TRUCO!', 'nos'); await P.esperar(700);
                    P.valendo(3, true);
                    P.balao('dir', 'Aceito!', 'eles calmo');
                },
            },
            {
                t: 'Você joga o <b>2 de Copas</b>: <b>empachou</b>! Como pediu truco já vendo a mesa, sua equipe <b>perde a mão na hora</b> e os <b>3 pontos vão para eles</b>.',
                async f() {
                    P.extras.filter(e => e.classList.contains('balao') || e.classList.contains('rotulo') && e.textContent === 'Maior da mesa').forEach(P.tirar);
                    P.classe(mesa8.dir[0], 'brilho', false);
                    await jogar('eu', mesa8.eu[0]); await P.esperar(400);
                    P.classe(mesa8.eu[0], 'erro'); P.classe(mesa8.dir[0], 'erro'); Som.tocar('erro');
                    P.faixa('Truco empachado!', '<span style="font-weight:500">+3 para Eles</span>', 'alerta');
                    await P.esperar(400);
                    P.placar(0, 3, 'eles');
                },
            },
            {
                t: 'Se eles <b>corressem</b>, você ganharia <b>1 ponto</b> sem mostrar a carta. E se o truco foi pedido <b>antes</b> de ver as cartas da mesa, o empache segue a <b>regra normal</b>.',
                async f() {
                    P.extras.filter(e => e.classList.contains('faixa')).forEach(P.tirar);
                    P.faixa('Se eles corressem: +1 para Nós', '<span style="font-weight:500">e ninguém vê a sua carta</span>', '', 50);
                },
            },
            {
                t: 'Pediu truco vendo a mesa? Tenha como <b>matar</b>. <b>Manilha nunca empacha</b> (o naipe decide), então ela é segura.',
                async f() {
                    P.extras.filter(e => e.classList.contains('faixa') || e.classList.contains('balao')).forEach(P.tirar);
                    await recolher(ORDEM.map(k => mesa8[k][0]), 'eles');
                    const a = P.carta(5, 'copas', { x: 50, y: 120, aberta: false, s: 1.3 });
                    const b = P.carta(5, 'ouros', { x: 67, y: 120, aberta: false, s: 1.3 });
                    P.rotulo('Vira 4 → manilha 5', 50, 34, 'ouro');
                    await P.mover(a, { x: 50, y: 63, aberta: true }, { dur: 650, arco: 70, pouso: true });
                    await P.mover(b, { x: 67, y: 50, aberta: true }, { dur: 650, arco: 70, pouso: true });
                    await P.esperar(300);
                    P.classe(a, 'brilho'); P.classe(b, 'apagada'); Som.tocar('ganha');
                },
            },
        ],
    });
    let mesa8 = null;

    // 9. Mão de 11
    let mesa9 = null;
    CAPS.push({
        id: 'onze', titulo: 'Mão de 11', sub: 'Quem tem 11 decide: aceitar ou correr', mini: [11, 'copas'], regra: R.onze,
        montar() { P.inclinar(22); nomes(); P.placar(10, 7); mesa9 = {}; },
        passos: [
            {
                t: 'A sua equipe chegou a <b>11 pontos</b>. Começa a <b>Mão de 11</b>.',
                async f() {
                    await P.esperar(300);
                    P.placar(11, 7, 'nos');
                    P.faixa('Mão de 11', '<span style="font-weight:500">Nós decidimos</span>');
                },
            },
            {
                t: 'As cartas são dadas normalmente. Por enquanto, cada um vê só as suas.',
                async f() {
                    P.extras.filter(e => e.classList.contains('faixa')).forEach(P.tirar);
                    const m = monte({ x: 50, y: 50 });
                    mesa9.mao = await distribuir(m, MAOS, { inicio: 'eu' });
                    await P.mover(m, { ...MONTE }, { dur: 400, arco: 10, mudo: true });
                    const v = P.carta(4, 'paus', { ...MONTE, aberta: false });
                    await P.mover(v, { ...VIRA, aberta: true }, { dur: 600, arco: 50 });
                },
            },
            {
                t: 'Na mão de 11, <b>as duas duplas olham as cartas do parceiro</b>. Você vê as do seu parceiro, e eles veem as deles.',
                async f() {
                    const p = mesa9.mao.par;
                    await Promise.all(p.map((c, i) => P.mover(c, { x: 38 + i * 12, y: 30, r: 0, aberta: true, s: 1.15 }, { dur: 700, arco: 60, atraso: i * 120 })));
                    P.rotulo('Cartas do parceiro', 50, 50, 'nos');
                },
            },
            {
                t: '<b>Só quem tem 11 decide</b>. Se <b>aceitar</b>, a mão vale <b>3</b> e ninguém pode pedir truco. Se <b>correr</b>, os adversários ganham <b>1 ponto</b>. Teste abaixo.',
                async f() {
                    P.balao('eu', 'Aceitar ou correr?', 'nos calmo');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Você decide</h3><p>Sua equipe tem 11. Escolha:</p><div class="opcoes" id="x-op"></div><p class="resposta" id="x-resp"></p>';
            const op = box.querySelector('#x-op'), resp = box.querySelector('#x-resp');
            const preparar = async () => {
                P.inclinar(22); nomes(); P.placar(11, 7);
                const m = monte(MONTE);
                const res = {};
                for (const k of ORDEM) res[k] = MAOS[k].map(([n, s], i) => P.carta(n, s, { ...L[k].mao(i), aberta: k === 'eu' }));
                res.par.forEach((c, i) => P.mover(c, { x: 38 + i * 12, y: 30, r: 0, aberta: true, s: 1.15 }, { dur: 0 }));
                P.carta(4, 'paus', { ...VIRA, aberta: true });
                return { res, m };
            };
            const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Aceitar'; b1.className = 'nos';
            const b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Correr'; b2.className = 'nos';
            b1.onclick = () => cena(async () => {
                Voz.falar('onze_aceitar');
                const { res } = await preparar();
                P.balao('eu', 'Aceito!', 'nos');
                await P.esperar(500);
                P.valendo(3, true);
                P.faixa('Vale 3 pontos', '<span style="font-weight:500">Ninguém pode pedir truco</span>', '', 56);
                await P.esperar(1600);
                P.extras.filter(e => e.classList.contains('faixa') || e.classList.contains('balao')).forEach(P.tirar);
                await jogar('eu', res.eu[2]); await jogar('dir', res.dir[0]);
                P.classe(res.eu[2], 'brilho');
                legenda('Você decide', 'Aceitaram: se <b class="nos">Nós</b> vencermos a mão, são <b>+3</b> e a partida acaba. Se <b class="eles">Eles</b> vencerem, marcam <b>+3</b>.');
                resp.textContent = 'No app: depois de Aceitar, só aparece o botão +3.'; resp.className = 'resposta ok';
            });
            b2.onclick = () => cena(async () => {
                Voz.falar('onze_correr');
                const { res } = await preparar();
                P.balao('eu', 'Corremos', 'nos calmo');
                await P.esperar(700);
                await recolher(ORDEM.flatMap(k => res[k]), null);
                P.placar(11, 8, 'eles');
                P.faixa('+1 para Eles', '<span style="font-weight:500">Ninguém joga as cartas</span>');
                legenda('Você decide', 'Correram: <b class="eles">Eles</b> ganham <b>1 ponto</b> sem jogar. O placar fica 11 a 8.');
                resp.textContent = 'No app: toque em Correr e o ponto é marcado sozinho.'; resp.className = 'resposta ok';
            });
            op.append(b1, b2);
        },
    });

    // 10. Escurinha e escurona
    let mesa10 = null;
    CAPS.push({
        id: 'escura', titulo: '11 a 11: Escurinha e Escurona', sub: 'Sem truco, jogando no escuro', mini: [10, 'espadas'], regra: R.escura,
        montar() { P.inclinar(22); nomes(); P.placar(11, 10); mesa10 = {}; },
        passos: [
            {
                t: 'Empatou em <b>11 a 11</b>. Ninguém mais pode pedir truco. Combinem: <b>Escurinha</b> ou <b>Escurona</b>.',
                async f() {
                    await P.esperar(300);
                    P.placar(11, 11, 'eles');
                    P.faixa('11 a 11', '<span style="font-weight:500">Sem truco · a mão decide a partida</span>');
                },
            },
            {
                t: '<b>Escurinha:</b> as cartas ficam viradas para baixo. Só o <b>jogador da vez</b> olha as próprias cartas, sem mostrar nem falar.',
                async f() {
                    P.extras.filter(e => e.classList.contains('faixa')).forEach(P.tirar);
                    const m = monte({ x: 50, y: 50 });
                    mesa10.mao = await distribuir(m, MAOS, { inicio: 'eu', abrirEu: false });
                    await P.mover(m, { ...MONTE }, { dur: 400, arco: 10, mudo: true });
                    const v = P.carta(4, 'paus', { ...MONTE, aberta: false });
                    await P.mover(v, { ...VIRA, aberta: true }, { dur: 600, arco: 50 });
                },
            },
            {
                t: 'Sua vez: <b>você olha</b> suas 3 cartas, escolhe e joga. Depois elas voltam a ficar escondidas.',
                async f() {
                    const e = mesa10.mao.eu;
                    const olho = P.rotulo('Sua vez · só você olha', 50, 70, 'nos');
                    await Promise.all(e.map((c, i) => P.virar(c, true, 500, i * 80)));
                    await P.esperar(900);
                    await jogar('eu', e[0]);
                    await Promise.all(e.slice(1).map((c, i) => P.virar(c, false, 450, i * 80)));
                    P.tirar(olho);
                },
            },
            {
                t: 'Agora é a vez do jogador da direita: <b>só ele</b> olha as cartas dele e joga.',
                async f() {
                    const d = mesa10.mao.dir;
                    const olho = P.balao('dir', 'Minha vez', 'eles calmo');
                    await P.esperar(800);
                    await jogar('dir', d[0]);
                    P.tirar(olho);
                    await P.esperar(300);
                    P.classe(mesa10.mao.eu[0], 'brilho'); P.classe(d[0], 'apagada'); Som.tocar('ganha');
                },
            },
            {
                t: '<b>Escurona:</b> ninguém olha nada! Cada um escolhe uma carta <b>na sorte</b>. Quem ganhar os tombos leva. Teste abaixo.',
                async f() {
                    const todas = ORDEM.flatMap(k => mesa10.mao[k]);
                    await Promise.all(todas.filter(c => c.p.aberta).map(c => P.virar(c, false, 450)));
                    P.cartas.forEach(c => { P.classe(c, 'brilho', false); P.classe(c, 'apagada', false); });
                    P.faixa('Escurona', '<span style="font-weight:500">Tudo no escuro, pura sorte</span>');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Jogue a Escurona</h3><p>Toque numa das suas 3 cartas viradas. Vira 4: manilhas são os 5.</p><div class="opcoes"><button type="button" id="x-novo">Dar as cartas</button></div><p class="resposta" id="x-resp"></p>';
            const resp = box.querySelector('#x-resp');
            box.querySelector('#x-novo').onclick = () => {
                resp.textContent = ''; resp.className = 'resposta';
                Voz.falar('escura_x');
                const baralho = [];
                for (const s of Cartas.NAIPES) for (const n of SEQ) if (!(n === 4 && s === 'paus')) baralho.push([n, s]);
                baralho.sort(() => Math.random() - .5);
                cena(async () => {
                    P.inclinar(22); nomes(); P.placar(11, 11);
                    P.carta(4, 'paus', { ...VIRA, aberta: true }); monte(MONTE);
                    const minhas = baralho.slice(0, 3).map(([n, s], i) => P.carta(n, s, { x: 50, y: 50, aberta: false }));
                    const deles = baralho[3];
                    await Promise.all(minhas.map((c, i) => P.mover(c, { ...L.eu.mao(i), aberta: false }, { dur: 450, arco: 40, atraso: i * 120 })));
                    legenda('Escurona', 'Escolha uma carta <b>no escuro</b>.');
                    let feito = false;
                    minhas.forEach(c => {
                        c.el.classList.add('tocavel');
                        c.el.onclick = async ev => {
                            ev.stopPropagation(); if (feito) return; feito = true;
                            minhas.forEach(x => x.el.classList.remove('tocavel'));
                            P.pular = false;
                            await jogar('eu', c);
                            const ce = P.carta(deles[0], deles[1], { ...L.dir.mao(1), aberta: false });
                            await jogar('dir', ce);
                            await P.esperar(300);
                            const fa = forca(c.n, c.s, 5), fb = forca(ce.n, ce.s, 5);
                            Voz.falar(fa === fb ? 'empachou' : fa > fb ? 'sorte' : 'azar');
                            if (fa === fb) { P.classe(c, 'erro'); P.classe(ce, 'erro'); resp.textContent = 'Empachou! Na mesa, quem ganhar o próximo tombo leva.'; resp.className = 'resposta'; Som.tocar('erro'); }
                            else if (fa > fb) { P.classe(c, 'brilho'); P.classe(ce, 'apagada'); resp.textContent = 'Sorte! Sua carta ganhou o tombo.'; resp.className = 'resposta ok'; Som.tocar('ganha'); P.festa('#70d2ff'); }
                            else { P.classe(ce, 'brilho'); P.classe(c, 'apagada'); resp.textContent = 'Azar! A carta deles ganhou este tombo.'; resp.className = 'resposta nao'; Som.tocar('erro'); }
                            legenda('Escurona', `Você tirou <b>${nomeCarta(c.n, c.s)}</b>; eles, <b>${nomeCarta(ce.n, ce.s)}</b>. Toque em <b>Dar as cartas</b> para jogar de novo.`);
                        };
                    });
                });
            };
        },
    });

    // 11. No placar do app
    function telaApp(nos, eles, banner = '') {
        const el = document.createElement('div');
        el.className = 'app-mini';
        const bts = t => [1, -1, 3, 6, 9, 12].map(v => `<span data-t="${t}" data-v="${v}">${v > 0 ? '+' + v : '−1'}</span>`).join('');
        el.innerHTML = `<div class="app-tela">${banner ? `<div class="app-banner">${banner}</div>` : ''}<div class="app-times">
<div class="app-time nos"><h4>Nós</h4><div class="pl" data-pl="0">${nos}</div><div class="app-bts">${bts(0)}</div></div>
<div class="app-time eles"><h4>Eles</h4><div class="pl" data-pl="1">${eles}</div><div class="app-bts">${bts(1)}</div></div></div></div>`;
        palco.append(el);
        P.extras.push(el);
        return el;
    }
    async function tocarApp(el, time, valor, novo) {
        const b = el.querySelector(`span[data-t="${time}"][data-v="${valor}"]`);
        await P.esperar(500);
        if (b) b.classList.add('toque');
        Som.tocar('ping');
        await P.esperar(350);
        if (b) b.classList.remove('toque');
        const pl = el.querySelector(`[data-pl="${time}"]`);
        pl.textContent = novo;
        if (!P.rapido) pl.animate([{ transform: 'scale(1.6)', color: '#ffe3a1' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
    }
    function soBotoes(el, vis) {
        el.querySelectorAll('.app-bts span').forEach(s => { s.style.visibility = vis.includes(Number(s.dataset.v)) ? 'visible' : 'hidden'; });
    }
    let app11 = null;
    CAPS.push({
        id: 'app', titulo: 'Marcando no placar do app', sub: 'Qual botão usar em cada situação', mini: [12, 'copas'], regra: R.app,
        montar() { P.inclinar(10); app11 = telaApp(0, 0); },
        passos: [
            { t: 'Ganhou a mão <b>sem truco</b>: toque <b>+1</b> na equipe que venceu.', async f() { await tocarApp(app11, 0, 1, 1); } },
            { t: '<b>Correram do truco</b>: também é <b>+1</b>, para quem pediu.', async f() { await tocarApp(app11, 1, 1, 1); } },
            { t: '<b>Truco aceito</b> (ou correram do Seis): <b>+3</b> para quem venceu.', async f() { await tocarApp(app11, 0, 3, 4); } },
            { t: '<b>Seis</b> aceito: <b>+6</b>. Nove aceito: <b>+9</b>. Doze aceito: <b>+12</b>. Correu de um aumento? Use o valor de antes.', async f() { await tocarApp(app11, 1, 6, 7); } },
            {
                t: 'Na <b>Mão de 11</b> o app pergunta <b>Aceitar</b> ou <b>Correr</b>. Aceitando, só aparece o <b>+3</b>.',
                async f() {
                    P.tirar(app11);
                    app11 = telaApp(11, 7, 'Mão de 11 · Nós<div class="bts"><span>Aceitar</span><span>Correr</span></div>');
                    soBotoes(app11, []);
                    await P.esperar(900);
                    const ac = app11.querySelector('.app-banner .bts span');
                    if (ac) ac.classList.add('toque');
                    await P.esperar(500);
                    app11.querySelector('.app-banner').innerHTML = 'Mão de 11 aceita<br><small>Marque três pontos para quem vencer a mão.</small>';
                    soBotoes(app11, [3]);
                },
            },
            {
                t: 'Em <b>11 a 11</b> (escurinha) só aparece o <b>+1</b>: quem vencer a mão ganha a partida. Errou algo? Use <b>Desfazer</b> ou <b>Corrigir placar</b>.',
                async f() {
                    P.tirar(app11);
                    app11 = telaApp(11, 11, 'Escurinha<br><small>11 a 11. A mão vale um ponto, sem truco.</small>');
                    soBotoes(app11, [1]);
                    await tocarApp(app11, 0, 1, 12);
                    P.festa('#70d2ff');
                },
            },
        ],
        extra(box) {
            box.innerHTML = '<h3>Teste: qual botão?</h3><p id="x-perg"></p><div class="opcoes numeros" id="x-op"></div><p class="resposta" id="x-resp"></p>';
            const PERG = [
                ['Pediram truco, os outros aceitaram, e a sua equipe venceu.', 3, 'na sua equipe'],
                ['Você pediu truco e eles correram.', 1, 'na sua equipe'],
                ['Eles pediram Seis e vocês correram.', 3, 'na equipe Eles'],
                ['Pediram Nove, aceitaram, e vocês venceram.', 9, 'na sua equipe'],
                ['Mão normal, ninguém pediu nada. Vocês venceram.', 1, 'na sua equipe'],
                ['Pediram Doze e o outro lado correu.', 9, 'para quem pediu o Doze'],
                ['Mão de 11 aceita e vocês venceram.', 3, 'na sua equipe'],
                ['Você pediu truco vendo a mesa, eles aceitaram, e empachou.', 3, 'na equipe Eles'],
            ];
            let i = 0;
            const perg = box.querySelector('#x-perg'), op = box.querySelector('#x-op'), resp = box.querySelector('#x-resp');
            function mostrar(falar = false) {
                const [q, c, quem] = PERG[i % PERG.length];
                if (falar) Voz.falar('app_q' + (i % PERG.length + 1));
                perg.textContent = q; resp.textContent = ''; resp.className = 'resposta'; op.innerHTML = '';
                [1, 3, 6, 9, 12].forEach(v => {
                    const b = document.createElement('button'); b.type = 'button'; b.textContent = '+' + v;
                    b.onclick = () => {
                        op.querySelectorAll('button').forEach(x => x.disabled = true);
                        b.classList.add(v === c ? 'certo' : 'errado');
                        if (v !== c) [...op.children].find(x => x.textContent === '+' + c).classList.add('certo');
                        resp.textContent = v === c ? `Certo! +${c} ${quem}.` : `É +${c}, ${quem}.`;
                        resp.className = 'resposta ' + (v === c ? 'ok' : 'nao');
                        Som.tocar(v === c ? 'ganha' : 'erro');
                        Voz.falar(v === c ? 'acertou' : 'errou');
                        const n = document.createElement('button'); n.type = 'button'; n.textContent = 'Próxima';
                        n.style.fontFamily = 'inherit'; n.style.fontSize = '.95rem';
                        n.onclick = () => { i++; mostrar(true); };
                        op.append(n);
                    };
                    op.append(b);
                });
            }
            mostrar();
        },
    });

    /* ================= Navegação entre passos ================= */
    let cap = null, capIdx = -1, passo = -1, sujo = false, rodando = Promise.resolve(), geracao = 0;
    const vistos = new Set(ler('manual_vistos', []));

    function legenda(rotulo, html) {
        $('passo-n').textContent = rotulo;
        $('passo-txt').innerHTML = html;
        const l = $('legenda'); l.classList.remove('troca'); void l.offsetWidth; l.classList.add('troca');
    }
    function atualizarControles() {
        const n = cap.passos.length;
        $('ant').disabled = passo <= 0 && !sujo;
        const ultimo = passo >= n - 1 && !sujo;
        $('prox').innerHTML = ultimo
            ? (capIdx < CAPS.length - 1 ? 'Próximo capítulo' : 'Concluir') + ' <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>'
            : 'Próximo <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>';
        $('prox').classList.toggle('chamar', !sujo);
        const pts = $('pontos'); pts.innerHTML = '';
        cap.passos.forEach((_, i) => {
            const b = document.createElement('button'); b.type = 'button';
            b.setAttribute('aria-label', 'Passo ' + (i + 1));
            if (!sujo && i === passo) b.className = 'atual'; else if (i < passo) b.className = 'feito';
            b.onclick = () => irPara(i);
            pts.append(b);
        });
    }

    // Interrompe o que está rodando e executa uma nova sequência no palco.
    function executar(fn) {
        const minha = ++geracao;
        P.pularTudo();
        const anterior = rodando;
        rodando = (async () => {
            await anterior.catch(() => {});
            if (minha !== geracao) return;
            P.pular = false; P.instante = false;
            try { await fn(() => minha !== geracao); } catch (e) { console.error(e); }
        })();
        return rodando;
    }

    function irPara(alvo) {
        alvo = Math.max(0, Math.min(cap.passos.length - 1, alvo));
        const continuar = !sujo && alvo === passo + 1;
        const antes = passo;
        passo = alvo; sujo = false;
        atualizarControles();
        legenda(`Passo ${alvo + 1} de ${cap.passos.length}`, cap.passos[alvo].t);
        Voz.falar(cap.id + '_' + (alvo + 1));
        executar(async () => {
            if (!continuar || antes === -1) {
                P.limpar();
                P.instante = true;
                cap.montar();
                for (let i = 0; i < alvo; i++) await cap.passos[i].f();
                P.instante = false;
            }
            await cap.passos[alvo].f();
        });
        if (alvo === cap.passos.length - 1) marcarVisto(cap.id);
    }

    // Cena livre (área "Experimente")
    function cena(fn) {
        sujo = true;
        atualizarControles();
        executar(async () => { P.limpar(); await fn(); });
        palco.scrollIntoView({ behavior: MOVIMENTO_REDUZIDO ? 'auto' : 'smooth', block: 'nearest' });
    }

    function marcarVisto(id) {
        vistos.add(id);
        guardar('manual_vistos', [...vistos]);
    }

    /* ================= Telas ================= */
    function abrirCapitulo(i, { semHistorico = false } = {}) {
        capIdx = i; cap = CAPS[i]; passo = -1; sujo = false;
        $('inicio').hidden = true; $('capitulo').hidden = false;
        $('topo-titulo').textContent = (i + 1) + ' de ' + CAPS.length;
        $('voltar-txt').textContent = 'Capítulos';
        $('cap-num').textContent = 'Capítulo ' + (i + 1);
        $('cap-titulo').textContent = cap.titulo;
        $('regra-corpo').innerHTML = cap.regra;
        $('regra').open = false;
        const ex = $('extra');
        ex.innerHTML = '';
        ex.hidden = !cap.extra;
        if (cap.extra) cap.extra(ex);
        $('cap-ant').disabled = i === 0;
        $('cap-ant-t').textContent = i > 0 ? CAPS[i - 1].titulo : '';
        $('cap-prox').disabled = false;
        $('cap-prox-t').textContent = i < CAPS.length - 1 ? CAPS[i + 1].titulo : 'Voltar aos capítulos';
        if (!semHistorico) history.pushState({ cap: i }, '', '#' + cap.id);
        window.scrollTo({ top: 0 });
        irPara(0);
    }
    function abrirInicio({ semHistorico = false } = {}) {
        geracao++; P.pularTudo(); Voz.parar();
        cap = null; capIdx = -1;
        $('capitulo').hidden = true; $('inicio').hidden = false;
        $('topo-titulo').textContent = 'Como jogar';
        $('voltar-txt').textContent = 'Placar';
        if (!semHistorico && location.hash) history.pushState({}, '', location.pathname + location.search);
        montarLista();
    }

    function montarLista() {
        const ol = $('lista'); ol.innerHTML = '';
        CAPS.forEach((c, i) => {
            const li = document.createElement('li');
            li.className = 'cap-item' + (vistos.has(c.id) ? ' visto' : '');
            li.innerHTML = `<button type="button"><span class="cap-mini">${svgFrente(c.mini[0], c.mini[1])}</span>
<span><span class="cap-num">Capítulo ${i + 1}</span><strong>${c.titulo}</strong><small>${c.sub}</small></span>
<span class="cap-visto" aria-label="${vistos.has(c.id) ? 'Visto' : 'Não visto'}">✓</span></button>`;
            li.querySelector('button').onclick = () => abrirCapitulo(i);
            ol.append(li);
        });
    }

    function montarHero() {
        const leque = $('hero-leque');
        const cartas = [[1, 'espadas'], [3, 'copas'], [12, 'ouros'], [4, 'paus']];
        const angs = [-24, -8, 8, 24];
        cartas.forEach(([n, s], i) => {
            const d = document.createElement('div');
            d.className = 'hero-carta';
            d.innerHTML = svgFrente(n, s);
            d.style.transform = `translate(-50%, -50%) rotate(0deg) translateZ(${i}px)`;
            leque.append(d);
            setTimeout(() => { d.style.transform = `translate(-50%, -50%) rotate(${angs[i]}deg) translateY(-6px) translateZ(${i * 2}px)`; }, 200 + i * 120);
        });
        const hp = $('hero-palco');
        const inclinar = (x, y) => { leque.style.transform = `rotateY(${x * 16}deg) rotateX(${8 - y * 12}deg)`; };
        hp.addEventListener('pointermove', e => {
            const r = hp.getBoundingClientRect();
            leque.style.animation = 'none';
            inclinar((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
        });
        hp.addEventListener('pointerleave', () => { leque.style.transform = ''; leque.style.animation = ''; });
    }

    /* ================= Eventos ================= */
    $('prox').onclick = () => {
        Som.iniciar();
        if (sujo) { irPara(passo < 0 ? 0 : passo); return; }
        if (passo < cap.passos.length - 1) irPara(passo + 1);
        else if (capIdx < CAPS.length - 1) abrirCapitulo(capIdx + 1);
        else { abrirInicio(); Voz.falar('fim'); }
    };
    $('ant').onclick = () => { if (sujo) irPara(passo); else irPara(passo - 1); };
    $('repetir').onclick = () => { passo = -1; sujo = false; irPara(0); };
    $('cap-ant').onclick = () => capIdx > 0 && abrirCapitulo(capIdx - 1);
    $('cap-prox').onclick = () => capIdx < CAPS.length - 1 ? abrirCapitulo(capIdx + 1) : abrirInicio();
    $('comecar').onclick = () => { Som.iniciar(); abrirCapitulo(0); };
    $('voltar').addEventListener('click', e => {
        if (cap) { e.preventDefault(); history.length > 1 && location.hash ? history.back() : abrirInicio(); }
    });
    const atualizarVoz = () => {
        $('voz').setAttribute('aria-pressed', String(Voz.ligado));
        $('voz').classList.toggle('desligado', !Voz.ligado);
        $('voz').setAttribute('aria-label', Voz.ligado ? 'Narração ligada' : 'Narração desligada');
    };
    $('voz').onclick = () => {
        Voz.pronto = true;
        Voz.ligado = !Voz.ligado; guardar('manual_voz', Voz.ligado); atualizarVoz();
        if (Voz.ligado && cap && !sujo) Voz.falar(cap.id + '_' + (passo + 1)); else if (!Voz.ligado) Voz.parar();
    };
    atualizarVoz();
    const atualizarSom = () => {
        $('som').setAttribute('aria-pressed', String(Som.ligado));
        $('som-on').style.display = Som.ligado ? '' : 'none';
        $('som-off').style.display = Som.ligado ? 'none' : '';
    };
    $('som').onclick = () => { Som.ligado = !Som.ligado; guardar('manual_som', Som.ligado); atualizarSom(); if (Som.ligado) Som.tocar('ping'); };
    atualizarSom();

    document.addEventListener('keydown', e => {
        if (!cap || e.target.closest('input, textarea')) return;
        if (e.key === 'ArrowRight') $('prox').click();
        if (e.key === 'ArrowLeft') $('ant').click();
    });
    // Deslizar o palco para avançar/voltar
    let toqueX = null;
    palco.addEventListener('touchstart', e => { toqueX = e.touches[0].clientX; }, { passive: true });
    palco.addEventListener('touchend', e => {
        if (toqueX === null) return;
        const dx = e.changedTouches[0].clientX - toqueX; toqueX = null;
        if (Math.abs(dx) > 60) (dx < 0 ? $('prox') : $('ant')).click();
    });

    function rotaAtual() {
        const id = location.hash.slice(1);
        const i = CAPS.findIndex(c => c.id === id);
        if (i >= 0) abrirCapitulo(i, { semHistorico: true });
        else abrirInicio({ semHistorico: true });
    }
    window.addEventListener('popstate', rotaAtual);

    $('glossario-corpo').innerHTML = htmlGlossario();
    $('ouvir-glossario').onclick = () => { Voz.pronto = true; Voz.falar('glossario', true); };
    $('glossario').addEventListener('toggle', () => { if (!$('glossario').open) Voz.parar(); });

    montarHero();
    rotaAtual();
})();
