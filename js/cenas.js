/* Por Fora: cenários dos temas em SVG inline. Script clássico, sem DOM: só devolve strings.
   PF.cenas.cartaz(id) preenche o cartão do tema; PF.cenas.faixa(id) é o cenário no pé da carta secreta;
   PF.cenas.cor(id) é a cor principal. Luz sempre do alto à esquerda. As animações moram em cenas.css:
   cada classe cn-* gira ou cresce em volta da origem local do grupo, por isso o desenho é feito em volta de 0,0. */
(function (g) {
  const PF = (g.PF = g.PF || {});
  const T = '#1b1030';

  const CORES = {
    futebol: '#3fcc66', filmes: '#ffc02e', comida: '#ff6650', games: '#a877ff', animais: '#b9e03c',
    desenhos: '#6a9dff', esportes: '#ff9233', musica: '#ff5c93', lugares: '#45c6ff', paises: '#c4ecff', profissoes: '#7fe0bd',
    casa: '#ffab91', brasil: '#17c7b4', festa18: '#ee6be8', custom: '#c9b3ff'
  };

  /* ---------- ferramentas ---------- */

  let serie = 0;
  const n = (v) => String(Math.round(v * 10) / 10);
  const pol = (ps) => 'M' + ps.map((p) => n(p[0]) + ' ' + n(p[1])).join('L') + 'Z';

  // Cada chamada tem a própria caneta: ids únicos, mesmo com várias cópias na página.
  function caneta() {
    const base = 'cn' + (++serie).toString(36) + '-';
    let k = 0;
    const id = () => base + (++k).toString(36);
    const paradas = (a) => a.map((s, i) => {
      const p = Array.isArray(s) ? s : [s, i / (a.length - 1)];
      return '<stop offset="' + n(p[1] * 100) + '%" stop-color="' + p[0] + '"' + (p[2] === undefined ? '' : ' stop-opacity="' + p[2] + '"') + '/>';
    }).join('');
    const c = { defs: '', id }, prontas = {};
    // peça repetida: desenha uma vez e reaproveita (sem animação dentro)
    c.reusa = (nome, faz) => {
      if (!prontas[nome]) { const i = prontas[nome] = id(), m = faz(); c.defs += '<g id="' + i + '">' + m + '</g>'; }
      return '<use href="#' + prontas[nome] + '"/>';
    };
    const tinta = (tipo, onde, a) => { // mesma tinta, mesmo id
      const m = onde + '>' + paradas(a) + '</' + tipo + 'Gradient>';
      if (!prontas[m]) { prontas[m] = id(); c.defs += '<' + tipo + 'Gradient id="' + prontas[m] + '" ' + m; }
      return 'url(#' + prontas[m] + ')';
    };
    c.lin = (a, x2, y2) => tinta('linear', 'x2="' + (x2 === undefined ? 1 : x2) + '" y2="' + (y2 === undefined ? 1 : y2) + '"', a);
    c.rad = (a, x, y, r) => tinta('radial', 'cx="' + (x === undefined ? 0.34 : Math.round(x * 100) / 100) + '" cy="' + (y === undefined ? 0.28 : Math.round(y * 100) / 100) + '" r="' + (r || 0.8) + '"', a);
    return c;
  }

  const em = (x, y, giro, s, dentro) => '<g transform="translate(' + x + ' ' + y + ')' + (giro ? ' rotate(' + giro + ')' : '') + (s && s !== 1 ? ' scale(' + s + ')' : '') + '">' + dentro + '</g>';
  const anima = (qual, dentro, atraso) => '<g class="cn-' + qual + (atraso ? ' cn-d' + atraso : '') + '">' + dentro + '</g>';
  const cheio = (d, cor, op) => '<path d="' + d + '" fill="' + cor + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const traco = (d, cor, w, op) => '<path d="' + d + '" stroke="' + cor + '" stroke-width="' + n(w) + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const peca = (d, cor, w) => '<path d="' + d + '" fill="' + cor + '" stroke="' + T + '" stroke-width="' + (w || 3.6) + '"/>';
  const tubo = (d, cor, w, luz) => traco(d, T, w + 6.4) + traco(d, cor, w) + (luz ? '<g transform="translate(-1 -1.2)">' + traco(d, luz, w * 0.28, 0.85) + '</g>' : '');

  const elip = (x, y, a, b) => 'M' + n(x - a) + ' ' + n(y) + 'a' + n(a) + ' ' + n(b) + ' 0 1 1 ' + n(a * 2) + ' 0a' + n(a) + ' ' + n(b) + ' 0 1 1 ' + n(-a * 2) + ' 0Z';
  const bolinha = (x, y, r) => elip(x, y, r, r);
  const caixa = (x, y, w, h, r) => 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (h - 2 * r) + 'q0 ' + r + ' ' + -r + ' ' + r + 'h' + -(w - 2 * r) + 'q' + -r + ' 0 ' + -r + ' ' + -r + 'v' + -(h - 2 * r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'Z';

  /* Sólido de vinil: cor, miolo, sombra de forma embaixo à direita, luz de borda em cima à esquerda, contorno.
     o: s cor da sombra, so força, e espessura, w contorno, l força da luz, m miolo, x extrusão [dx, dy, cor] */
  function solido(c, d, cor, o) {
    o = o || {};
    const k = c.id(), p = c.id(), e = o.e || 6, w = o.w || 3.6;
    const usa = (at) => '<use href="#' + p + '" ' + at + '/>';
    let fora = '';
    if (o.x) {
      const passos = Math.max(2, Math.ceil(Math.hypot(o.x[0], o.x[1]) / 3.6));
      let a = '';
      for (let i = passos; i > 0; i--) {
        const t = 'transform="translate(' + n(o.x[0] * i / passos) + ' ' + n(o.x[1] * i / passos) + ')"';
        a += usa(t);
      }
      fora = '<g stroke="' + T + '" stroke-width="' + w + '">' + a + '</g><g fill="' + o.x[2] + '">' + a + '</g>';
    }
    return '<clipPath id="' + k + '"><path id="' + p + '" d="' + d + '"/></clipPath>' + fora +
      '<g clip-path="url(#' + k + ')">' + usa('fill="' + cor + '"') + (o.m || '') +
      usa('stroke="' + (o.s || T) + '" stroke-opacity="' + (o.so || 0.3) + '" stroke-width="' + n(e * 2) + '" transform="translate(' + n(-e * 0.6) + ' ' + n(-e * 0.7) + ')"') +
      usa('stroke="#fff" stroke-opacity="' + (o.l || 0.65) + '" stroke-width="2.2" transform="translate(2.7 2.9)"') + '</g>' +
      usa('stroke="' + T + '" stroke-width="' + w + '"');
  }

  // brilho em gota: um risco gordo e um pingo
  const gota = (x, y, giro, s) => em(n(x), n(y), giro, n(s * 10) / 10, '<path d="M-7 1C-6-4 3-6 7-3C9 0 5 2 1 2C-3 2-6 5-7 1Z" fill="#fff"/><circle cx="-9.5" cy="6" r="2" fill="#fff"/>');
  const faisca = (x, y, s, cor, atraso) => em(x, y, 0, s, anima('brilha', '<path d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z" fill="' + (cor || '#fff') + '"/>', atraso));
  const chaoSombra = (x, y, a, b, cor) => cheio(elip(x, y, a, b || a * 0.16), cor || T, cor ? 0.55 : 0.2);

  /* ---------- fundos dos cartazes ---------- */

  function fundo(c, tipo, cor, claro, escuro, x, y) {
    let m = '<path d="M0 0H160V160H0Z" fill="' + c.rad([claro, [cor, 0.55], escuro], x / 160, y / 160, 0.95) + '"/>';
    if (tipo === 'raios') {
      let d = '';
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        d += pol([[0, 0], [Math.cos(a) * 230, Math.sin(a) * 230], [Math.cos(a + 0.26) * 230, Math.sin(a + 0.26) * 230]]);
      }
      m += em(x, y, 0, 1, anima('raios', cheio(d, claro, 0.55)));
    } else if (tipo === 'vento') {
      let d = '';
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9, P = (r, b) => n(Math.cos(a + b) * r) + ' ' + n(Math.sin(a + b) * r);
        d += 'M0 0Q' + P(110, 0) + ' ' + P(220, 0.55) + 'L' + P(220, 0.9) + 'Q' + P(110, 0.35) + ' 0 0Z';
      }
      m += em(x, y, 0, 1, anima('raios', cheio(d, claro, 0.5)));
    } else if (tipo === 'aneis') {
      m += [104, 78, 52].map((r) => cheio(bolinha(x, y, r), claro, 0.3)).join('');
    } else if (tipo === 'pontos') {
      let d = '';
      for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) d += bolinha(i * 22 + (j % 2) * 11, j * 13, 4.6 - j * 0.75);
      m += cheio(d, claro, 0.55);
    } else {
      m += [0, 34, 68].map((q) => cheio('M-10 ' + (24 + q) + 'C20 ' + (6 + q) + ' 40 ' + (44 + q) + ' 80 ' + (26 + q) + 'S140 ' + (8 + q) + ' 170 ' + (30 + q) + 'V' + (44 + q) + 'C140 ' + (22 + q) + ' 120 ' + (22 + q) + ' 80 ' + (40 + q) + 'S20 ' + (20 + q) + ' -10 ' + (38 + q) + 'Z', claro, 0.45)).join('');
    }
    return m;
  }

  // chão calmo atrás do nome do tema
  const chao = (c, y, alto, baixo) => cheio('M0 ' + y + 'Q80 ' + (y - 12) + ' 160 ' + y + 'V160H0Z', c.lin([alto, baixo], 0, 1)) + traco('M-4 ' + (y + 1.5) + 'Q80 ' + (y - 10.5) + ' 164 ' + (y + 1.5), '#fff', 2.5, 0.55);

  /* ---------- esferas de verdade: pontos 3D projetados ---------- */

  function giro3(a, b, z) {
    const s = Math.sin, k = Math.cos;
    return (p) => {
      let x = p[0], y = p[1], w = p[2], t;
      t = x * k(b) + w * s(b); w = -x * s(b) + w * k(b); x = t;
      t = y * k(a) - w * s(a); w = y * s(a) + w * k(a); y = t;
      return [x * k(z) - y * s(z), x * s(z) + y * k(z), w];
    };
  }
  const uni = (p) => { const m = Math.hypot(p[0], p[1], p[2]); return [p[0] / m, p[1] / m, p[2] / m]; };
  // ponto de trás vai para a beirada
  const chapa = (r) => (p) => { const m = p[2] < 0 ? 1.03 / Math.hypot(p[0], p[1]) : 1; return [p[0] * m * r, p[1] * m * r]; };

  function esfera(c, r, cores, pele, sombra) {
    const k = c.id(), d = bolinha(0, 0, r);
    return '<clipPath id="' + k + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + k + ')">' + cheio(d, c.rad(cores)) + pele +
      cheio(d, c.rad([[sombra, 0.45, 0], [sombra, 0.78, 0.38], [sombra, 0.97, 0.75], ['#fff', 1, 0.5]], 0.36, 0.32, 0.76)) +
      traco('M' + n(-r * 0.9) + ' ' + n(r * 0.1) + 'A' + n(r * 0.91) + ' ' + n(r * 0.91) + ' 0 0 1 ' + n(r * 0.1) + ' ' + n(-r * 0.9), '#fff', 2.2, 0.75) + '</g>' +
      traco(d, T, 3.8) + gota(-r * 0.42, -r * 0.55, -34, r / 38);
  }

  function bola(c, r) {
    const f = 1.618, V = [];
    [-1, 1].forEach((a) => [-f, f].forEach((b) => V.push([0, a, b], [a, b, 0], [b, 0, a])));
    const G = giro3(0.42, 0.3, 0.2), P = chapa(r), S = V.map((v) => G(uni(v)));
    let pretos = '', costura = '';
    S.forEach((v, i) => {
      const viz = [];
      S.forEach((u, j) => {
        if (i === j || Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) > 1.2) return;
        const mix = (t) => uni([0, 1, 2].map((q) => v[q] * (1 - t) + u[q] * t));
        const a = mix(0.36), b = mix(0.64);
        viz.push(a);
        if (i < j && a[2] + b[2] > 0) costura += 'M' + P(a).map(n).join(' ') + 'L' + P(b).map(n).join(' ');
      });
      if (v[2] < -0.25) return;
      const pr = viz.map(P), m = [0, 1].map((q) => pr.reduce((s, p) => s + p[q], 0) / 5);
      pr.sort((a, b) => Math.atan2(a[1] - m[1], a[0] - m[0]) - Math.atan2(b[1] - m[1], b[0] - m[0]));
      pretos += pol(pr);
    });
    return esfera(c, r, ['#ffffff', '#f1efff', '#c9c3ea'], traco(costura, T, 2.2) + '<path d="' + pretos + '" fill="' + c.lin(['#4d3a80', T]) + '" stroke="' + T + '" stroke-width="2.4"/>', '#3a2470');
  }

  function volei(c, r) {
    const G = giro3(0.62, 0.7, 0.25), P = chapa(r), grupos = {};
    const eixos = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], tons = ['#ffd23b', '#3d7bff', '#ffffff'];
    let linhas = '';
    for (let e = 0; e < 3; e++) [1, -1].forEach((s) => {
      const N = eixos[e], U = eixos[(e + 1) % 3], W = eixos[(e + 2) % 3];
      if (G(N)[2] * s < 0.05) return;
      for (let k = 0; k < 3; k++) {
        const pt = (u, w) => P(G(uni([0, 1, 2].map((q) => N[q] * s + U[q] * Math.tan(u * 0.785) + W[q] * Math.tan(w * 0.785)))));
        const a = -1 + 2 * k / 3, b = a + 2 / 3, ps = [];
        for (let i = 0; i <= 5; i++) ps.push(pt(a, -1 + i * 0.4));
        for (let i = 0; i <= 5; i++) ps.push(pt(b, 1 - i * 0.4));
        const cor = tons[(k + e) % 3];
        grupos[cor] = (grupos[cor] || '') + pol(ps);
        linhas += pol(ps);
      }
    });
    return esfera(c, r, ['#fff', '#fff'], Object.keys(grupos).map((k) => cheio(grupos[k], k)).join('') + traco(linhas, T, 2.2), '#3a1a66');
  }

  const TERRAS = [
    [-80, -4, -78, 8, -72, 12, -62, 10, -50, 1, -35, -6, -39, -15, -42, -23, -50, -29, -57, -37, -65, -42, -68, -54, -74, -50, -72, -35, -70, -19, -76, -13],
    [-17, 15, -9, 31, 10, 37, 32, 31, 43, 11, 51, 11, 40, -5, 35, -22, 20, -35, 12, -17, 9, 4, -8, 5],
    [-80, 8, -92, 15, -106, 22, -117, 33, -125, 48, -100, 62, -80, 56, -60, 50, -70, 42, -81, 31, -82, 26, -97, 27, -90, 21, -83, 12],
    [-50, 60, -22, 70, -30, 82, -60, 78], [-9, 38, 0, 50, 10, 60, 30, 60, 30, 42, 15, 42]
  ];
  function globo(c, r) {
    const G = giro3(0.02, 0.78, -0.22), P = chapa(r);
    let d = '';
    TERRAS.forEach((t) => {
      const ps = [];
      for (let i = 0; i < t.length; i += 2) {
        const o = t[i] * Math.PI / 180, a = t[i + 1] * Math.PI / 180;
        ps.push(G([Math.cos(a) * Math.sin(o), -Math.sin(a), Math.cos(a) * Math.cos(o)]));
      }
      if (ps.some((p) => p[2] > 0.1)) d += pol(ps.map(P));
    });
    return esfera(c, r, ['#8ff0ff', '#2f9dff', '#1c55d8'],
      '<path d="' + d + '" fill="#0f7a4a" stroke="#0d4f52" stroke-width="5.5"/><path d="' + d + '" fill="' + c.lin(['#d3f25a', '#3fc95a']) + '" stroke="#62d558" stroke-width="1.6"/>' +
      cheio('M' + n(-r * 0.95) + ' ' + n(r * 0.36) + 'q6-9 14-4q8-7 14 1q9-1 8 6h-36ZM' + n(r * 0.2) + ' ' + n(-r * 0.52) + 'q5-8 12-3q7-5 11 2q8 0 7 5h-30Z', '#fff', 0.92), '#140f5e');
  }

  function espelhado(c, r) {
    const G = giro3(-0.35, 0.2, 0.18), P = chapa(r), tons = ['#4a2f96', '#7657cf', '#a893f5', '#d9d0ff', '#ffffff', '#ff8fe0', '#6fe6ff', '#ffe06a'];
    const gr = tons.map(() => '');
    for (let i = 0; i < 9; i++) {
      const a0 = -1.5 + i / 3, a1 = a0 + 0.29, q = Math.max(6, Math.round(20 * Math.cos(a0 + 0.15)));
      for (let j = 0; j < q; j++) {
        const o0 = j * 6.283 / q, o1 = o0 + 5.5 / q;
        const ps = [[a0, o0], [a0, o1], [a1, o1], [a1, o0]].map((p) => G([Math.cos(p[0]) * Math.sin(p[1]), Math.sin(p[0]), Math.cos(p[0]) * Math.cos(p[1])]));
        if (ps.reduce((s, p) => s + p[2], 0) < 0.45) continue;
        const m = ps[0], luz = -0.5 * m[0] - 0.6 * m[1] + 0.6 * m[2], h = (i * 7 + j * 5 + i * j) % 11;
        gr[h === 3 ? 5 : h === 7 ? 6 : h === 9 && i % 2 ? 7 : Math.max(0, Math.min(4, Math.round(luz * 3.6 + (h % 3) * 0.6)))] += pol(ps.map(P));
      }
    }
    return esfera(c, r, ['#5b3aa8', '#24124e'], gr.map((d, i) => i > 4 ? anima('pisca', cheio(d, tons[i]), i - 4) : cheio(d, tons[i])).join(''), '#1d0a4a');
  }

  /* ---------- objetos: em pé têm a origem no meio da base; os redondos, no centro ---------- */

  const O = {
    trave() { // gol de frente, com rede
      let r = '';
      for (let i = 1; i < 8; i++) r += 'M' + (-52 + i * 13) + ' -62Q' + (-42 + i * 12) + ' -30 ' + (-44 + i * 13) + ' -4';
      for (let i = 1; i < 6; i++) r += 'M-50 ' + (-64 + i * 11) + 'Q0 ' + (-56 + i * 11) + ' 58 ' + (-64 + i * 11);
      return cheio('M-52-64H52L60-4H-50Z', '#cfeee0', 0.7) + em(0, -64, 0, 1, anima('rede', em(0, 64, 0, 1, traco(r, T, 3.4, 0.55) + traco(r, '#fff', 1.7)))) +
        tubo('M-54 0V-66H54V0', '#fff', 6, '#fff') + traco('M-52.5 0V-64M56 0V-64', '#a79fd0', 1.8);
    },
    bandeira(c) {
      return tubo('M0 0V-66', '#fff', 3.4) + em(2, -66, 0, 1, anima('aceno', solido(c, 'M0 0C12-6 18 6 34 2C30 9 31 15 34 22C20 26 12 16 0 22Z', c.lin(['#ff8a5c', '#f0344e']), { s: '#8a0f3c', e: 4 })));
    },
    balde(c) {
      const k = c.id();
      const p = '<g id="' + k + '"><g stroke="' + T + '" stroke-width="5.6"><circle cx="-5" cy="-3" r="6"/><circle cx="5" cy="-4" r="5.6"/><circle cx="1" cy="5" r="6"/></g><g fill="#fff3c9"><circle cx="-5" cy="-3" r="6"/><circle cx="5" cy="-4" r="5.6"/></g><circle cx="1" cy="5" r="6" fill="#ffdb7a"/><path d="M-3-1Q1 3 5-1" stroke="#e58a1f" stroke-width="2.6"/><circle cx="-7" cy="-5" r="2.2" fill="#fff"/></g>';
      const u = c.pipoca = (x, y, a, s) => '<use href="#' + k + '" transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')"/>';
      return '<defs>' + p + '</defs>' + peca(elip(0, -64, 33, 9), '#8e1236') +
        u(-14, -84, 20, 1.15) + u(9, -88, 200, 1.2) + u(-24, -71, 90, 1.15) + u(23, -73, 300, 1.2) + u(-1, -74, 10, 1.3) + u(-12, -63, 140, 1.1) + u(12, -63, 50, 1.15) +
        solido(c, 'M-33-64Q0-50 33-64L24-3Q0 7-24-3Z', c.lin(['#fff', '#f4e4ee'], 1, 0), {
          s: '#7a0b46', so: 0.34, e: 8,
          m: cheio('M-33-66L-20-60L-15 4L-24 0ZM-7-58L7-58L5 6L-5 6ZM20-60L33-66L24 0L15 4Z', c.lin(['#ff5c5c', '#e01e48'], 0, 1))
        }) + gota(-20, -48, -70, 0.8);
    },
    rolo(c) {
      let f = '';
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 0.6; f += bolinha(Math.cos(a) * 21, Math.sin(a) * 21, 8.2); }
      return solido(c, bolinha(0, 0, 37), c.lin(['#f4f1ff', '#b6a9e6', '#7a68bd']), { x: [7, 5, '#4b3a8c'], s: '#3a2470', e: 7 }) +
        cheio(bolinha(0, 0, 31.5), '#fff', 0.25) + anima('gira', peca(f, c.lin([T, '#4b3a8c']), 3) + peca(bolinha(0, 0, 5.5), '#ffc02e', 3)) + gota(-20, -27, -38, 0.75);
    },
    oculos3d(c) {
      return tubo('M-30-20L-14-34M34-20L46-33', '#fff', 3) + solido(c, 'M-36-26H36Q40-26 39-21L36-4Q35 0 30 0H12Q7 0 5-6L3-10H-3L-5-6Q-7 0-12 0H-30Q-35 0-36-4L-39-21Q-40-26-36-26Z', '#fff', { e: 4, s: '#5b46a0' }) +
        peca('M-31-20H-8L-11-6H-29Z', c.lin(['#ff8f8f', '#e5173f']), 2.6) + peca('M8-20H31L29-6H11Z', c.lin(['#8ff4ff', '#1377e6']), 2.6) + traco('M-26-10L-20-17M15-10L21-17', '#fff', 2.8);
    },
    coxinha(c) {
      return solido(c, 'M0-88C6-88 7-79 10-71C13-64 21-58 27-52C35-45 41-36 41-24C41-7 24 0 0 0C-24 0-41-7-41-24C-41-46-18-54-10-71C-7-79-6-88 0-88Z', c.rad(['#ffe48a', '#ffb13a', '#e8761a', '#b9480f'], 0.36, 0.42, 0.7), {
        s: '#7a1f06', so: 0.34, e: 8,
        m: traco('M-26-34l3 2M-30-20l3-1M-18-12l2 3M-6-20l3-2M8-10l3 2M22-16l2-3M-2-6l3 0M-9-54l2 3M0-68l2 3M14-26l2 3M30-26l2 2M-14-28l3 0M4-36l2-2M24-38l3 2M-34-28l1 1M4-52l3 1M17-49l2 2', '#a63f0a', 2.6) +
          traco('M-22-42l2 1M-20-22l2 1M-8-36l2 1M-30-13l2 1M6-22l2 1M-3-60l1 2M-6-12l2 0M12-42l2 1M20-30l1 1M-2-78l1 2', '#fff0b0', 2.4)
      }) + gota(-19, -44, -58, 1);
    },
    mordida(c) { // coxinha com o recheio à mostra
      return solido(c, 'M0-70C5-70 6-62 8-57C11-51 28-42 32-28Q36 0 0 0Q-36 0-33-22C-31-38-14-43-8-57C-6-63-5-70 0-70Z', c.rad(['#ffe48a', '#ffb13a', '#e8761a', '#b9480f'], 0.36, 0.42, 0.7), {
        s: '#7a1f06', e: 6,
        m: peca('M12-58C2-50 0-44 4-38C-2-32 0-24 6-22C6-14 16-10 22-14C28-10 36-14 40-20V-60Z', '#fff0c4', 3) + peca('M14-46C8-42 10-36 12-33C8-28 14-20 20-21C26-17 34-20 36-26V-46Z', '#f0a24a', 2.4) + traco('M17-40l6 4M16-30l6-2M24-26l5-4M26-38l3 5', '#fff0c4', 2.6) + traco('M-22-26l3 2M-26-12l3-1M-14-8l2 2M-10-22l3-1M-3-12l3 1M-4-48l2 3M4-6l3-1M14-8l3 1M22-7l2-2M-2-32l1 2', '#a63f0a', 2.5) + traco('M-18-17l2 1M-6-28l2 0M-8-12l1 1M0-20l2 1M10-4l2 0M-1-60l1 2', '#fff0b0', 2.3)
      }) + gota(-15, -36, -58, 0.8);
    },
    americano(c) { // copo de boteco com caldo de cana
      return tubo('M4-30L14-84L27-88', '#ff5c93', 4.5, '#fff') + solido(c, 'M-23-66L-17-4Q-16 0-11 0H11Q16 0 17-4L23-66Z', '#eafff4', {
        s: '#1b6a4a', so: 0.32, e: 6,
        m: cheio('M-22-54H22L17 2H-17Z', c.lin(['#e6f56a', '#8fd02f', '#4fa61f'], 0.4, 1)) + cheio('M-22-56Q-12-60 0-57T22-56L21-47Q10-44 0-47T-21-47Z', '#fbffd8') +
          traco('M-12-40L-9-4M-4-40L-3-4M5-40L4-4M13-40L10-4', '#2f7d1c', 2, 0.55) + traco('M-15-40L-12-6M-1-40V-6', '#fff', 2.4, 0.7)
      }) + traco('M-21-62H21', '#fff', 3) + peca('M-23-66Q0-60 23-66Q0-73-23-66Z', '#dff7ea', 3);
    },
    brigadeiro(c) {
      return solido(c, bolinha(0, -19, 17), c.rad(['#b0653a', '#6d2f1c', '#3a130f']), { e: 5, m: traco('M-9-24l3 2M-2-31l3-1M7-26l1 3M-6-14l3-2M3-17l3 2M11-15l1-3M0-24l2 2', '#ff8fb5', 2.5) + traco('M-12-18l1 3M4-33l2 2M-1-20l-2 2M8-20l3 0', '#ffe06a', 2.5) }) +
        solido(c, 'M-20-14L-15-10L-10-15L-5-10L0-15L5-10L10-15L15-10L20-14L14 0H-14Z', c.lin(['#ffe06a', '#ff9a2e'], 0, 1), { e: 3 });
    },
    controle(c) {
      return peca('M-42-26Q-40-36-22-34L-18-26ZM42-26Q40-36 22-34L18-26Z', '#4b279e') +
        solido(c, 'M-36-28C-20-33 20-33 36-28C51-24 59 6 59 24C59 42 42 44 33 29C28 20 23 18 15 18H-15C-23 18-28 20-33 29C-42 44-59 42-59 24C-59 6-51-24-36-28Z', c.lin(['#fff', '#e9e2ff', '#b7a4ef'], 0.5, 1), { x: [0, 7, '#6a4ac0'], s: '#5a35b8', so: 0.34, e: 7 }) +
        peca('M-35-18h8v7h7v8h-7v7h-8v-7h-7v-8h7Z', c.lin(['#5a4590', T]), 3) + traco('M-33-15.5h4M-39.5-8.5h3', '#fff', 1.8, 0.7) +
        [['#ff4d6d', 31, -18], ['#ffd02e', 40, -9], ['#2fd07a', 31, 0], ['#33b4ff', 22, -9]].map((b) => peca(bolinha(b[1], b[2], 5), b[0], 2.6) + '<circle cx="' + (b[1] - 1.5) + '" cy="' + (b[2] - 1.6) + '" r="1.4" fill="#fff"/>').join('') +
        [-13, 13].map((x) => peca(bolinha(x, 10, 9), '#3a2770', 3) + cheio(bolinha(x - 0.8, 7.5, 6.6), c.rad(['#a48be8', '#4a3490']))).join('') +
        peca(caixa(-7, -20, 14, 6, 3), '#33265a', 2.4) + anima('pisca', cheio(bolinha(0, -17, 2), '#7dffb0')) + gota(-46, 2, -72, 0.8);
    },
    fliper(c) {
      return peca('M26-116L42-108V-56L48-44V-34L42-32V-8L26 0Z', c.lin(['#7a35d8', '#3a1590'], 0, 1)) + traco('M36-100V-58M37-26V-10', '#c79bff', 2.4, 0.8) +
        solido(c, 'M-32-116H26V0H-32Z', c.lin(['#ff72b6', '#e02a80'], 0.3, 1), { s: '#7a0b56', e: 6 }) +
        peca('M-32-116H26V-98H-32Z', c.lin(['#fff27a', '#ffb52e'], 0, 1), 3.4) + anima('pisca', cheio([-24, -13.5, -3, 7.5, 18].map((x) => bolinha(x, -107, 3)).join(''), '#ff4d6d'), 2) +
        peca('M-26-93H20V-57H-26Z', c.rad(['#3bd0ff', '#2a49c8', '#1c1160'], 0.45, 0.4)) +
        em(-3, -77, 0, 1, anima('pulsa', cheio('M-10-10h8v4h4v-4h8v4h4v8h-4v4h-4v4h-4v4h-4v-4h-4v-4h-4v-4h-4v-8h4Z', '#ff5c93') + cheio('M-10-6h4v4h-4Z', '#fff'))) + traco('M-21-66L-10-88', '#fff', 3.4, 0.35) +
        peca('M-32-53H26L32-41H-38ZM-38-41H32V-33H-38Z', '#6a35d0', 3.2) + tubo('M-22-46V-55', '#fff', 2) + peca(bolinha(-22, -59, 5), c.rad(['#ff9a9a', '#e5173f']), 2.8) + peca(elip(0, -47, 4, 2.6) + elip(11, -47, 4, 2.6) + elip(21, -47, 4, 2.6), '#ffd02e', 2.2) +
        peca(caixa(-16, -25, 26, 16, 3), '#33265a', 2.8) + traco('M-9-21v7M3-21v7', '#ffd02e', 2.6);
    },
    cartucho(c) {
      return solido(c, 'M-24-46Q-24-50-20-50H20Q24-50 24-46V-8H18V0H-18V-8H-24Z', c.lin(['#5ce0c8', '#0f9c98']), { x: [6, -3, '#0a5f6c'], s: '#063f56', e: 5 }) + peca(caixa(-16, -42, 32, 22, 3), c.lin(['#fff27a', '#ff9a2e']), 2.8) + cheio('M-1-39L-9-30H-3L-5-23L6-32H0L3-39Z', '#e5173f') + traco('M-11-7v4M-4-7v4M4-7v4M11-7v4', T, 2.4);
    },
    onca(c) {
      const or = (s) => '<g transform="scale(' + s + ' 1)">' + solido(c, bolinha(33, -33, 15), c.lin(['#ffc44d', '#ee8a1c']), { e: 4, s: '#8a2a06' }) + cheio(bolinha(33, -32, 8), '#5a1f2a') + '</g>';
      const olho = (s) => '<g transform="scale(' + s + ' 1)">' + peca('M7-3Q16-17 31-13Q31 5 18 5Q9 5 7-3Z', c.lin(['#f7ff8a', '#8fdc3a'], 0, 1), 3.2) + '</g>';
      const roseta = (x, y, q) => 'M' + (x - 4 * q) + ' ' + (y + 2) + 'q-2-5 3-7M' + (x + 1) + ' ' + (y - 5) + 'q5 0 5 5M' + (x + 3) + ' ' + (y + 4) + 'q-3 2-5 0';
      const pinta = roseta(-13, -29, 1) + roseta(12, -30, 1) + 'M-1-39v.1M0-29v3M-28-24v.1M28-23v.1M-23-17v.1M24-17v.1M-41-5l2 3M41-5l-2 3M-42 8l3 1M42 8l-3 1M-36 18l3-1M36 18l-3-1M-34 27l3-2M34 27l-3-2';
      return or(1) + or(-1) + solido(c, 'M0-44C30-44 48-24 48 2C48 28 26 44 0 44C-26 44-48 28-48 2C-48-24-30-44 0-44Z', c.rad(['#ffdf6e', '#ffb22e', '#ee831a'], 0.4, 0.25, 0.85), {
        s: '#9a2c06', so: 0.36, e: 7, m: cheio(elip(-19, 6, 15, 13) + elip(19, 6, 15, 13), '#fff3cf', 0.7) + traco(pinta, '#4a1622', 4.2)
      }) + olho(1) + olho(-1) + anima('olha', cheio(elip(-17, -5, 4.6, 6.2) + elip(20, -5, 4.6, 6.2), T) + '<circle cx="-19" cy="-8" r="2.1" fill="#fff"/><circle cx="18" cy="-8" r="2.1" fill="#fff"/>') +
        traco('M-33-14L-7-8M33-14L7-8', T, 4.4) +
        '<g stroke="' + T + '" stroke-width="3.4" fill="#fff6e0"><path d="' + elip(0, 31, 9, 8) + '"/><path d="' + elip(-11, 22, 13, 11) + '"/><path d="' + elip(11, 22, 13, 11) + '"/></g>' + cheio('M-10 13H10V30H-10Z', '#fff6e0') + traco('M0 16V25M0 25q-4 6-10 4M0 25q4 6 10 4', T, 3) +
        peca('M-9 9Q0 5 9 9Q9 16 0 19Q-9 16-9 9Z', c.lin(['#ff9db5', '#d23a62'], 0, 1), 3) + '<ellipse cx="-3" cy="10.5" rx="3" ry="1.5" fill="#fff"/>' + cheio(bolinha(-16, 22, 1.5) + bolinha(-12, 26, 1.5) + bolinha(16, 22, 1.5) + bolinha(12, 26, 1.5), T) + gota(-25, -29, -34, 0.8);
    },
    folha(c, a, b) {
      return c.reusa(a, () => solido(c, 'M0 2C-24-10-28-46 0-72C28-46 24-10 0 2Z', c.lin([a, b], 1, 0.6), { s: '#0b4a3c', e: 6, m: cheio('M0 2C24-10 28-46 0-72Z', '#0b4a3c', 0.22) }) + traco('M0 2V-58M0-14L-12-26M0-14L12-26M0-30L-12-42M0-30L12-42M0-45L-7-52M0-45L7-52', T, 2.2, 0.55));
    },
    capivara(c) {
      return solido(c, 'M46-6C56-24 50-48 22-50C8-51-4-48-11-53C-20-64-42-65-52-57C-59-51-58-38-51-34C-44-30-36-30-31-25C-33-14-31-6-29 0H-15L-13-8H21L23 0H39Q40-4 46-6Z', c.rad(['#e8a868', '#b8713a', '#84451f'], 0.35, 0.2, 0.8), { s: '#4a1a10', e: 7, m: traco('M4-40l5 1M14-36l5 1M26-40l5 2M34-30l4 3M20-26l5 1M8-28l5 1', '#7a3d1c', 2.4) }) +
        peca(elip(-17, -58, 5, 6), '#8a4a24', 3) + traco('M-37-50q4-4 8 0', T, 3.2) + cheio(elip(-52, -51, 2.4, 3.2), T) + traco('M-54-41q6 3 11 0', T, 2.6) + peca(bolinha(-31, -69, 8), c.rad(['#ffd25c', '#ff8a1c']), 3) + peca('M-30-77q5-6 10-2q-4 5-10 2Z', '#4fc95a', 2.4) + gota(6, -45, -8, 0.7);
    },
    raio(c) { // o raio de capa e máscara
      return em(4, -8, 0, 1, anima('capa', solido(c, 'M-24-8C-6-16 16-16 26-10C48-6 62-16 78-6C72 6 76 16 84 26C70 24 66 34 68 46C54 38 46 42 42 54C30 40-6 28-24-8Z', c.lin(['#ff7a6a', '#f0234e', '#a80a4a']), { s: '#5c0540', so: 0.4, e: 8, m: traco('M8-6C24 14 34 26 44 46M26-6C42 6 56 14 66 38', '#8a0644', 4, 0.6) }))) +
        solido(c, 'M-8-64H34L22-22H46L-18 64L-5 12H-38Z', c.lin(['#fff79a', '#ffe22e', '#ffc81c'], 0.6, 1), { x: [8, 4, '#e8761a'], s: '#f08a10', so: 0.5, e: 5.5, w: 4 }) +
        solido(c, 'M-19-14Q6-8 28-20L24-10Q4 0-22-5Z', '#f0234e', { e: 3 }) + solido(c, 'M-15-44C-4-49 2-42 9-42C16-42 22-50 32-48C33-35 26-26 17-27C11-28 8-31 5-31C0-30-4-25-10-26C-19-28-20-38-15-44Z', c.lin(['#5b46c8', '#2a1c78']), { e: 3, l: 0.5 }) +
        cheio('M-11-39Q-3-41 1-34Q-4-29-9-31Q-13-34-11-39ZM14-35Q19-43 27-43Q27-33 20-31Q15-31 14-35Z', '#fff') + cheio(bolinha(-4, -35, 2.4) + bolinha(21, -37, 2.4), T) + traco('M-1-21q7 5 13-1', T, 3) + traco('M-4-58L-10-47', '#fff', 3.4);
    },
    tv(c) {
      return traco('M-8-66L-24-90M4-66L18-94', T, 5) + peca(bolinha(-24, -90, 3.4) + bolinha(18, -94, 3.4), '#ffd02e', 2.8) + peca('M-30-6L-36 0H-24L-20-6ZM30-6L36 0H24L20-6Z', '#4b2a20', 3) +
        solido(c, caixa(-44, -68, 88, 63, 12), c.lin(['#ffb46a', '#f0692e']), { x: [7, -4, '#a8361c'], s: '#8a1f1c', e: 7 }) + peca(caixa(-37, -60, 57, 46, 12), T) + cheio(caixa(-34, -57, 51, 40, 9), c.lin(['#8fe8ff', '#4a9dff'], 0, 1)) + cheio('M-34-26Q-20-36-8-28T17-30V-26Q17-17 8-17H-25Q-34-17-34-26Z', '#5fd45a') + cheio(bolinha(4, -45, 7), '#ffe03a') + cheio('M-29-42q2-7 8-5q6-4 9 2q6 0 5 5h-21Z', '#fff') + traco('M-29-32Q-31-46-24-52', '#fff', 3, 0.7) +
        peca(bolinha(31, -52, 5.5) + bolinha(31, -37, 5.5), '#fff0c4', 2.8) + traco('M31-52L33-55M31-37L28-39M27-25h8M27-19h8', T, 2.4);
    },
    trofeu(c) {
      const ouro = ['#fff6a8', '#ffcf2e', '#e88a12'];
      return tubo('M-24-86C-48-90-46-54-18-54M24-86C48-90 46-54 18-54', '#ffc02e', 6, '#fff6a8') + solido(c, 'M-9-46H9L7-32Q8-26 16-24H-16Q-8-26-7-32Z', c.lin(ouro, 1, 0), { e: 4, s: '#9a3a06' }) +
        solido(c, 'M-30-94Q0-84 30-94C31-62 20-42 0-42C-20-42-31-62-30-94Z', c.lin(['#ffe25a', '#fff3a0', '#ffc02e', '#e07a10'], 1, 0.35), { e: 8, s: '#9a3a06', so: 0.4 }) + peca(elip(0, -94, 30, 7.5), c.lin(['#b85a0c', '#ffd23b'], 0, 1)) +
        peca(estrelaD(0, -66, 11), '#fff6d0', 2.6) + solido(c, 'M-22-24H22L26 0H-26Z', c.lin(['#7a4fd0', '#3a1c86'], 0.4, 1), { e: 5 }) + peca(caixa(-12, -17, 24, 9, 2), '#ffd23b', 2.4) + traco('M-23-78Q-22-64-15-55', '#fff', 4);
    },
    raquete(c) {
      let r = '';
      for (let i = -3; i < 4; i++) { const h = Math.sqrt(1 - i * i / 14) * 32, w = Math.sqrt(1 - i * i / 14) * 24; r += 'M' + i * 6.5 + ' ' + n(-h) + 'V' + n(h) + 'M' + n(-w) + ' ' + i * 8.5 + 'H' + n(w); }
      return cheio(elip(0, 0, 25, 32), '#fff', 0.45) + traco(r, T, 1.5, 0.75) + tubo('M-15 27L0 50L15 27', '#2f6bff', 4) + tubo(elip(0, 0, 26, 33), '#3d7bff', 5.5, '#b9e0ff') + solido(c, caixa(-6, 48, 12, 40, 4), c.lin(['#ff8a7a', '#d8203e'], 1, 0), { e: 3 }) + traco('M-5 62L5 56M-5 71L5 65M-5 80L5 74', T, 2.2, 0.7);
    },
    podio(c) {
      const b = (x, h, a, z) => solido(c, 'M' + x + ' ' + -h + 'h38V0h-38Z', c.lin([a, z], 0, 1), { e: 5 }) + peca('M' + x + ' ' + -h + 'l6-7h26l6 7Z', '#fff', 3.2);
      return b(-57, 24, '#7fc4ff', '#2f6bff') + b(19, 17, '#ff9aa8', '#e8305a') + b(-19, 38, '#ffe06a', '#ff9a1c');
    },
    violao(c) {
      return peca('M-9-122L9-122L7-100H-7Z', '#6d2a1c') + peca(bolinha(-11, -116, 3) + bolinha(-10, -107, 3) + bolinha(11, -116, 3) + bolinha(10, -107, 3), '#fff0c4', 2.4) +
        solido(c, 'M0-38C18-38 26-29 24-16C23-8 28-4 33 4C43 22 31 43 0 43C-31 43-43 22-33 4C-28-4-23-8-24-16C-26-29-18-38 0-38Z', c.rad(['#ffdf8a', '#ffa83a', '#e2641c'], 0.35, 0.3, 0.8), { x: [7, 4, '#8a2f1c'], s: '#8a1f0c', so: 0.36, e: 7, w: 4 }) +
        '<circle cy="-6" r="13" stroke="#c8481c" stroke-width="2.4"/>' + peca(bolinha(0, -6, 10), '#3a120f', 3) + solido(c, 'M-5.5-102H5.5V-14H-5.5Z', '#5a2418', { e: 2.5, w: 3.2 }) + traco('M-5-90H5M-5-78H5M-5-67H5M-5-56H5M-5-46H5M-5-37H5', '#ffd98a', 1.8) +
        peca(caixa(-13, 21, 26, 7, 3), '#5a2418', 3) + traco('M-3-104V23M0-104V23M3-104V23', '#fff6e0', 1.1) + gota(-20, 13, -62, 0.95);
    },
    pandeiro(c) {
      const chapinhas = [[-31, 13], [-13, 25], [11, 26], [30, 14]].map((p) => peca(elip(p[0], p[1] + 2, 7.5, 4.2), '#e08a14', 2.6) + peca(elip(p[0], p[1] - 1.5, 7.5, 4.2), c.lin(['#fff6a8', '#ffc02e']), 2.6)).join('');
      return solido(c, 'M-39-4V8A39 31 0 0 0 39 8V-4Z', c.lin(['#ff7a5c', '#d8203e', '#8a0f3c'], 1, 0), { e: 5 }) + chapinhas + peca(elip(0, -5, 39, 30), '#ffd23b') + solido(c, elip(0, -6, 33, 24.5), c.rad(['#fffdf4', '#ffeecb', '#eebf8a']), { e: 5, s: '#a8501c', w: 3 }) + gota(-15, -18, -24, 0.85);
    },
    surdo(c) {
      return solido(c, 'M-34-52V-8Q0 10 34-8V-52Z', c.lin(['#5cc8ff', '#2f7bff', '#1c3cae'], 1, 0), { e: 7, m: traco('M-34-40L-22-4L-10-36L2 2L14-36L26-4L34-40', '#fff', 2.6) }) + peca('M-36-12Q0 7 36-12V-4Q0 15-36-4Z', c.lin(['#fff27a', '#ff9a1c'], 1, 0)) + peca('M-36-53V-44Q0-26 36-44V-53Z', c.lin(['#fff27a', '#ff9a1c'], 1, 0)) + peca(elip(0, -53, 36, 12), c.rad(['#fff', '#ffe9cf', '#e8b98a']));
    },
    nota(c, cor, dupla) {
      return dupla ? peca('M-9 8V-19L15-25V3A7.5 6 0 1 1 9-3V-14L-3-11V9A7.5 6 0 1 1-9 3Z', cor, 3.4) + traco('M-6-15L11-19', '#fff', 2.4, 0.8)
        : peca('M-1 9V-22C3-15 14-14 12-1C10-6 7-7 5-7V11A7.5 6.5 0 1 1-1 5Z', cor, 3.4) + traco('M-8 9q1-2 3-2', '#fff', 2.4);
    },
    aviao(c) {
      return peca('M2-9L-12-31L0-31L20-10Z', '#c9d4ff') + solido(c, 'M-42 6C-36-10 14-17 36-9C50-4 47 6 34 9C10 16-22 18-42 6Z', c.lin(['#fff', '#eef0ff', '#aab2ea'], 0.2, 1), { s: '#3a3a9a', e: 5, m: cheio('M-44 6Q0 14 48 3V20H-44Z', '#ff5c5c') }) +
        solido(c, 'M-40 2L-52-22H-37L-21-7Z', c.lin(['#ff8a7a', '#e0203e']), { e: 3 }) + solido(c, 'M-2 3L-26 35H-10L24 4Z', c.lin(['#fff', '#b9c2f2'], 1, 0.3), { e: 4, s: '#3a3a9a' }) + peca('M31-10Q41-8 43-2L32-3Z', '#4fd0ff', 2.6) + cheio(bolinha(-14, -4, 2.3) + bolinha(-5, -5.5, 2.3) + bolinha(4, -6.3, 2.3) + bolinha(13, -6.8, 2.3) + bolinha(22, -6.5, 2.3), T);
    },
    mala(c) {
      return tubo('M-10-58V-76H10V-58', '#c9c3ea', 3.6) + peca(bolinha(-16, -2, 4) + bolinha(16, -2, 4), '#33265a', 3) + solido(c, caixa(-25, -61, 50, 57, 9), c.lin(['#ff9a5c', '#f0483e']), { x: [7, -3, '#9a1a3c'], s: '#8a0f3c', e: 6 }) + traco('M-13-52V-13M0-52V-13M13-52V-13', '#9a1a3c', 3, 0.65) + em(5, -26, -14, 1, peca(caixa(-9, -7, 18, 14, 3), '#ffe06a', 2.6) + cheio(bolinha(0, 0, 3.4), '#2fae6a'));
    },
    morros(c) { // morros de baía com bondinho
      return solido(c, 'M-14 4C-10-40 2-88 22-92C46-96 52-42 62 4Z', c.lin(['#b7a8d8', '#7a6bb8', '#4a3a86'], 0.6, 1), { s: '#2a1c60', e: 8, m: cheio('M-14 6C-6-26 6-20 14-30C24-22 32-32 42-24C52-28 56-10 64 6Z', '#3fae5a') + traco('M16-78C10-64 10-52 6-42M30-82C36-66 34-56 40-44', '#efe8ff', 3, 0.6) }) +
        solido(c, 'M-72 4C-66-26-50-42-36-42C-18-42-4-22 6 4Z', c.lin(['#a4e85c', '#2f9d50'], 0.5, 1), { s: '#0b4a3c', e: 7 }) + traco('M-36-43L20-91', T, 2.2) + em(-12, -61, 0, 1, anima('bonde', traco('M0-3V4', T, 2.4) + solido(c, caixa(-10, 3, 20, 13, 4), c.lin(['#ffe06a', '#ff9a1c']), { e: 3, w: 3 }) + cheio('M-6 6.5h5v5h-5ZM2 6.5h5v5h-5Z', '#1c55d8')));
    },
    maleta(c) {
      return tubo('M-14-60V-69Q-14-73-10-73H10Q14-73 14-69V-60', '#5a2418', 5, '#c8784a') + solido(c, caixa(-46, -60, 92, 60, 9), c.lin(['#d98a4a', '#a8522a', '#74301c']), { x: [8, -5, '#4a1a16'], s: '#4a120c', so: 0.4, e: 7, m: cheio('M-50-62H50V-34Q0-16-50-34Z', '#fff', 0.13) + traco('M-50-34Q0-16 50-34', T, 3) }) +
        solido(c, caixa(-8, -34, 16, 15, 3), c.lin(['#fff6a8', '#ffb01c']), { e: 3, w: 3 }) + cheio(bolinha(0, -27, 2.4), T) + traco('M-37-12q0 5 5 5M37-12q0 5-5 5', '#ffd98a', 2.4, 0.7) + gota(-33, -49, -10, 0.75);
    },
    capacete(c) {
      const a = '#a83a06';
      return solido(c, 'M-37-8C-41-68 39-70 37-8Z', c.rad(['#fffbb0', '#ffd91f', '#f59312'], 0.35, 0.25, 0.85), { s: a, so: 0.36, e: 8, m: traco('M-23-10C-24-32-20-44-13-50M25-10C27-32 23-44 17-50', '#d8780c', 3) }) + solido(c, 'M-7-10C-9-40-8-54-3-59Q3-61 8-58C13-50 13-34 10-10Z', c.lin(['#fff27a', '#ffb51c'], 1, 0.4), { s: a, e: 4 }) +
        solido(c, 'M-39-12C-20-18 24-18 40-12C52-9 58-3 52 0C30 4-20 4-42 0C-48-3-46-10-39-12Z', c.lin(['#ffec6a', '#ff9f1c'], 0.1, 1), { s: a, e: 3 }) + gota(-24, -40, -52, 0.9);
    },
    esteto(c) {
      return tubo('M-19-55L-14-66M19-55L14-66', '#d8d2f5', 3) + tubo('M-19-56C-26-28-16-16 0-14M19-56C26-28 16-16 0-14M0-14C0 14 28 16 32 0', '#3d6bff', 5, '#b9d8ff') + solido(c, bolinha(33, -8, 12), c.lin(['#fff', '#c3bbea', '#7a68bd']), { x: [2, 3, '#4b3a8c'], e: 4 }) + peca(bolinha(33, -8, 6), '#ff6f8f', 2.6);
    },
    toque(c) { // chapéu de cozinha
      return solido(c, 'M-20-16C-42-22-40-52-20-50C-16-68 16-68 20-50C40-52 42-22 20-16Z', c.rad(['#fff', '#f6f2ff', '#c3b8ea'], 0.35, 0.3, 0.85), { e: 7, s: '#4b3a9c', m: traco('M-10-18Q-8-30-13-38M4-18Q5-30 3-40M15-18Q17-28 20-34', '#b3a6dd', 3) }) + solido(c, 'M-22-18Q0-12 22-18V0Q0 7-22 0Z', c.lin(['#fff', '#cfc6f2'], 1, 0), { e: 4, s: '#4b3a9c' }) + gota(-20, -40, -40, 0.75);
    },
    cone(c) {
      return solido(c, 'M-6-56Q0-60 6-56L20-6H-20Z', c.lin(['#ffb05c', '#ff6a1c', '#c8380c'], 1, 0), { e: 6, s: '#7a1a06', m: cheio('M-14-38H14V-26H-16ZM-20-18H20V-10H-22Z', '#fff') }) + solido(c, caixa(-27, -8, 54, 9, 4), c.lin(['#ff9a4c', '#d8480c'], 0, 1), { e: 3 });
    },
    sofa(c) {
      const l = c.lin(['#7ff0dc', '#1fbfae', '#0d8088'], 0.5, 1), o = { s: '#04485c', so: 0.36, e: 7 };
      const almofada = c.reusa('almofada', () => solido(c, caixa(-41, -62, 41, 38, 10), l, o)), braco = c.reusa('braco', () => solido(c, caixa(-64, -44, 21, 42, 10), l, o));
      return peca('M-50-6L-53 3H-44L-42-6ZM50-6L53 3H44L42-6Z', '#6d2a1c', 3) + solido(c, 'M-54-52Q-54-72-34-72H34Q54-72 54-52V-14H-54Z', l, o) + almofada + em(41, 0, 0, 1, almofada) +
        em(-24, -34, -14, 1, solido(c, 'M-13-13Q0-9 13-13Q9 0 13 13Q0 9-13 13Q-9 0-13-13Z', c.lin(['#ffe06a', '#ff9a1c']), { e: 4, s: '#a83a06' })) +
        solido(c, caixa(-46, -28, 92, 15, 7), c.lin(['#9ff7e6', '#2fcabb'], 0, 1), { e: 4, s: '#04485c' }) + traco('M0-26V-15', T, 3) + solido(c, 'M-46-17H46V-4H-46Z', l, { e: 4, s: '#04485c' }) +
        braco + em(107, 0, 0, 1, braco) + gota(-55, -36, -40, 0.5) + gota(-28, -65.5, -6, 0.6);
    },
    abajur(c) {
      return anima('luz', cheio('M-20-82L-48 0H48L20-82Z', c.lin([['#fff6b0', 0, 0.85], ['#fff6b0', 1, 0]], 0, 1))) + tubo('M0-74V-6', '#b0703a', 3.6, '#ffd98a') + solido(c, 'M-19 0Q-18-9 0-9T19 0Z', c.lin(['#c8784a', '#74301c']), { e: 3 }) +
        peca(elip(0, -76, 27, 5), '#fff3a0', 3) + solido(c, 'M-15-112H15L28-77Q0-68-28-77Z', c.lin(['#fff27a', '#ffb93a', '#f0782e'], 1, 0.3), { e: 6, s: '#b0360c', m: traco('M-7-112L-13-72M7-112L13-72', '#e0701a', 2.4, 0.6) }) + traco('M16-74V-58', T, 2) + cheio(bolinha(16, -57, 2.6), T);
    },
    filtro(c) { // filtro de barro
      const b = ['#ffb07a', '#dd6a35', '#9a3718'], o = { s: '#5c140c', so: 0.38, e: 7 };
      return solido(c, 'M-24-46C-30-32-28-12-21 0H21C28-12 30-32 24-46Z', c.lin(b, 1, 0.4), o) + solido(c, 'M-26-86C-32-74-31-56-25-44H25C31-56 32-74 26-86Z', c.lin(b, 1, 0.4), Object.assign({ m: traco('M-32-66q5.5-6 11 0t11 0t11 0t11 0t11 0t11 0', '#fff0c4', 3.2) }, o)) +
        solido(c, caixa(-27, -50, 54, 8, 4), c.lin(['#ffc08a', '#c0522a'], 1, 0.3), { e: 3 }) + solido(c, 'M-29-86C-25-102 25-102 29-86Q0-80-29-86Z', c.lin(b, 1, 0.5), { e: 5, s: '#5c140c' }) + peca(bolinha(0, -102, 5.5), c.rad(['#ffc99a', '#b84a20']), 3.2) +
        em(0, -4, 0, 1, anima('pinga', cheio('M0-3C3 1 3 5 0 5S-3 1 0-3Z', '#8fe0ff'))) + peca(caixa(-5, -23, 10, 9, 2), '#5cc8ff', 2.8) + peca('M-3-14H3V-6H-3Z', '#fff', 2.4) + tubo('M-7-26H7', '#fff', 2.4) + gota(-17, -75, -70, 0.7);
    },
    vaso(c) {
      const f = (a, s, i) => em(0, -26, a, s, anima('folha', O.folha(c, '#8fe05a', '#1f9d5a'), i));
      return f(-38, 0.65, 1) + f(38, 0.65, 2) + f(-2, 0.8, 3) + solido(c, 'M-20-28H20L14 0H-14Z', c.lin(['#ff9ac0', '#e03a7a'], 1, 0.4), { e: 5, s: '#7a0b46' }) + peca(caixa(-23, -33, 46, 9, 3), '#ff7aa8', 3.2);
    },
    balao(c) {
      const X = [-1, -0.56, 0.16, 0.74, 1], ys = [[-56, 9, 1], [-22, 43, 5], [12, 34, 6], [42, 12, 3]], tons = [['#ff5c6a', '#ffd63b', '#4a93ff', '#ffc02e'], ['#ffe25a', '#ff4f8b', '#ffd63b', '#ff5c6a'], ['#4a93ff', '#fff6e0', '#ff5c6a', '#ffc02e']];
      const pt = (l, k) => { const a = ys[l]; return [X[k] * a[1], a[0] + a[2] * (1 - X[k] * X[k])]; };
      let m = '';
      for (let l = 0; l < 3; l++) for (let k = 0; k < 4; k++) {
        const d = pol([pt(l, k), pt(l, k + 1), pt(l + 1, k + 1), pt(l + 1, k)]);
        m += peca(d, tons[l][k], 2.4) + (k > 1 ? cheio(d, '#3a0a5c', n(k * 1.3 - 0.9) / 10) : k ? '' : cheio(d, '#fff', 0.22));
      }
      const fita = (x, cor, i) => em(x, 47, 0, 1, anima('fita', tubo('M0 0Q-5 6 0 11T-1 20', cor, 3.4), i));
      return anima('luz', cheio(bolinha(0, 50, 17), '#fff6a0', 0.6)) + fita(-9, '#ffd63b', 1) + fita(9, '#ff5c93', 2) + solido(c, pol([pt(0, 0), pt(0, 2), pt(0, 4), pt(1, 4), pt(2, 4), pt(3, 4), pt(3, 3), pt(3, 2), pt(3, 1), pt(3, 0), pt(2, 0), pt(1, 0)]), '#fff', { m, s: '#4a0a4c', so: 0.32, e: 7, w: 4 }) +
        em(0, 53, 0, 0.5, anima('fogo', peca('M0-22C12-8 15 0 9 8Q0 14-9 8C-15 0-6-6 0-22Z', '#ff9a1c', 5) + cheio('M0-8C6 0 6 8 0 8S-6 0 0-8Z', '#fff6a0'))) + gota(-23, -31, -50, 1);
    },
    fogueira(c) {
      const lenha = (a) => em(0, -8, a, 1, solido(c, caixa(-36, -7, 72, 14, 6), c.lin(['#c8784a', '#7a3a20'], 0, 1), { e: 4 }) + peca(elip(-32, 0, 5, 7), '#ffd98a', 3) + traco('M-14-1H4M12 2H22', '#5a2418', 2));
      return anima('luz', cheio(bolinha(0, -34, 50), c.rad([['#fff27a', 0, 0.8], ['#ffc02e', 1, 0]], 0.5, 0.5, 0.5))) +
        em(0, -10, 0, 1, anima('fogo', solido(c, 'M0-72C6-52 32-44 28-16Q26 4 0 4Q-26 4-28-16C-30-32-18-36-18-50C-8-46-2-56 0-72Z', c.lin(['#ffa52e', '#f0342e'], 0, 1), { e: 5, s: '#c81c1c', l: 0.3 }))) +
        em(0, -10, 0, 1, anima('fogo', cheio('M2-46C6-32 18-28 16-12Q14 2 0 2Q-15 2-16-12C-16-24-4-28 2-46Z', '#ffe03a') + cheio('M0-24C8-14 8 0 0 0S-8-12 0-24Z', '#fffbd0'), 2)) + lenha(13) + lenha(-13);
    },
    milho(c) {
      let r = '';
      for (let i = 0; i < 8; i++) r += 'M-18 ' + (-74 + i * 9) + 'Q0 ' + (-68 + i * 9) + ' 18 ' + (-74 + i * 9);
      return solido(c, 'M0-84C20-76 20-30 12 0H-12C-20-30-20-76 0-84Z', c.lin(['#fff27a', '#ffc81c', '#ee8a10'], 1, 0), { e: 6, s: '#a83a06', m: traco(r + 'M-7-82V0M1-84V0M9-82V0', '#c8640c', 2) }) + solido(c, 'M-2 2C-22 0-32-26-24-54C-14-40-4-30-2 2Z', c.lin(['#c8f06a', '#3fae4a']), { e: 5, s: '#0b4a3c' }) + solido(c, 'M-4 2C8-26 14-34 26-48C32-22 20 2-4 2Z', c.lin(['#a4e05a', '#2f9d50']), { e: 5, s: '#0b4a3c' });
    },
    copo(c, a, b, z) {
      return solido(c, 'M-19-48L-14-3Q0 4 14-3L19-48Z', c.lin([a, b, z], 1, 0.2), { e: 6, s: z, so: 0.6, m: traco('M-20-36Q0-29 20-36M-17-17Q0-10 17-17', z, 2.4, 0.8) }) + peca(elip(0, -48, 19.5, 6), '#fff', 3.4) + cheio(elip(0, -47.5, 14, 3.4), z) + traco('M-12-38L-9.5-13', '#fff', 3.6, 0.9);
    },
    som(c) {
      const alto = (y, r) => peca(bolinha(-2, y, r), '#33265a', 3.2) + em(-2, y, 0, 1, anima('pulsa', cheio(bolinha(0, 0, r * 0.72), c.rad(['#b79bff', '#5a3ab8'])) + cheio(bolinha(0, 0, r * 0.3), '#ffd63b')));
      return solido(c, caixa(-28, -86, 52, 86, 7), c.lin(['#8a5cf0', '#4b279e']), { x: [8, -4, '#2a1266'], e: 6 }) + alto(-65, 11) + alto(-28, 19) + traco('M-23-74V-60', '#fff', 2.6, 0.6);
    },
    caderno(c) {
      let a = '';
      for (let i = 0; i < 7; i++) a += 'M-33 ' + (-36 + i * 12) + 'q-11-3-10 3q1 4 9 2';
      return solido(c, caixa(-36, -46, 74, 92, 7), '#fff', { x: [9, 6, '#4a1c9a'], e: 4 }) + solido(c, caixa(-38, -48, 74, 92, 7), c.lin(['#ff8fbe', '#ff4f8b', '#c81c72']), { s: '#7a0b56', e: 7, m: cheio('M-38-48H-24V44H-38Z', '#7a0b56', 0.35) }) + tubo(a, '#e8e2ff', 2);
    },
    estrela(c, r) {
      return solido(c, estrelaD(0, 0, r), c.lin(['#fff9a0', '#ffd21f', '#ff9a1c']), { x: [4, 4, '#d8600c'], s: '#c04a08', e: r * 0.2 }) + gota(-r * 0.28, -r * 0.34, -40, r / 42);
    },
    lapis(c) {
      return solido(c, 'M-46-11H40V11H-46Z', '#ffd21f', { e: 3, so: 0.15, m: cheio('M-48-11H42V-4H-48Z', '#fff07a') + cheio('M-48 4H42V12H-48Z', '#ee8a10') }) + solido(c, 'M40-11L68 0L40 11Q45 7 40 4Q46 0 40-4Q45-7 40-11Z', '#ffe2b0', { e: 4, s: '#a8501c' }) + cheio('M58-4L70 0L58 4Q61 0 58-4Z', T) + peca('M-58-11H-46V11H-58Z', c.lin(['#fff', '#8f84c8'], 0, 1)) + traco('M-52-10V10', T, 2) + solido(c, 'M-58-11H-66Q-73-11-73-4V4Q-73 11-66 11H-58Z', c.lin(['#ffb0c8', '#f0487e'], 0, 1), { e: 3 }) + traco('M-40-7H30', '#fff', 2.6, 0.9);
    },
    borracha(c) {
      return solido(c, 'M-28-22H28L22 0H-34Z', c.lin(['#fff', '#d8d0f5'], 0, 1), { x: [4, -8, '#b3a6dd'], e: 4, m: cheio('M-6-24H30L22 2H-12Z', c.lin(['#6fb4ff', '#2f6bff'], 0, 1)) });
    }
  };

  function estrelaD(x, y, r) { // cinco pontas gordinhas
    let d = '';
    for (let i = 0; i < 5; i++) {
      const a = -1.5708 + i * 1.2566, p = (b, q) => n(x + Math.cos(b) * r * q) + ' ' + n(y + Math.sin(b) * r * q);
      d += (i ? 'L' : 'M') + p(a - 0.13, 0.9) + 'Q' + p(a, 1.08) + ' ' + p(a + 0.13, 0.9) + 'L' + p(a + 0.628, 0.56);
    }
    return d + 'Z';
  }

  function explosao(r1, r2, k) {
    const ps = [];
    for (let i = 0; i < k * 2; i++) { const a = i * Math.PI / k, r = i % 2 ? r2 : r1 * (1 + (i % 3) * 0.08); ps.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return pol(ps);
  }

  const TONS = ['#ff5c6a', '#ffd63b', '#4a8bff', '#fff6e0', '#ff7ab0', '#7fdc4a'];
  const pano = (c, cor) => c.reusa('pano' + cor, () => peca('M-8 0H8V21L0 14L-8 21Z', cor, 3.2) + cheio('M2 1.6H6.4V17L2 13Z', T, 0.2) + traco('M-5 4V12', '#fff', 2, 0.8));
  function varal(c, x1, y1, x2, y2, cai, k, s) {
    const q = (t) => [x1 + (x2 - x1) * t, y1 * (1 - t) * (1 - t) + 2 * t * (1 - t) * ((y1 + y2) / 2 + cai) + y2 * t * t];
    let m = traco('M' + x1 + ' ' + y1 + 'Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + cai) + ' ' + x2 + ' ' + y2, T, 3);
    for (let i = 0; i < k; i++) {
      const p = q((i + 0.5) / k);
      m += em(n(p[0]), n(p[1]), 0, s || 1, anima('pano', pano(c, TONS[i % 6]), 1 + i % 3));
    }
    return m;
  }

  const nuvem = (x, y, s) => em(x, y, 0, s, peca('M-26 8C-36 8-36-6-25-6C-24-18-8-20-3-11C4-18 17-14 17-5C28-6 30 8 20 8Z', '#fff', 3.6) + traco('M-20-4Q-18-11-12-11', '#c9d8ff', 2.6));
  const confete = (ps) => ps.map((p, i) => em(p[0], p[1], p[2], 1, anima('flutua', peca('M-4-2.5H4V2.5H-4Z', TONS[i % 6], 2.2), 1 + i % 3))).join('');

  // Bandeira com mastro, em volta do pé do mastro. dentro: desenho em 0,0 a 56,38, cortado na onda do pano.
  const ONDA = 'M0 0Q14-8 28 0T56 0V38Q42 46 28 38T0 38Z';
  function bandeira(c, alto, base, dentro) {
    const k = c.id();
    c.defs += '<clipPath id="' + k + '"><path d="' + ONDA + '"/></clipPath>';
    return tubo('M0 0V-' + alto, '#c98544', 5, '#ffd98a') + em(2, 4 - alto, 0, 1, cheio(ONDA, base) + '<g clip-path="url(#' + k + ')">' + dentro + cheio('M28-8Q42 8 56 0V46H28Z', T, 0.12) + '</g>' + traco('M6 5Q14 1 22 4', '#fff', 3, 0.75) + traco(ONDA, T, 4)) + em(0, -alto, 0, 1, esfera(c, 5, ['#fff3a8', '#ffc02e', '#e0861c'], ''));
  }
  const PAIS = {
    brasil: (c) => bandeira(c, 92, '#1fae55', cheio('M28 3L52 19L28 35L4 19Z', '#ffd63b') + '<circle cx="28" cy="19" r="9" fill="#2f57d8"/>' + traco('M20 17Q29 14 36 22', '#fff', 2.4)),
    japao: (c) => bandeira(c, 92, '#fffdf6', '<circle cx="28" cy="19" r="11" fill="#e8304a"/>'),
    italia: (c) => bandeira(c, 92, '#fffdf6', cheio('M-2-10H18.7V50H-2Z', '#22a55c') + cheio('M37.3-10H60V50H37.3Z', '#e8404a'))
  };
  const passaporte = (c) => peca(caixa(-23, -62, 46, 62, 6), c.lin(['#ff7a86', '#d8304e'])) + traco('M-16-56V-6', '#8a1230', 3, 0.5) + '<circle cx="3" cy="-37" r="11.5" stroke="#ffe07a" stroke-width="3"/>' + traco('M-8-37H14M3-48C-3-42-3-32 3-26M3-48C9-42 9-32 3-26', '#ffe07a', 2.2) + traco('M-6-15H12', '#ffe07a', 3.4);

  /* ---------- cartazes ---------- */

  const CARTAZ = {
    futebol(c) {
      let r = '';
      for (let i = 0; i < 12; i++) { const x = 20 + i * 14; r += 'M' + x + ' 14Q' + n(x - (92 - x) * 0.3) + ' 62 ' + x + ' 116'; }
      for (let i = 0; i < 8; i++) { const y = 24 + i * 13; r += 'M18 ' + y + 'Q92 ' + n(y - (62 - y) * 0.3) + ' 172 ' + (y - 6); }
      return fundo(c, 'raios', '#3fcc66', '#8cf08a', '#17984f', 92, 60) + em(92, 14, 0, 1, anima('rede', em(-92, -14, 0, 1, traco(r, '#0b6a44', 3.6, 0.5) + traco(r, '#fff', 1.9)))) +
        chao(c, 118, '#5fe070', '#35c25c') + chaoSombra(94, 117, 40, 6, '#0b6a44') + tubo('M16 126V16L170 5', '#fff', 9, '#fff') + traco('M19 126V19.5L170 8.5', '#a79fd0', 2.6) +
        em(94, 65, 0, 1, anima('quica', bola(c, 45)));
    },
    filmes(c) {
      return fundo(c, 'aneis', '#ffc02e', '#ffe47a', '#f0901c', 76, 60) + chao(c, 119, '#ffd04a', '#ffb526') +
        em(121, 48, 0, 1.05, O.rolo(c)) + chaoSombra(72, 118, 42, 6, '#c05a0c') + em(62, 118, -9, 1.12, anima('balanca', O.balde(c))) +
        em(20, 20, 0, 1, anima('flutua', c.pipoca(0, 0, 30, 1.15), 1)) + em(88, 10, 0, 1, anima('flutua', c.pipoca(0, 0, 120, 1), 2)) + c.pipoca(112, 103, 200, 1.2) + faisca(146, 98, 0.8);
    },
    comida(c) {
      return fundo(c, 'vento', '#ff6650', '#ff9a72', '#d8303e', 66, 66) + chao(c, 119, '#ff8068', '#ff5f4c') + chaoSombra(82, 117, 70, 7, '#a81c34') +
        em(120, 117, 8, 1.22, O.americano(c)) + em(60, 119, -8, 1.2, anima('balanca', O.coxinha(c))) + faisca(18, 28, 1) + faisca(92, 18, 0.7, '#ffe98a', 2);
    },
    games(c) {
      return fundo(c, 'raios', '#a877ff', '#cfa8ff', '#6a3ad8', 80, 62) + chao(c, 120, '#b68cff', '#9c68fa') + em(74, 115, -5, 1.08, O.fliper(c)) + chaoSombra(88, 118, 60, 6, '#4a1ca8') +
        em(88, 78, -12, 1.05, anima('flutua', O.controle(c))) + faisca(24, 26, 1, '#ffe98a', 1) + faisca(142, 28, 0.9);
    },
    animais(c) {
      const f = (x, y, a, s, p, q, i) => em(x, y, a, s, anima('folha', O.folha(c, p, q), i));
      return fundo(c, 'aneis', '#b9e03c', '#e6fa7a', '#6fb52a', 80, 56) + f(28, 92, -34, 1.35, '#2fae5a', '#0f6a4a', 1) + f(134, 92, 34, 1.35, '#2fae5a', '#0f6a4a', 2) + f(80, 60, 4, 1.1, '#3fbf5a', '#137a4c', 3) +
        em(80, 68, -5, 1.14, anima('espia', O.onca(c))) + f(14, 134, -18, 0.95, '#8fe05a', '#1f9d5a', 2) + f(38, 134, 14, 0.62, '#b9f06a', '#3fb050', 3) + f(147, 134, 18, 0.95, '#8fe05a', '#1f9d5a', 1) + f(122, 134, -14, 0.62, '#b9f06a', '#3fb050', 2) + chao(c, 125, '#c9ea52', '#b0d834');
    },
    desenhos(c) {
      return fundo(c, 'pontos', '#6a9dff', '#a8ccff', '#3a5fe8', 80, 50) + em(82, 64, 8, 1, cheio(explosao(82, 52, 11), '#2f49c8', 0.55)) + em(76, 57, 8, 1, anima('pulsa', peca(explosao(82, 52, 11), '#fff6e0', 4))) + chao(c, 121, '#80acff', '#6296ff') +
        nuvem(26, 113, 0.85) + em(66, 58, 8, 0.93, anima('flutua', O.raio(c))) + nuvem(136, 114, 0.95) + faisca(14, 14, 0.8, '#fff', 1);
    },
    esportes(c) {
      return fundo(c, 'raios', '#ff9233', '#ffc46a', '#e85a1c', 78, 58) + em(122, 42, 32, 1.06, O.raquete(c)) + chao(c, 119, '#ffa54c', '#ff8a28') + chaoSombra(82, 118, 60, 7, '#a83a0c') +
        em(72, 119, -6, 1.16, anima('balanca', O.trofeu(c))) + em(124, 96, 0, 1, anima('quica', volei(c, 25))) + faisca(14, 16, 0.8) + faisca(22, 98, 0.9, '#fff6a8', 2);
    },
    musica(c) {
      return fundo(c, 'ondas', '#ff5c93', '#ff9abf', '#d8287a', 70, 60) + chao(c, 121, '#ff76a4', '#fb5089') + chaoSombra(82, 119, 58, 6, '#9a1258') + em(64, 71, 42, 1.06, anima('balanca', O.violao(c))) + em(117, 86, -12, 0.93, anima('chacoalha', O.pandeiro(c))) +
        em(26, 28, -10, 1.05, anima('flutua', O.nota(c, '#ffe03a', 1), 1)) + em(70, 20, 12, 0.85, anima('flutua', O.nota(c, '#6fe6ff'), 2));
    },
    lugares(c) {
      return fundo(c, 'vento', '#45c6ff', '#9fe8ff', '#1c86e8', 76, 62) + chao(c, 121, '#62d0ff', '#3dbffb') + chaoSombra(74, 119, 40, 5, '#1257b0') + em(74, 66, 0, 1, globo(c, 49)) +
        traco('M26 106C52 124 112 110 132 56', T, 6, 0.9) + '<path d="M26 106C52 124 112 110 132 56" stroke="#fff" stroke-width="3.2" stroke-linecap="butt" stroke-dasharray="8 6"/>' + em(128, 36, -34, 0.95, anima('flutua', O.aviao(c))) + nuvem(20, 28, 0.75) + nuvem(136, 113, 0.85) + nuvem(22, 114, 0.8);
    },
    paises(c) {
      return fundo(c, 'raios', '#c4ecff', '#ffffff', '#6fc4f4', 80, 60) + chao(c, 121, '#a6e2ff', '#86d2fb') + chaoSombra(80, 119, 58, 6, '#2a78b8') +
        em(32, 118, -10, 1.02, anima('balanca', PAIS.japao(c))) + em(76, 118, 4, 1.05, anima('balanca', PAIS.brasil(c))) + em(114, 121, 9, 0.95, anima('flutua', passaporte(c))) + faisca(20, 96, 0.9, '#ffd63b', 1) + faisca(146, 26, 0.8, '#ff8db3', 2);
    },
    profissoes(c) {
      return fundo(c, 'raios', '#7fe0bd', '#c3fae0', '#2fae92', 80, 58) + chao(c, 119, '#95e8c9', '#74dab5') + chaoSombra(84, 118, 58, 7, '#157a6c') + em(62, 113, -7, 1.2, O.maleta(c)) + em(38, 66, -4, 1, anima('pendura', O.esteto(c))) + em(108, 119, 7, 1.16, anima('capacete', O.capacete(c))) + faisca(142, 24, 1) + faisca(92, 16, 0.8, '#fff', 2);
    },
    casa(c) {
      return fundo(c, 'ondas', '#ffab91', '#ffd0b8', '#f0705c', 60, 50) + em(42, 116, 0, 1, O.abajur(c)) + chao(c, 116, '#ffba9f', '#ffa488') + chaoSombra(62, 120, 78, 6, '#b8402e') + em(50, 120, -2, 1.04, O.sofa(c)) + em(124, 122, 5, 1.05, anima('balanca', O.filtro(c)));
    },
    brasil(c) {
      return fundo(c, 'raios', '#17c7b4', '#74ecd2', '#0a8a96', 80, 66) + chao(c, 124, '#33d2be', '#12c0ad') + varal(c, -6, 6, 166, 20, 26, 8, 1.15) + varal(c, -8, 72, 44, 92, 12, 3, 0.95) + varal(c, 118, 92, 168, 68, 12, 3, 0.95) + em(82, 53, 7, 0.96, anima('flutua', O.balao(c))) + faisca(26, 56, 0.9, '#fff6a8', 1) + faisca(142, 58, 0.8, '#fff6a8', 2);
    },
    festa18(c) {
      const feixe = (a, b, cor, i) => em(82, 48, 0, 1, anima('luz', cheio(pol([[0, 0], [Math.cos(a) * 180, Math.sin(a) * 180], [Math.cos(b) * 180, Math.sin(b) * 180]]), cor, 0.6), i));
      return fundo(c, 'aneis', '#ee6be8', '#ffa8f4', '#a02cc8', 82, 48) + feixe(0.25, 0.6, '#ffe98a', 1) + feixe(2.3, 2.65, '#8ff4ff', 2) + feixe(3.5, 3.8, '#ffe98a', 3) + feixe(5.5, 5.8, '#8ff4ff', 1) + chao(c, 120, '#f283ec', '#e85fe2') + traco('M84-4V8', T, 4) +
        em(84, 50, 0, 1, peca(caixa(-7, -52, 14, 9, 2), '#ffd63b') + espelhado(c, 44)) + chaoSombra(80, 120, 60, 5, '#7a1498') + em(34, 121, -9, 1.12, O.copo(c, '#c8f56a', '#7fd02f', '#3f8a1c')) + em(128, 121, 9, 1.12, O.copo(c, '#8fe0ff', '#2f9dff', '#1c4fc8')) + confete([[20, 30, 30], [142, 22, -30], [148, 60, 20], [16, 62, -20]]) + faisca(120, 14, 0.9, '#fff', 2);
    },
    custom(c) {
      return fundo(c, 'pontos', '#c9b3ff', '#efe4ff', '#9270f0', 80, 60) + chao(c, 121, '#d3c1ff', '#c2aaff') + chaoSombra(84, 119, 54, 6, '#5a35b8') + em(72, 64, -10, 1.14, O.caderno(c) + em(5, -4, 6, 1, anima('pulsa', O.estrela(c, 23)))) + em(114, 60, 118, 0.94, anima('risca', O.lapis(c))) + em(143, 100, 12, 1, anima('flutua', O.estrela(c, 12), 1)) + faisca(16, 100, 0.8, '#fff', 2) + faisca(14, 18, 0.9);
    }
  };

  /* ---------- faixas: tudo apoiado em y = B, miolo entre x = 30 e 330 ---------- */

  const B = 144;
  const FAIXA = {
    futebol: (c) => chaoSombra(180, B, 150, 6) + em(120, B, 0, 1.35, O.trave(c)) + em(222, B - 33, 0, 1, anima('quica', bola(c, 34))) + em(292, B, 0, 1.15, O.bandeira(c)),
    filmes: (c) => chaoSombra(180, B, 140, 6) + tubo('M246 141C270 141 300 146 338 139', '#5a4590', 9) + '<path d="M252 141C272 141 300 146 334 139.5" stroke="#fff6e0" stroke-width="3.4" stroke-linecap="butt" stroke-dasharray="4 5"/>' + em(236, B - 42, 0, 1.12, O.rolo(c)) + em(142, B - 3, -4, 1.18, anima('balanca', O.balde(c))) + em(62, B, 0, 1, O.oculos3d(c)) + c.pipoca(194, B - 10, 200, 1.15) + em(96, 34, 0, 1, anima('flutua', c.pipoca(0, 0, 20, 1), 1)) + em(190, 26, 0, 1, anima('flutua', c.pipoca(0, 0, 90, 1.05), 2)),
    comida: (c) => chaoSombra(180, B, 140, 6) + em(234, B, 3, 1.2, O.americano(c)) + em(160, B, -3, 1.2, anima('balanca', O.coxinha(c))) + em(68, B, -4, 1.12, O.mordida(c)) + em(300, B, 0, 1.15, O.brigadeiro(c)),
    games: (c) => chaoSombra(180, B, 135, 6) + em(184, B, 0, 1.12, O.fliper(c)) + em(88, B - 46, -8, 0.98, anima('flutua', O.controle(c))) + em(282, B, 5, 1.1, O.cartucho(c)) + faisca(262, 56, 0.9, '#ffb01c', 1) + faisca(126, 38, 0.8, '#ff5c93', 2),
    animais: (c) => {
      const f = (x, a, s, p, q, i) => em(x, B + 2, a, s, anima('folha', O.folha(c, p, q), i));
      return chaoSombra(180, B, 150, 6) + f(170, -30, 1.45, '#2fae5a', '#0f6a4a', 1) + f(286, 28, 1.45, '#2fae5a', '#0f6a4a', 2) + em(228, B - 50, 4, 1.05, anima('espia', O.onca(c))) + f(178, -12, 0.95, '#8fe05a', '#1f9d5a', 2) + f(208, 10, 0.62, '#b9f06a', '#3fb050', 3) + f(248, -10, 0.62, '#b9f06a', '#3fb050', 1) + f(280, 14, 0.95, '#8fe05a', '#1f9d5a', 3) + f(312, 32, 0.8, '#b9f06a', '#3fb050', 1) + em(96, B, 0, 1.05, O.capivara(c));
    },
    desenhos: (c) => chaoSombra(180, B, 130, 6) + em(92, B, -2, 1.12, O.tv(c)) + em(212, B - 68, 5, 1, anima('flutua', O.raio(c))) + nuvem(180, B - 5, 0.9) + nuvem(292, B - 6, 1.15) + faisca(152, 32, 0.9, '#ff5c93', 1) + faisca(300, 40, 1, '#ffb01c', 2),
    esportes: (c) => chaoSombra(180, B, 140, 6) + em(270, B - 88, -10, 0.98, O.raquete(c)) + em(180, B, 0, 1.1, O.podio(c)) + em(180, B - 45, 0, 0.88, anima('balanca', O.trofeu(c))) + em(80, B - 30, 0, 1, anima('quica', volei(c, 31))) + em(312, B - 12, 0, 1, esfera(c, 13, ['#f4ff8a', '#c3e63a', '#7fae1c'], traco('M-14-4Q0 2 4 14M-4-14Q0-4 14-2', '#fff', 2.4), '#3a6a0c')),
    musica: (c) => chaoSombra(180, B, 135, 6) + em(270, B - 2, 0, 1.12, O.surdo(c)) + em(176, B - 38, 8, 0.8, anima('balanca', O.violao(c))) + em(92, B - 34, -8, 1.02, anima('chacoalha', O.pandeiro(c))) + em(118, 50, -10, 1.05, anima('flutua', O.nota(c, '#ffc81c', 1), 1)) + em(246, 42, 12, 1.05, anima('flutua', O.nota(c, '#ff5c93'), 2)) + em(304, 52, -8, 0.95, anima('flutua', O.nota(c, '#33b4ff', 1), 3)),
    lugares: (c) => chaoSombra(180, B, 145, 6) + em(104, B - 2, 0, 1.1, O.morros(c)) + tubo('M226 142V130M206 142H246', '#b0703a', 5, '#ffd98a') + tubo('M250 62A44 44 0 1 1 194 126', '#ffc02e', 4) + em(224, B - 52, 0, 1, globo(c, 35)) + em(306, B, 4, 1, O.mala(c)) + em(56, 36, -14, 0.82, anima('flutua', O.aviao(c))),
    paises: (c) => chaoSombra(180, B, 145, 6) + em(60, B, -4, 1.1, anima('balanca', PAIS.italia(c))) + em(146, B, 0, 1.2, anima('balanca', PAIS.brasil(c))) + em(244, B, 4, 1.1, anima('balanca', PAIS.japao(c))) + em(228, B, -7, 0.85, passaporte(c)) + em(318, B, 0, 0.9, O.mala(c)),
    profissoes: (c) => chaoSombra(180, B, 145, 6) + em(152, B, 0, 1.2, O.maleta(c)) + em(136, B - 36, 0, 0.95, anima('pendura', O.esteto(c))) + em(66, B, -5, 1.05, O.toque(c)) + em(240, B, 3, 1.05, anima('capacete', O.capacete(c))) + em(312, B, 0, 1, O.cone(c)),
    casa: (c) => chaoSombra(180, B, 150, 6) + em(80, B, 0, 1.12, O.abajur(c)) + em(166, B - 3, 0, 1.15, O.sofa(c)) + em(268, B, 0, 1.1, O.filtro(c)) + em(322, B, 0, 0.92, O.vaso(c)),
    brasil: (c) => chaoSombra(180, B, 140, 6) + tubo('M44 144V26M316 144V26', '#b0703a', 4.5, '#ffd98a') + varal(c, 44, 28, 316, 28, 34, 11, 1.1) + em(180, B, 0, 1, O.fogueira(c)) + em(98, B - 48, -5, 0.68, anima('flutua', O.balao(c))) + em(262, B, 8, 0.98, O.milho(c)),
    festa18: (c) => chaoSombra(180, B, 140, 6) + em(284, B, 0, 1.12, O.som(c)) + em(178, B - 47, 0, 1, espelhado(c, 47)) + em(76, B, -5, 1.15, O.copo(c, '#ff9ac8', '#ff4f8b', '#a8145c')) + em(114, B, 5, 1.2, O.copo(c, '#c8f56a', '#7fd02f', '#3f8a1c')) + em(238, B, 4, 1.02, O.copo(c, '#8fe0ff', '#2f9dff', '#1c4fc8')) + confete([[70, 62, 30], [112, 50, -30], [232, 44, 20], [252, 66, -40], [134, 28, 10], [320, 34, 30]]),
    custom: (c) => chaoSombra(180, B, 135, 6) + em(164, B - 58, -7, 1.08, O.caderno(c) + em(5, -4, 6, 1, anima('pulsa', O.estrela(c, 23)))) + em(250, B - 66, -62, 0.92, anima('risca', O.lapis(c))) + em(86, B - 26, -8, 1, anima('quica', O.estrela(c, 27))) + em(302, B, 0, 0.95, O.borracha(c)) + faisca(92, 62, 0.9, '#ff5c93', 1) + faisca(304, 62, 0.9, '#33b4ff', 2)
  };

  /* ---------- API ---------- */

  const chave = (id) => Object.prototype.hasOwnProperty.call(CORES, id) ? id : 'custom';
  function monta(desenhos, id, classe, w, h, extra) {
    const k = chave(id), c = caneta(), m = desenhos[k](c);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="' + classe + ' ' + classe + '-' + k + '"' + extra + ' fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><defs>' + c.defs + '</defs>' + m + '</svg>';
  }

  PF.cenas = {
    cartaz: (id) => monta(CARTAZ, id, 'cartaz', 160, 160, ''),
    faixa: (id) => monta(FAIXA, id, 'cenario', 360, 150, ' preserveAspectRatio="xMidYMax meet"'),
    cor: (id) => CORES[chave(id)]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PF.cenas;
})(typeof globalThis !== 'undefined' ? globalThis : this);
