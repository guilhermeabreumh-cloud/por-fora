// Efeitos sonoros gerados na hora, sem arquivos de áudio: uma caixinha de brinquedos de vinil.
// Cada som é desenhado uma vez, vira um AudioBuffer e fica guardado: tocar custa só dois nós.
(function (g) {
  const PF = (g.PF = g.PF || {});
  const SR = 32000; // basta para alto-falante de celular
  const VOZES = 6; // sons ao mesmo tempo; do mesmo, só 2
  let on = true;

  // ---------- desenho: escreve amostras em `out` ----------
  let out = null;
  let seed = 1;
  const ruidinho = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648); // sempre igual
  const ondas = new Map();
  function onda(h) { // um ciclo com os harmônicos pedidos
    const key = h.join();
    const w = ondas.get(key) || Float32Array.from({ length: 1024 }, (_, i) => h.reduce((s, a, k) => s + a * Math.sin((k + 1) * i * Math.PI / 512), 0));
    ondas.set(key, w);
    return w;
  }
  // f: um número ou uma lista de alturas por onde o som passa.
  const altura = (f, x) => {
    if (!f.length) return f;
    const k = Math.min(f.length - 2, Math.floor(x * (f.length - 1)));
    return f[k] * (f[k + 1] / f[k]) ** (x * (f.length - 1) - k);
  };
  const cabe = (t, d) => Math.min(Math.floor(d * SR), out.length - Math.floor(t * SR)); // amostras até o fim
  // t: início; d: duração; v: volume. segura: não decai, como um sopro. treme: [vezes por segundo, altura, volume].
  function tom(t, f, d, v, { h = [1], ataque = 0.0015, segura = false, treme = [0, 0, 0] } = {}) {
    const w = onda(h);
    const de = Math.floor(t * SR);
    const n = cabe(t, d);
    const cai = Math.exp(-4 / (d * SR));
    let fase = 0, passo = 0, vol = 0, resto = v;
    for (let i = 0; i < n; i++, resto *= cai) {
      const s = i / SR;
      const x = s / d;
      if (i % 16 === 0) {
        const mexe = Math.sin(s * treme[0] * 2 * Math.PI);
        passo = altura(f, x) * (1 + treme[1] * mexe) * 1024 / SR;
        vol = 1 - treme[2] * (0.5 + 0.5 * mexe);
      }
      fase += passo;
      out[de + i] += Math.min(1, s / ataque) * vol * (segura ? v * Math.min(1, (d - s) / 0.03) ** 2 : resto * (1 - x)) * w[fase & 1023];
    }
  }
  // Ruído filtrado em volta de f. q alto: mais afinado.
  function sopro(t, f, d, v, { q = 1, ataque = 0.001 } = {}) {
    const de = Math.floor(t * SR);
    const n = cabe(t, d);
    const cai = Math.exp(-4 / (d * SR));
    let a = 0, b = 0, k = 0, c = 0, resto = 2 * v;
    for (let i = 0; i < n; i++, resto *= cai) {
      const x = i / SR / d;
      if (i % 16 === 0) { k = Math.tan(Math.PI * altura(f, x) / SR); c = 1 / (1 + k * (k + 1 / q)); }
      const banda = c * (a + k * (ruidinho() - b));
      const baixa = b + k * banda;
      a = 2 * banda - a;
      b = 2 * baixa - b;
      out[de + i] += resto * Math.min(1, i / SR / ataque) * (1 - x) * banda;
    }
  }

  // ---------- instrumentos ----------
  const BUZINA = [1, .8, .9, .6, .5, .3, .2, .12];
  const borracha = (t, f, d, v, ataque = .0015, treme) => tom(t, f, d, v, { h: [1, .45, .2, .08], ataque, treme });
  const nota = (t, f, d, v, h, treme) => tom(t, f, d, v, { h, ataque: .012, segura: true, treme });
  const assobio = (t, f, d, v) => nota(t, f, d, v, [1, .15]);
  const madeira = (t, f, v = 1) => { tom(t, f, .06, v); tom(t, f * 2.57, .03, v * .5); sopro(t, f * 2, .012, v * .6); };
  const tamborim = (t, v = 1) => { [[760, 1], [1210, .6], [1630, .4]].forEach(([f, a]) => tom(t, [f * 1.12, f, f], .09, v * a)); sopro(t, 3200, .025, v * .8); };
  const surdo = (t, v = 1) => { tom(t, [420, 230, 190], .2, v, { h: [1, .6, .35, .15] }); sopro(t, 900, .03, v * .6); };
  const caixa = (t, v = 1, d = .11) => { sopro(t, 2300, d, v * 1.3, { q: .7 }); tom(t, [440, 340], .07, v * .7, { h: [1, .4] }); };
  const pandeiro = (t, v = 1) => { sopro(t, 5200, .09, v, { q: 2.5 }); [3900, 4700, 5900].forEach((f) => tom(t, f, .08, v * .22)); };
  const plim = (t, f, v = 1, d = .3) => { tom(t, f, d, v); tom(t, f * 2.76, d * .5, v * .3); tom(t, f * 2.005, d * .7, v * .25); };
  const agogo = (t, f, v = 1, d = .14) => { tom(t, f, d, v, { h: [1, 0, .4] }); tom(t, f * 1.51, d * .8, v * .7, { h: [1, 0, .25] }); sopro(t, 4000, .01, v * .5); };
  const corneta = (t, f, d, v = 1) => nota(t, [f * .94, f, f, f, f * .98], d, v, BUZINA, [24, .008, .12]);
  const cuica = (t, f, d, v = 1) => { nota(t, f, d, v, [1, .7, .5, .35, .18], [46, .03, .35]); sopro(t, 1500, d, v * .15, { ataque: .02 }); };
  const apito = (t, d, v = 1) => { nota(t, [2000, 2250, 2250], d, v, [1], [38, .03, .5]); sopro(t, 2600, d, v * .35, { q: 2, ataque: .01 }); };
  const boing = (t, f, d, v) => borracha(t, f, d, v, .004, [17, .13, 0]);

  // ---------- sons: [duração, força, pico, desenho] ----------
  // Força engorda (satura depois de nivelar); pico é o ponto mais alto da onda.
  const SONS = {
    // mão
    toque: [.05, 2.2, .42, () => { borracha(0, [560, 980], .05, 1); sopro(0, 2500, .008, .4); }],
    tique: [.03, 1.5, .45, () => { tom(0, 1250, .03, 1); tom(0, 3200, .015, .4); }],
    passa: [.14, 1.5, .4, () => { sopro(0, [900, 3200], .1, .8, { ataque: .03 }); borracha(0, [420, 700], .06, .6); tamborim(.06, .8); }],
    levanta: [.14, 1.3, .32, () => { borracha(0, [430, 620, 1050], .14, 1, .006); sopro(0, [1200, 3500], .12, .5, { ataque: .02 }); }],
    baixa: [.12, 1.4, .32, () => { borracha(0, [900, 520, 380], .08, .8); madeira(.055, 620, .8); }],
    erro: [.17, 1.6, .4, () => { madeira(0, 520); madeira(.09, 410); borracha(.09, [430, 330], .08, .6); }],
    // jogada
    revela: [.3, 1.5, .42, () => { caixa(0, .7); plim(.03, 1319, .9, .27); }],
    conta: [.14, 2.6, .62, () => { agogo(0, 880); surdo(0, .5); }],
    troca: [.17, 1.6, .6, () => { agogo(0, 1175, .9, .08); agogo(.07, 784, 1, .1); }],
    carimbo: [.16, 3.2, .62, () => { surdo(0, 1.2); sopro(0, 1300, .05, 1.4); madeira(.012, 700, .6); }],
    caixa: [.32, 1.5, .38, () => { madeira(0, 900, .7); pandeiro(.03, .4); plim(.05, 1976, .8, .12); plim(.11, 2637, 1, .21); }],
    mala: [.36, 1.6, .42, () => { madeira(0, 1500, .8); madeira(.1, 1150, .9); nota(.17, [380, 520, 470, 760], .17, .5, BUZINA, [31, .05, .6]); }],
    certo: [.3, 1.5, .5, () => { plim(0, 1047, .9, .14); plim(.08, 1568, 1, .22); pandeiro(.08, .35); }],
    errado: [.38, 1.3, .45, () => { corneta(0, 330, .12, .8); nota(.14, [311, 300, 220], .24, 1, BUZINA); }],
    passou: [.42, 1.2, .27, () => { assobio(0, [700, 1900], .15, .8); assobio(.18, [1900, 2100, 1100], .22, .8); tamborim(.17, .5); }],
    confete: [.4, 2.4, .6, () => { sopro(0, [2600, 900], .07, .9); tom(0, [900, 300], .05, .8); [2093, 2637, 1760, 3136, 2349].forEach((f, i) => plim(.08 + i * .045, f, .45, .13)); }],
    // festa
    fim: [.85, 1.7, .6, () => { corneta(0, 415, .17); corneta(.23, 415, .17); corneta(.46, 330, .38); surdo(.46, .8); }],
    ja: [.39, 1.4, .6, () => { caixa(0, 1); agogo(0, 1319, .8); apito(.03, .35, 1.1); }],
    flagra: [.5, 1.7, .65, () => { surdo(0, 1.6); caixa(0, 1.2); corneta(.1, 659, .09, .8); corneta(.2, 988, .29, .8); corneta(.2, 659, .29, .5); }],
    inocente: [.6, 1.4, .6, () => { surdo(0, 1); boing(.02, [620, 470], .22, .9); cuica(.24, [640, 520, 330], .34); }],
    grupo: [.65, 1.6, .6, () => { [523, 659, 784].forEach((f, i) => { corneta(i * .11, f, .1, .7); tamborim(i * .11, .7); }); corneta(.33, 1047, .3, .6); corneta(.33, 784, .3, .4); plim(.33, 2093, .5, .3); caixa(.33, .8); }],
    impostor: [.95, 1.5, .6, () => { [[784, 620], [740, 580], [700, 540]].forEach((f, i) => cuica(i * .17, f, .14)); cuica(.51, [660, 700, 520, 350], .43, 1.1); surdo(.51, .7); }],
    vendido: [.6, 1.6, .65, () => { surdo(0, 1); madeira(0, 900); plim(.08, 1760, .8, .16); plim(.18, 1760, .8, .2); corneta(.3, 784, .27, .7); corneta(.3, 1175, .27, .4); pandeiro(.3, .7); }],
    pregao: [.55, 1.5, .6, () => { corneta(0, 587, .1, .9); corneta(.15, 587, .1, .9); corneta(.3, 880, .22, .9); [0, .15, .225, .3].forEach((t) => pandeiro(t, .6)); }],
    nivel: [.6, 1.8, .6, () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { madeira(i * .075, f, .8); plim(i * .075, f, .8, .16); }); apito(.4, .18, .7); }],
    surpresa: [.6, 2.2, .6, () => { assobio(0, [400, 1500], .26, .7); boing(.27, [420, 640], .3, 1.1); pandeiro(.27, .6); }],
    recorde: [.9, 1.6, .6, () => { [0, .09, .18].forEach((t) => { caixa(t, .8); corneta(t, 784, .07, .7); }); corneta(.28, 1047, .14, .7); corneta(.45, 1319, .42, .6); corneta(.45, 1047, .42, .4); plim(.45, 2637, .6, .4); pandeiro(.45); }],
    podio: [1.15, 1.6, .6, () => { [0, .1, .25, .35, .5].forEach((t) => tamborim(t, .8)); [0, .25, .5].forEach((t) => surdo(t, .8)); corneta(0, 523, .2, .6); corneta(.25, 659, .2, .6); [784, 1047, 1319].forEach((f) => corneta(.5, f, .55, .45)); caixa(.5); apito(.72, .36, .5); }],
  };
  SONS.negado = SONS.erro;

  function acabar(forca, pico) { // nivela, engorda e apaga as pontas para não estalar
    const alto = out.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6);
    const teto = pico / Math.tanh(forca);
    const fim = out.length;
    for (let i = 0; i < fim; i++) out[i] = Math.tanh(out[i] / alto * forca) * teto * Math.min(1, (fim - 1 - i) / 160);
    const buf = ctx.createBuffer(1, fim, SR);
    buf.getChannelData(0).set(out);
    out = null;
    return buf;
  }
  const comecar = (segundos) => { out = new Float32Array(Math.ceil(segundos * SR)); seed = 1; };
  const prontos = new Map();
  function som(name) {
    if (!prontos.has(name)) {
      const [d, forca, pico, desenho] = SONS[name];
      comecar(d);
      desenho();
      prontos.set(name, acabar(forca, pico));
    }
    return prontos.get(name);
  }
  // Depois do primeiro toque, desenha o resto aos poucos, para nada atrasar a tela.
  let aquecendo = false;
  function aquecer() {
    if (aquecendo) return;
    aquecendo = true;
    const fila = Object.keys(SONS);
    const passo = () => {
      try { som(fila.shift()); } catch (e) { return; }
      if (fila.length) setTimeout(passo, 40);
    };
    setTimeout(passo, 300);
  }

  // ---------- saída ----------
  let ctx = null;
  let saida = null;
  let vozes = [];
  let espera = null; // o último som pedido com o áudio ainda parado
  let falhas = 0;
  let visto = null; // a última vez em que o relógio do áudio andou
  function ligar() {
    const AC = g.AudioContext || g.webkitAudioContext;
    if (!AC || falhas > 2) return false;
    // iPhone: depois de uma ligação, diz que toca com o relógio parado. Só um contexto novo resolve.
    const parou = ctx && ctx.state === 'running' && ctx.currentTime === visto.audio && Date.now() - visto.em > 1000;
    if (ctx && (parou || ctx.state === 'closed')) {
      try { const p = ctx.close(); if (p) p.catch(() => {}); } catch (e) { /* já fechado */ }
      ctx = null;
      vozes = [];
    }
    if (!ctx) {
      falhas++;
      const novo = new AC();
      const limite = novo.createDynamicsCompressor();
      for (const [k, v] of Object.entries({ threshold: -4, knee: 0, ratio: 14, attack: 0.002, release: 0.09 })) limite[k].value = v;
      const teto = novo.createWaveShaper(); // o que escapar do limitador para em 0,88
      teto.curve = Float32Array.of(-0.88, 0, 0.88);
      saida = novo.createGain();
      saida.gain.value = 0.95;
      saida.connect(limite);
      limite.connect(teto);
      teto.connect(novo.destination);
      ctx = novo;
      falhas = 0;
      visto = { audio: -1, em: 0 };
    }
    if (ctx.currentTime !== visto.audio) visto = { audio: ctx.currentTime, em: Date.now() };
    aquecer();
    return true;
  }
  function calar(voz) {
    vozes = vozes.filter((x) => x !== voz);
    try {
      const t = ctx.currentTime;
      voz.v.gain.setValueAtTime(1, t);
      voz.v.gain.linearRampToValueAtTime(0, t + 0.012);
      voz.src.stop(t + 0.015);
    } catch (e) { /* já parou */ }
  }
  function soltar(name, buf, varia, desde = 0) {
    const t = ctx.currentTime;
    // Um som de verdade cala o clique do botão que o chamou.
    if (!LEVES.includes(name)) vozes.filter((x) => LEVES.includes(x.name) && t - x.t < 0.06).forEach(calar);
    const iguais = vozes.filter((x) => x.name === name);
    if (iguais.length && t - iguais[iguais.length - 1].t < 0.02) return null;
    if (iguais.length > 1) calar(iguais[0]);
    if (vozes.length >= VOZES) calar(vozes[0]);
    const src = ctx.createBufferSource();
    const v = ctx.createGain();
    const voz = { name, src, v, t };
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * varia;
    src.connect(v);
    v.connect(saida);
    src.onended = () => { vozes = vozes.filter((x) => x !== voz); src.disconnect(); v.disconnect(); };
    src.start(t, desde);
    vozes.push(voz);
    return voz;
  }
  const LEVES = ['toque', 'passa'];
  const EXATOS = ['tique', 'conta', 'ja', 'fim']; // marcam o tempo: quase sem variação
  // Com o áudio suspenso ou interrompido, guarda só o último pedido: nada de rajada quando ele voltar.
  function pedir(toca) {
    if (!ctx.state || ctx.state === 'running') return void toca(0);
    espera = { toca, em: Date.now() };
    const volta = ctx.resume();
    if (volta) volta.then(() => {
      const e = espera;
      if (!e || !on || ctx.state !== 'running') return;
      espera = null;
      e.toca((Date.now() - e.em) / 1000);
    }).catch(() => {});
  }
  function play(name) {
    if (!on || !Object.hasOwn(SONS, name)) return;
    try {
      if (!ligar()) return;
      pedir((atraso) => { if (atraso < 0.4) soltar(name, som(name), EXATOS.includes(name) ? 0.01 : 0.04); });
    } catch (e) { /* som é opcional */ }
  }
  function vibrate(p) {
    try {
      const { userActivation } = g.navigator;
      if (userActivation && !userActivation.hasBeenActive) return; // logo depois de recarregar, o navegador recusa e reclama
      if (on && navigator.vibrate) navigator.vibrate(p);
    } catch (e) { /* opcional */ }
  }

  // ---------- tambor ----------
  let roll = null; // o rufar que está tocando
  function rufar(ms) { // duas mãos na caixa, cada vez mais forte e mais depressa
    const golpes = [1, 0.85].map((v) => { comecar(0.07); caixa(0, v, 0.07); return out; });
    comecar(ms / 1000);
    let mao = 0;
    for (let at = 0; at < out.length; at += Math.floor(SR * (0.058 - 0.022 * at / out.length))) {
      const forca = (0.25 + 0.75 * at / out.length) * (0.85 + Math.random() * 0.15);
      const golpe = golpes[mao++ % 2];
      for (let i = 0; i < golpe.length && at + i < out.length; i++) out[at + i] += golpe[i] * forca;
    }
    return acabar(1.5, 0.65);
  }
  function drum(ms) {
    hush();
    if (!on || !(ms > 0 && ms <= 20000)) return;
    const meu = (roll = {});
    vibrate(Array.from({ length: Math.floor(ms / 100) }, (_, i) => (i % 2 ? 85 : 15)));
    try {
      if (!ligar()) return;
      const buf = rufar(ms);
      pedir((atraso) => { if (roll === meu && atraso < ms / 1000) meu.voz = soltar('tambor', buf, 0, atraso); });
    } catch (e) { /* som é opcional */ }
  }
  function hush() {
    if (!roll) return;
    const { voz } = roll;
    roll = null;
    if (voz && vozes.includes(voz)) calar(voz);
    vibrate(0);
  }
  function set(v) {
    if (!v) { hush(); espera = null; vozes.slice().forEach(calar); }
    on = !!v;
  }
  PF.sound = { play, vibrate, drum, hush, set };
})(globalThis);
