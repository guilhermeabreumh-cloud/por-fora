/* Por Fora: arte dos jogos novos (Camelôs, Bico Calado, Contrabando, Varal) em SVG inline.
   Script clássico, sem DOM: só devolve strings. Mesmo vinil dos temas (cenas.js): luz do alto à esquerda.
   PF.arteJogos.cartaz(id) enche o cartão do jogo; cena(id) é o cenário das telas; peca(nome) são peças soltas.
   As animações moram em arte-jogos.css: cada classe aj-* gira em volta do 0,0 local do próprio grupo. */
(function (g) {
  const PF = (g.PF = g.PF || {});
  const T = '#1b1030';
  const CORES = { camelos: '#ff8142', bico: '#2accdf', contrabando: '#b288ff', varal: '#7ddf52' };

  /* ---------- ferramentas (as mesmas de cenas.js) ---------- */

  let serie = 0;
  const n = (v) => String(Math.round(v * 10) / 10);

  function caneta() {
    const base = 'aj' + (++serie).toString(36) + '-';
    let k = 0;
    const id = () => base + (++k).toString(36), c = { defs: '', id }, prontas = {};
    const paradas = (a) => a.map((s, i) => {
      const p = Array.isArray(s) ? s : [s, i / (a.length - 1)];
      return '<stop' + (p[1] ? ' offset="' + Math.round(p[1] * 100) / 100 + '"' : '') + ' stop-color="' + p[0] + '"' + (p[2] === undefined ? '' : ' stop-opacity="' + p[2] + '"') + '/>';
    }).join('');
    const tinta = (tipo, onde, a) => {
      const m = onde + '>' + paradas(a) + '</' + tipo + 'Gradient>';
      if (!prontas[m]) { prontas[m] = id(); c.defs += '<' + tipo + 'Gradient id="' + prontas[m] + '" ' + m; }
      return 'url(#' + prontas[m] + ')';
    };
    c.reusa = (nome, faz) => {
      if (!prontas[nome]) { const i = prontas[nome] = id(), m = faz(); c.defs += '<g id="' + i + '">' + m + '</g>'; }
      return '<use href="#' + prontas[nome] + '"/>';
    };
    c.lin = (a, x2, y2) => tinta('linear', 'x2="' + (x2 === undefined ? 1 : x2) + '" y2="' + (y2 === undefined ? 1 : y2) + '"', a);
    c.rad = (a, x, y, r) => tinta('radial', 'cx="' + (x === undefined ? 0.34 : x) + '" cy="' + (y === undefined ? 0.28 : y) + '" r="' + (r || 0.8) + '"', a);
    return c;
  }

  const em = (x, y, giro, s, dentro) => '<g transform="translate(' + n(x) + ' ' + n(y) + ')' + (giro ? ' rotate(' + giro + ')' : '') + (s && s !== 1 ? ' scale(' + s + ')' : '') + '">' + dentro + '</g>';
  const anima = (qual, dentro, atraso) => '<g class="aj-' + qual + (atraso ? ' aj-d' + atraso : '') + '">' + dentro + '</g>';
  // anima em volta de (x, y) sem mudar o desenho de lugar
  const pivo = (x, y, qual, dentro, atraso) => em(x, y, 0, 1, anima(qual, em(-x, -y, 0, 1, dentro), atraso));
  const cheio = (d, cor, op) => '<path d="' + d + '" fill="' + cor + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const traco = (d, cor, w, op) => '<path d="' + d + '" stroke="' + cor + '" stroke-width="' + n(w) + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const tracejo = (d, cor, w, dash) => '<path d="' + d + '" stroke="' + cor + '" stroke-width="' + w + '" stroke-dasharray="' + dash + '"/>';
  const peca = (d, cor, w) => '<path d="' + d + '" fill="' + cor + '" stroke="' + T + '" stroke-width="' + (w || 3.6) + '"/>';
  const tubo = (d, cor, w, luz) => traco(d, T, w + 6.4) + traco(d, cor, w) + (luz ? '<g transform="translate(-1 -1.2)">' + traco(d, luz, w * 0.28, 0.85) + '</g>' : '');
  const elip = (x, y, a, b) => 'M' + n(x - a) + ' ' + n(y) + 'a' + n(a) + ' ' + n(b) + ' 0 1 1 ' + n(a * 2) + ' 0a' + n(a) + ' ' + n(b) + ' 0 1 1 ' + n(-a * 2) + ' 0Z';
  const bolinha = (x, y, r) => elip(x, y, r, r);
  const caixa = (x, y, w, h, r) => 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (h - 2 * r) + 'q0 ' + r + ' ' + -r + ' ' + r + 'h' + -(w - 2 * r) + 'q' + -r + ' 0 ' + -r + ' ' + -r + 'v' + -(h - 2 * r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'Z';

  /* Sólido de vinil. o: s cor da sombra, so força, e espessura, w contorno, l luz, m miolo, x extrusão, z escala dos traços */
  function solido(c, d, cor, o) {
    o = o || {};
    const k = c.id(), p = c.id(), z = o.z || 1, e = (o.e || 6) * z, w = n((o.w || 3.6) * z);
    const lado = (x, y) => 'x="' + n(x) + '" y="' + n(y) + '"';
    const usa = (at) => '<use href="#' + p + '" ' + at + '/>';
    let fora = '';
    if (o.x) {
      const passos = Math.max(2, Math.ceil(Math.hypot(o.x[0], o.x[1]) / 4.5));
      let a = '';
      for (let i = passos; i > 0; i--) a += usa(lado(o.x[0] * i / passos, o.x[1] * i / passos));
      fora = '<g stroke="' + T + '" stroke-width="' + w + '">' + a + '</g><g fill="' + o.x[2] + '">' + a + '</g>';
    }
    return '<clipPath id="' + k + '"><path id="' + p + '" d="' + d + '"/></clipPath>' + fora +
      '<g clip-path="url(#' + k + ')">' + usa('fill="' + cor + '"') + (o.m || '') +
      usa('stroke="' + (o.s || T) + '" opacity="' + (o.so || 0.3) + '" stroke-width="' + n(e * 2) + '" ' + lado(-e * 0.6, -e * 0.7)) +
      usa('stroke="#fff" opacity="' + (o.l || 0.65) + '" stroke-width="' + n(2.2 * z) + '" ' + lado(2.7 * z, 2.9 * z)) + '</g>' +
      usa('stroke="' + T + '" stroke-width="' + w + '"');
  }

  const gota = (x, y, giro, s) => em(x, y, giro, s, '<path d="M-7 1C-6-4 3-6 7-3C9 0 5 2 1 2C-3 2-6 5-7 1Z" fill="#fff"/><circle cx="-9.5" cy="6" r="2" fill="#fff"/>');
  const faisca = (x, y, s, cor, atraso) => em(x, y, 0, s, anima('brilha', '<path d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z" fill="' + (cor || '#fff') + '"/>', atraso));
  const chaoSombra = (x, y, a, b, cor) => cheio(elip(x, y, a, b || a * 0.16), cor || T, cor ? 0.55 : 0.2);
  const chao = (c, y, alto, baixo) => cheio('M0 ' + y + 'Q80 ' + (y - 12) + ' 160 ' + y + 'V160H0Z', c.lin([alto, baixo], 0, 1)) + traco('M-4 ' + (y + 1.5) + 'Q80 ' + (y - 10.5) + ' 164 ' + (y + 1.5), '#fff', 2.5, 0.55);

  function fundo(c, tipo, cor, claro, escuro, x, y) {
    let m = '<path d="M0 0H160V160H0Z" fill="' + c.rad([claro, [cor, 0.55], escuro], x / 160, y / 160, 0.95) + '"/>', d = '';
    if (tipo === 'raios') {
      const P = (a) => n(x + Math.cos(a) * 230) + ' ' + n(y + Math.sin(a) * 230);
      for (let i = 0; i < 12; i++) d += 'M' + x + ' ' + y + 'L' + P(i * Math.PI / 6) + 'L' + P(i * Math.PI / 6 + 0.26) + 'Z';
      m += cheio(d, claro, 0.55);
    } else m += [104, 78, 52].map((r) => cheio(bolinha(x, y, r), claro, 0.3)).join('');
    return m;
  }

  // olho de vinil: globo, pupila (dx, dy) e dois reflexos
  const olho = (x, y, r, dx, dy, w) => peca(bolinha(x, y, r), '#fff', w || 3) + bola2(x + dx, y + dy, r * 0.5);
  const bola2 = (x, y, r) => cheio(bolinha(x, y, r), T) + '<circle cx="' + n(x - r * 0.3) + '" cy="' + n(y - r * 0.38) + '" r="' + n(r * 0.4) + '" fill="#fff"/>';

  /* ---------- Zé Migué: medidas do mascote (art.js), use com escala perto de 0,5 ---------- */

  const Z = {
    corpo: 'M122 132C164 132 194 166 194 208C194 250 166 272 122 272C78 272 50 250 50 208C50 166 80 132 122 132Z',
    cabeca: 'M112 30C156 30 186 60 186 100C186 142 156 170 114 170C70 170 38 142 38 100C38 60 68 30 112 30Z',
    topete: 'M84 52C66 46 54 31 58 16C71 13 84 21 92 32C85 17 91 2 106 0C115 8 116 20 113 31C119 18 131 10 145 14C147 30 137 45 122 54Z',
    cima: 'M142 82C152 48 200 36 240 50C284 66 304 106 294 154C292 163 283 164 278 156C268 141 252 135 234 133C202 129 172 134 148 134C133 121 134 98 142 82Z',
    baixo: 'M147 127C182 135 218 130 250 134C242 162 202 176 168 162C150 154 141 141 147 127Z',
    fecho: 'M150 136C172 136 202 131 234 135C252 137 268 143 280 158'
  };
  const asa = (c) => c.lin(['#8d74ee', '#5a3fc0', '#38238c']);

  function zeCorpo(c) {
    const elo = 'M72 168C88 210 166 214 190 164';
    const conta = (w, cor, y) => tracejo(elo, cor, w, '0 12.5').replace('/>', ' transform="translate(0 ' + y + ')"/>');
    return solido(c, Z.corpo, c.rad(['#7d62e0', '#4d36a8', '#2a1870']), {
      z: 2, m: cheio(elip(140, 176, 56, 54), '#ff8a2e') + cheio(elip(139, 172, 49, 48), '#fff3d4') + cheio(elip(118, 128, 74, 56), '#2c0f78', 0.35)
    }) + conta(18, T, 0) + conta(11, '#c96a00', 0) + conta(8.5, '#ffbe2e', -1);
  }
  // a medalha do "?" fica por cima da bancada
  function zeMedalha(c) {
    return pivo(134, 198, 'pendura', traco('M134 194V206', T, 13) + traco('M134 194V206', '#ffbe2e', 5) +
      solido(c, bolinha(134, 226, 24), c.lin(['#fff0a0', '#ffbe2e', '#d96f00']), { z: 1.9, e: 3 }) + traco('M126 219C126 209 142 209 142 219C142 226 134 225 134 231M134 237.5V238', T, 6));
  }

  function oculos(c) {
    const lente = (d, x) => '<path d="' + d + '" stroke="' + T + '" stroke-width="20"/><path d="' + d + '" stroke="#ff5c93" stroke-width="9"/><path d="' + d + '" fill="' + c.lin(['#6b45d8', '#2a1660', '#0c0518'], 0, 1) + '" stroke="' + T + '" stroke-width="3"/>' +
      traco('M' + (x + 16) + ' 80L' + (x + 7) + ' 98M' + (x + 28) + ' 80L' + (x + 19) + ' 98', '#fff', 5, 0.92);
    return lente('M72 72Q98 68 124 72C125 100 114 112 98 112C82 112 71 100 72 72Z', 74) + lente('M140 71Q162 67 185 71C186 98 176 109 162 109C148 109 139 98 140 71Z', 142) + traco('M76 69Q98 65 118 69M144 68Q162 65 180 68', '#ffc2d8', 3);
  }

  // cabeça de bico zipado: olhos arregalados, óculos na testa; solto = sem o zíper
  function zeCabeca(c, solto) {
    const listras = (a, b, t, p) => cheio('M120 20H320V190H120Z', a) + cheio('M204 30H232C220 68 220 104 226 156H198C192 104 194 68 204 30Z', b) + cheio('M241 30H260C249 70 249 104 255 156H235C230 104 230 70 241 30Z', t) + cheio('M269 20C258 76 269 112 257 186H330V20Z', p);
    const V = (a) => c.lin(a, 0, 1);
    return pivo(102, 46, 'topete', solido(c, Z.topete, asa(c), { z: 2 })) +
      solido(c, Z.cabeca, c.rad(['#8f74f2', '#4d36a8', '#2a1870']), {
        z: 2, m: cheio(elip(146, 128, 62, 50), '#ff8a2e') + cheio(elip(147, 129, 54, 43), '#fff3d4') + cheio(elip(150, 134, 40, 44), '#2c0f78', 0.18)
      }) + gota(66, 66, -40, 2) +
      solido(c, Z.baixo, V(['#ff9a35', '#e8501c']), { z: 2, e: 4, s: '#8a1f0c' }) +
      solido(c, Z.cima, '#ffae28', { z: 2, e: 6.5, s: '#7a0f3c', so: 0.36, m: listras(V(['#ffe04a', '#ffae28', '#ff7a22']), V(['#ff86b0', '#ff3f80']), V(['#3fe0cc', '#12b0a6']), V(['#6a4fd0', '#1a0d38'])) }) +
      cheio('M160 82C172 60 206 54 240 63C262 69 276 81 283 96C268 84 252 78 234 76C206 72 180 74 166 90C160 95 157 89 160 82Z', '#fff', 0.88) +
      // zíper: fita, dentes e cursor
      (solto ? '' : traco(Z.fecho, T, 37) + traco(Z.fecho, '#1f49c8', 29) + traco(Z.fecho, '#4f8cff', 24) + tracejo(Z.fecho, T, 17, '7 4.5').replace('/>', ' stroke-linecap="butt"/>') + tracejo(Z.fecho, '#f4f1ff', 12.5, '5 6.5').replace('/>', ' stroke-linecap="butt" stroke-dashoffset="-1"/>') + traco(Z.fecho, T, 2.4)) +
      pivo(128, 86, 'pisca-olho', olho(98, 88, 27, 5, 3, 7) + olho(158, 84, 24, 3, 3, 7)) +
      traco('M66 58L92 47M152 42L180 51', T, 9) + cheio(elip(66, 126, 13, 8), '#ff5c93', 0.75) +
      (solto ? '' : em(258, 143, 14, 1, solido(c, caixa(-17, -17, 34, 32, 9), c.lin(['#fff6a8', '#ffc02e', '#d96f00']), { z: 1.9, e: 3 }) + em(0, 4, -8, 1, anima('pendura', solido(c, 'M-7-3H7L13 34Q13 46 0 46Q-13 46-13 34Z' , c.lin(['#fff6a8', '#ffc02e', '#d96f00']), { z: 1.9, e: 3 }) + peca(elip(0, 32, 5, 6), '#8a3a06', 4))))) +
      pivo(120, 30, 'oculos', em(-8, -44, 0, 1, '<g transform="rotate(-12 120 90) scale(.96)">' + oculos(c) + '</g>'));
  }
  const suor = (c, x, y, s, i) => em(x, y, 14, s, anima('suor', solido(c, 'M0-13C8-3 10 1 8 6C5 12-5 12-8 6C-10 1-8-3 0-13Z', c.lin(['#e8fbff', '#5cc8ff', '#2f8fe8']), { e: 3 }), i));

  /* ---------- objetos: em pé têm a origem no meio da base; cabeças e redondos, no centro ---------- */

  const O = {
    toldo(c, w, h, k, topo, a, b) { // origem no meio da borda de cima
      const L = w / k, P = (i) => -w / 2 + i * L, Q = (i) => P(i) * topo;
      let d = 'M' + n(Q(0)) + ' 0L' + n(Q(k)) + ' 0L' + n(P(k)) + ' ' + h, m = '';
      for (let i = 0; i < k; i++) d += 'a' + n(L / 2) + ' ' + n(L * 0.46) + ' 0 0 1 ' + n(-L) + ' 0';
      for (let i = 1; i < k; i += 2) m += 'M' + n(Q(i)) + ' 0L' + n(Q(i + 1)) + ' 0L' + n(P(i + 1)) + ' ' + h + 'v20h' + n(-L) + 'v-20Z';
      return solido(c, d + 'Z', c.lin(a, 0, 1), { s: '#7a0b2e', so: 0.22, e: 3.5, m: cheio(m, c.lin(b, 0, 1)) + traco('M' + n(-w / 2) + ' ' + h + 'H' + n(w / 2), '#7a0b2e', 2.4, 0.45) });
    },
    catavento(c, a, b, atraso) {
      const pa = (cor) => c.reusa('pa' + cor, () => peca('M0 0V-20Q17-20 17-10Z', cor, 3) + cheio('M0 0L15.5-9Q10-3 0 0Z', T, 0.25) + traco('M3-15.5Q8-16 11-13', '#fff', 2.2, 0.8));
      return anima('gira', [0, 90, 180, 270].map((r, i) => '<g transform="rotate(' + r + ')">' + pa(i % 2 ? b : a) + '</g>').join(''), atraso) + peca(bolinha(0, 0, 4), '#fff', 2.8);
    },
    sapo(c, bone) { // olha para a direita, no meio do grito
      return (bone ? solido(c, 'M-17-24C-20-56 20-58 19-24Z', c.lin(['#8fd0ff', '#3d7bff', '#1c3cae']), { e: 5 }) : '') +
        solido(c, 'M0-20C2-41 29-42 29-20C29-16 28-12 26-9C34-1 35 8 32 15C28 29 14 34 0 34C-14 34-28 29-32 15C-35 8-34-1-26-9C-28-12-29-16-29-20C-29-42-2-41 0-20Z', c.rad(['#b6f56a', '#58cc46', '#1f8a4a']), { e: 7, s: '#0b4a3c', so: 0.36 }) +
        (bone ? solido(c, 'M-10-33Q14-42 40-33Q46-29 38-26Q14-32-9-26Z', c.lin(['#ffe06a', '#ff9a1c']), { e: 3 }) : '') +
        olho(-14, -18, 9.5, 3.5, 1) + olho(16, -18, 9.5, 3.5, 1) + traco('M-25-29L-7-25M26-28L9-25', T, 3.8) +
        peca('M-18 2Q6-5 30 1Q33 27 10 28Q-15 28-18 2Z', '#7d0f3c', 3.4) + cheio('M-9 21Q0 9 13 13Q25 12 25 18Q21 26 10 26Q-3 26-9 21Z', '#ff5478') + traco('M-13 5Q6 0 25 4', '#fff', 3.4) +
        cheio(elip(-25, 8, 4, 3), '#ff5c93', 0.6) + gota(-22, -3, -50, 0.5);
    },
    polvo(c) { // olha para a esquerda, respondendo
      return solido(c, 'M0-38C26-38 34-17 28 3C28 13 43 8 44 21C45 34 29 36 23 28C22 40 7 41 3 32C0 41-15 41-18 31C-23 38-41 36-40 22C-39 11-28 14-28 3C-34-17-26-38 0-38Z', c.rad(['#f0b0ff', '#c062f5', '#7a2ccc']), { e: 7, s: '#2a0a70', so: 0.36, m: cheio(bolinha(36, 24, 3) + bolinha(29, 28, 2.3) + bolinha(14, 34, 2.6) + bolinha(-10, 34, 2.6) + bolinha(-32, 26, 3), '#ffd0f4') + cheio(bolinha(21, 6, 3.2) + bolinha(24, -4, 2), '#7a2ccc') }) +
        olho(-15, -8, 9.5, -3.5, 1) + olho(12, -8, 9.5, -3.5, 1) + traco('M-26-20L-9-16M22-20L6-16', T, 3.8) +
        peca('M-26 7Q-7 1 14 7Q15 26-7 27Q-27 26-26 7Z', '#7d0f3c', 3.4) + cheio('M-20 20Q-10 12 1 15Q9 15 9 19Q4 25-7 25Q-16 25-20 20Z', '#ff5478') + traco('M-21 10Q-7 6 9 10', '#fff', 3.4) +
        em(2, -27, 5, 1, solido(c, 'M-20-1C-20-26 20-26 20-1Z', c.lin(['#fff6a8', '#ffcf4a', '#e8921c']), { e: 5, s: '#8a3a06', m: cheio('M-24-8H24V2H-24Z', '#f0344e') }) + solido(c, elip(0, 0, 38, 7.5), c.lin(['#fff6a8', '#ffcf4a', '#e8921c'], 1, 0.2), { e: 3, s: '#8a3a06' }) + traco('M-24 1Q0 5 24 1', '#c8701c', 2, 0.7));
    },
    megafone(c) { // origem na mão; a boca aponta para a direita
      return solido(c, 'M-9-4H5L3 22Q-3 26-9 22Z', c.lin(['#5a4590', '#2a1a58']), { e: 4 }) +
        solido(c, 'M-24-17Q-31-17-31-9Q-31-1-24-1H-8V-17Z', c.lin(['#fff', '#d6cdf5', '#9a8ad0'], 0.2, 1), { e: 4 }) +
        solido(c, 'M-11-19L36-40Q41 -9 36 21L-11 1Z', c.lin(['#ff9a7a', '#f0344e', '#a80a3c'], 0.2, 1), { e: 7, s: '#5c0530', so: 0.36, m: cheio('M20-36L29-40V24L20 18Z', '#fff3d4') }) +
        solido(c, elip(37, -9.5, 10, 32), c.lin(['#fff27a', '#ffc02e', '#ee8a10'], 0.3, 1), { e: 4, s: '#8a3a06' }) + peca(elip(38.5, -9.5, 5.6, 23), c.lin(['#5a0f3c', '#a81c4c'], 0, 1), 3) + cheio(bolinha(36.5, -9.5, 4), '#ffc02e') + gota(-1, -13, -24, 0.65);
    },
    berro: (x, y, s, giro, cor) => em(x, y, giro, s, anima('berra', traco('M0-14L10-22M4 0H17M0 14L10 22', T, 9.6) + traco('M0-14L10-22M4 0H17M0 14L10 22', cor || '#fff27a', 4.6))),
    sacola(c, a, b, z) {
      return tubo('M-10-40C-10-58 10-58 10-40', '#fff', 3) + solido(c, 'M-21-42H21L25-3Q25 0 21 0H-21Q-25 0-25-3Z', c.lin([a, b, z]), { x: [6, -3, z], e: 6, m: cheio('M-26-26H26V-14H-26Z', '#fff', 0.85) }) + gota(-14, -35, -10, 0.5);
    },
    malaAberta(c) { // tampa entreaberta com dobradiça à esquerda; o que sai fica entre as duas
      const v = ['#a6f26a', '#37b85a', '#0f7a52'], o = { s: '#064a3c', so: 0.38, e: 6 };
      return {
        tampa: em(-39, -42, -26, 1, anima('tampa', solido(c, caixa(0, -20, 80, 21, 8), c.lin(v), Object.assign({ m: traco('M18-22V4M62-22V4', '#ffc02e', 6) }, o)) + tubo('M32-21V-27H48V-21', '#ffe06a', 3.4) + gota(12, -13, -8, 0.5))),
        base: solido(c, 'M-34-46Q-24-54-14-47Q-6-55 4-48Q16-56 24-48Q34-50 36-42V-30H-34Z', '#ff5c93', { e: 4, m: cheio('M-12-60H8V-30H-12Z', '#ffd63b') + cheio('M18-60H40V-30H18Z', '#4fc8ff') }) +
          solido(c, caixa(-41, -41, 82, 41, 9), c.lin(v), Object.assign({ x: [6, -2, '#0a5a48'], m: traco('M-22-44V4M22-44V4', '#ffc02e', 7) + traco('M-19-44V4M25-44V4', '#c8640c', 1.8) }, o)) + gota(-32, -31, -40, 0.55)
      };
    },
    balao(c) { // o balão de fala clandestino; a ponta da fala fica em 0,0
      return solido(c, 'M-22-55H22Q37-55 37-41V-31Q37-17 22-17H-4L-20 4L-19-17H-22Q-37-17-37-31V-41Q-37-55-22-55Z', c.lin(['#fff', '#fffdf2', '#ffdf9a'], 0.3, 1), { e: 5, s: '#c8641c' }) +
        anima('olha', olho(-9, -38, 8, 3, 0.8) + olho(12, -38, 8, 3, 0.8)) + traco('M-20-47L-8-51M12-51L23-47', T, 3) + traco('M-1-24.5Q5-21.5 10-26', T, 3) + cheio(elip(-22, -29, 4.4, 2.8) + elip(25, -29, 4.4, 2.8), '#ff5c93', 0.7);
    },
    cao(c) { // fiscal da alfândega, farejando para a esquerda
      const orelha = c.lin(['#b0653a', '#6d2f1c', '#3f150f']);
      return solido(c, 'M22-22C38-24 44-4 40 16C38 27 26 27 24 16C22 4 18-8 22-22Z', orelha, { e: 5 }) +
        solido(c, 'M0-32C22-32 31-16 29 2C29 20 18 31 0 31C-18 31-29 20-29 2C-31-16-22-32 0-32Z', c.rad(['#ffd79a', '#eda052', '#b8622a']), { e: 7, s: '#6a200c', so: 0.36, m: cheio(elip(15, -8, 13, 14), '#a8562a') }) +
        solido(c, 'M-22-22C-36-26-45-8-42 12C-40 24-29 24-26 14C-23 4-18-8-22-22Z', orelha, { e: 5 }) +
        olho(-13, -8, 8, -3, 2.5) + olho(12, -8, 8, -3, 2.5) + peca('M-22-9Q-14-19-4-10ZM3-10Q12-19 21-9Z', '#d8853c', 3) +
        solido(c, 'M-4 0C10 0 20 8 18 18C16 29 4 31-6 31C-18 31-28 27-28 16C-28 7-18 0-4 0Z', c.rad(['#fff', '#fff0d0', '#e8bb86']), { e: 5, s: '#8a3a1c' }) + traco('M-9 13V20Q-14 26-20 23M-9 20Q-3 27 4 23', T, 3) +
        em(-10, 6, 0, 1, anima('fareja', solido(c, 'M-11-4Q0-10 11-4Q12 5 0 9Q-12 5-11-4Z', c.lin(['#6a4a9a', '#2a1648', T]), { e: 3, w: 3 }) + '<ellipse cx="-4" cy="-2.5" rx="3.6" ry="1.9" fill="#fff"/>')) +
        solido(c, 'M-25-24C-34-46-14-50 0-50C16-50 34-46 25-24Z', c.lin(['#5fd0c8', '#1a8f98', '#0a5068']), { e: 5, s: '#042c44' }) + solido(c, 'M-28-27Q0-37 28-27Q29-21 24-20Q0-28-26-19Q-32-21-28-27Z', c.lin(['#3a2a78', T]), { e: 3, l: 0.5 }) + peca('M0-47L8-44V-38Q7-33 0-30Q-7-33-8-38V-44Z', c.lin(['#fff6a8', '#ffc02e', '#e08a14']), 2.6);
    },
    mala(c, rodas) { // fechada, 96 x 66
      const v = ['#a6f26a', '#37b85a', '#0f7a52'];
      return tubo('M-14-66V-78H14V-66', '#ffe06a', 4, '#fff') + (rodas ? [-30, 30].map((x) => em(x, 3, 0, 1, anima('roda', peca(bolinha(0, 0, 7), '#5a4590', 3.2) + traco('M-3 0H3', '#fff', 2.4)))).join('') : '') +
        solido(c, caixa(-48, -66, 96, 66, 11), c.lin(v), { x: [7, -3, '#0a5a48'], s: '#064a3c', so: 0.38, e: 7, m: traco('M-26-70V4M26-70V4', '#ffc02e', 8) + traco('M-22.5-70V4M29.5-70V4', '#c8640c', 2) }) +
        em(-4, -40, -10, 1, peca(caixa(-11, -8, 22, 16, 4), '#4fc8ff', 2.8) + cheio('M-8 5L-2-3L2 2L5-1L9 5Z', '#fff')) + peca(bolinha(8, -20, 7), '#ff5c93', 2.8) + gota(-37, -54, -40, 0.65);
    },
    prendedor(c) { // prendedor de roupa em pé, boca para cima
      const h = 'M1-88Q13-91 14-80L13-66Q8-62 13-57L12-40L22-6Q23 0 17 0H13Q9 0 8-4L1-36Z', o = { s: '#6a200c', so: 0.34, e: 4 }, m = c.lin(['#ffe9b4', '#f5b85e', '#c0763a']);
      return solido(c, h, m, o) + '<g transform="scale(-1 1)">' + solido(c, h, m, o) + '</g>' + traco('M-14-42H14', T, 10) + traco('M-14-42H14', '#cfc6f2', 4.4) + peca(bolinha(0, -42, 9), c.lin(['#fff', '#a79fd0'])) + traco(bolinha(0, -42, 3.4), T, 2.4);
    },
    cadeado(c) {
      return tubo('M-13-36V-50C-13-68 13-68 13-50V-36', '#d8d0f5', 6, '#fff') + solido(c, caixa(-24, -40, 48, 40, 10), c.lin(['#ff9ac0', '#ff4f8b', '#b8126e']), { x: [5, -2, '#7a0b56'], e: 6, s: '#7a0b46' }) + cheio('M0-28a6 6 0 0 1 3 11l2 8h-10l2-8a6 6 0 0 1 3-11Z', T) + gota(-14, -32, -20, 0.55);
    },
    lampada(c) {
      return anima('luz', traco('M0-32V-40M-20-24L-26-30M20-24L26-30M-28-4H-36M28-4H36', '#ffb01c', 4.4)) + peca(caixa(-8, 12, 16, 13, 4), c.lin(['#fff', '#a79fd0'])) + traco('M-7 18.5H7', T, 2.4) +
        solido(c, 'M0-24C15-24 22-13 20-2C19 6 11 8 10 15H-10C-11 8-19 6-20-2C-22-13-15-24 0-24Z', c.rad(['#fffde0', '#ffe03a', '#ff9f1c']), { e: 5, s: '#c8500c' }) + traco('M-5 13L-7 0L0 5L7 0L5 13', '#e8761a', 2.6) + gota(-9, -12, -42, 0.6);
    },
    carimbador(c) {
      return solido(c, 'M-6-26C-6-34-14-36-14-46C-14-64 14-64 14-46C14-36 6-34 6-26L9-12H-9Z', c.lin(['#ffc08a', '#d9743a', '#8a2f1c']), { e: 5, s: '#4a120c' }) + solido(c, caixa(-24, -16, 48, 12, 4), c.lin(['#ffe06a', '#ff9a1c']), { e: 3 }) + peca(caixa(-21, -5, 42, 6, 2), '#f0344e', 3) + gota(-6, -50, -40, 0.6);
    },
    lanterna(c) { // aponta para a esquerda; o facho é da cena
      return solido(c, caixa(-4, -7, 38, 14, 5), c.lin(['#ff9a6a', '#e8304a', '#8a0a3c'], 0, 1), { e: 3 }) + solido(c, 'M-20-13L-3-8V8L-20 13Z', c.lin(['#fff', '#b9aee6', '#6a58b0'], 0, 1), { e: 3 }) + peca(elip(-20, 0, 4.5, 13), '#fffbd0', 3.4) + peca(caixa(8, -10, 9, 5, 2), '#ffd63b', 2.4);
    },
    passaporte(c) {
      return solido(c, caixa(-19, -52, 38, 52, 5), c.lin(['#4f8cff', '#2a4fd0', '#1a2a8a']), { x: [5, -2, '#fff3d4'], e: 5 }) + '<g stroke="#ffd63b" stroke-width="2.6"><path d="' + bolinha(0, -30, 10) + elip(0, -30, 4, 10) + 'M-10-30H10M-9-11H9"/></g>';
    },
    selo(c, r) { // selo de aprovado
      let d = '';
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, q = i % 2 ? r * 0.86 : r; d += (i ? 'L' : 'M') + n(Math.cos(a) * q) + ' ' + n(Math.sin(a) * q); }
      return solido(c, d + 'Z', c.lin(['#d9ff7a', '#4fcf4a', '#128a4c']), { x: [3, 4, '#0a5a3c'], e: 5, s: '#064a3c' }) + traco(bolinha(0, 0, r * 0.66), '#fff', 2.2, 0.7) + traco('M' + n(-r * 0.36) + ' ' + n(r * 0.04) + 'L' + n(-r * 0.08) + ' ' + n(r * 0.32) + 'L' + n(r * 0.4) + ' ' + n(-r * 0.3), T, r * 0.42) + traco('M' + n(-r * 0.36) + ' ' + n(r * 0.04) + 'L' + n(-r * 0.08) + ' ' + n(r * 0.32) + 'L' + n(r * 0.4) + ' ' + n(-r * 0.3), '#fff', r * 0.22);
    },
    // pregador preso na corda: a boca morde em 0,0 e as pernas abrem para cima
    pregador(c, cores) {
      const v = cores || ['#ffeaa0', '#ffb93c', '#d9701a'], perna = 'M.5 11V-9L7-32Q8.5-37 13-35.5L15-35Q19-33.5 17.5-29L10.5-8V1Q8 4 10.5 7V9Q10 13 6 13H3Q.5 13 .5 11Z';
      return c.reusa('preg' + v[1], () => { const l = solido(c, perna, c.lin(v), { s: '#8a3a06', e: 2.6, w: 3.6 }); return '<g transform="scale(-1 1)">' + l + '</g>' + l + peca(bolinha(0, -10, 6), c.lin(['#fff', '#b9aee6']), 3.4) + cheio(bolinha(0, -10, 1.9), T); });
    },
    /* roupas do varal: origem no meio da borda de cima, que fica na corda */
    meia(c) { // de bebê, olhando com medo para as grandes
      return solido(c, 'M10-2H-10V17Q-11 21-16 22.5Q-22 25-20 31Q-18 36-10 36H0Q10 36 10 26Z', c.lin(['#ffa6cd', '#ff4f8b', '#c4186a']), { e: 3.5, s: '#6a0640', w: 3.4, m: cheio('M-14-6H14V4.5H-14Z', '#fff') + cheio('M-14 18L-6 40H-28V18Z', '#ffd63b') }) +
        olho(-4.2, 13, 5.4, 1.8, -0.8, 2.5) + olho(6.4, 13, 5.4, 1.8, -0.8, 2.5) + peca(elip(2, 25, 3, 3.6), '#7d0f3c', 2.4);
    },
    camiseta(c) { // no meio da fila, sorrindo
      return solido(c, 'M-15-2Q0 7 15-2L32 8L24 23L17 19V54Q0 58-17 54V19L-24 23L-32 8Z', c.lin(['#fff27a', '#ffc21f', '#f08a12']), { e: 5, s: '#8a3206', m: cheio('M-20 41H20V48H-20Z', '#ff6a3d') + traco('M-15-2Q0 7 15-2', '#ff6a3d', 7) + cheio('M-36 14L-22 26L-18 22L-32 8ZM36 14L22 26L18 22L32 8Z', '#ff6a3d') }) +
        olho(-7, 18, 6.8, 2.2, 0, 2.8) + olho(7.4, 18, 6.8, 2.2, 0, 2.8) + peca('M-8.5 28.5Q0 30.5 8.5 28.5Q7.5 37.5 0 37.5Q-7.5 37.5-8.5 28.5Z', '#7d0f3c', 2.8) + cheio(elip(-13, 28, 2.6, 1.8) + elip(13, 28, 2.6, 1.8), '#ff5c93', 0.8);
    },
    samba(c) { // cueca samba-canção gigante, às gargalhadas
      const coracao = (x, y, z, g) => '<path d="M0 4C-8-2-5-8 0-4C5-8 8-2 0 4Z" fill="#ff4f8b" transform="translate(' + x + ' ' + y + ') rotate(' + g + ') scale(' + z + ')"/>';
      return solido(c, 'M-26 2Q0 6 26 2Q28 42 33 80Q18 87 4 83L0 62L-4 83Q-18 87-33 80Q-28 42-26 2Z', c.lin(['#fff', '#e4f3ff', '#8fc4ff']), { e: 6, s: '#1c4fc8', w: 4, m: coracao(-20, 55, 1.2, -14) + coracao(20, 57, 1.2, 14) + coracao(-15, 71, 1.35, 10) + coracao(17, 72, 1.35, -12) + coracao(0, 56, 0.9, 0) + traco('M-34 79Q-18 86-3 82M34 79Q18 86 3 82', '#2f8bff', 7) }) +
        solido(c, 'M-27-4Q0 1 27-4L28 8Q0 13-28 8Z', c.lin(['#6ab8ff', '#2f7bff', '#1c3cae']), { e: 3, w: 4 }) +
        olho(-10.5, 22, 9.2, -3, 1.4) + olho(10.5, 22, 9.2, -3, 1.4) + peca('M-15 34.5Q0 38 15 34.5Q14 49 0 49Q-14 49-15 34.5Z', '#7d0f3c', 3.2) + cheio('M-8 45Q0 38.5 8 45Q0 49-8 45Z', '#ff5478') + traco('M-10.5 37.6Q0 39.6 10.5 37.6', '#fff', 2.8);
    },
    // roupa que balança presa na corda; pregadores em [x, y, giro, escala]
    pendurada: (c, x, y, giro, s, roupa, pregs, atraso) => em(x, y, giro, s, anima('balanca', roupa, atraso)) + pregs.map((p) => em(p[0], p[1], p[2], p[3], O.pregador(c))).join(''),
    capim: (x, y, s, cor) => em(x, y, 0, s, cheio('M-13 2Q-15-6-20-10Q-10-10-7-4Q-7-14-3-20Q3-13 3-4Q7-11 15-13Q10-6 11 2Z', cor) + traco('M-13 2Q-15-6-20-10Q-10-10-7-4Q-7-14-3-20Q3-13 3-4Q7-11 15-13Q10-6 11 2', T, 3.2))
  };
  const mao = (c, x, y, a, b) => em(x, y, 0, 1, solido(c, 'M-8 7C-14 2-12-7-5-8C0-12 9-9 9-3C13 2 9 10 2 10C-2 11-6 10-8 7Z', c.lin([a, b]), { e: 3, w: 3.2 }) + traco('M1-3L7-1M1 2L7 3', T, 2.2));
  const braco = (d) => tubo(d, '#c062f5', 6.5, '#fbdcff');
  const pensa = (c, d) => solido(c, d, c.lin(['#fff', '#fff', '#c9e8ff']), { e: 5, s: '#2f6bb8' });

  /* ---------- cartazes: o que importa fica entre y = 28 e y = 95 ---------- */

  const CARTAZ = {
    // duelo de cata-ventos quase iguais, no grito
    camelos: (c) => fundo(c, 'raios', '#ff8142', '#ffc06a', '#d8381c', 80, 62) +
      em(28, 78, -4, 0.94, anima('grita', O.sapo(c))) + em(131, 80, 4, 0.94, anima('grita', O.polvo(c), 2)) +
      em(80, 98, 0, 1, anima('duelo', tubo('M-17 14L15-48', '#fff', 3) + mao(c, -10, 0, '#b6f56a', '#2fa04a') + em(15, -45, 8, 0.8, O.catavento(c, '#ffd63b', '#ff3f80')))) +
      em(80, 98, 0, 1, anima('duelo', tubo('M17 14L-15-48', '#fff', 3) + braco('M34 20C26 14 20 8 14 2C8-4 2 0 4 5C6 9 12 8 13 4') + em(-15, -45, -8, 0.8, O.catavento(c, '#ffd63b', '#2f8bff', 1)), 2)) +
      em(80, -8, 0, 1, O.toldo(c, 184, 27, 8, 1, ['#ff6a5c', '#e01e48'], ['#fff', '#ffe6cf'])) + chao(c, 119, '#ff9a5c', '#ff7a3a'),
    bico: (c) => fundo(c, 'aneis', '#2accdf', '#9af4f2', '#0f86c4', 74, 58) +
      em(7, 21, 0, 0.47, zeCorpo(c)) + '<g transform="translate(-2 20) rotate(-7 74 50) scale(.49)">' + anima('segura', zeCabeca(c)) + '</g>' + suor(c, 145, 42, 0.8, 1) + suor(c, 14, 52, 0.66) + chao(c, 122, '#4cdbe6', '#22bfd6'),
    contrabando(c) {
      const m = O.malaAberta(c);
      return fundo(c, 'raios', '#b288ff', '#dcc2ff', '#6a35d0', 78, 58) + chao(c, 119, '#bf9bff', '#a678fa') + chaoSombra(70, 118, 62, 6, '#4a1ca8') +
        em(122, 82, 5, 1.02, O.cao(c)) + em(54, 117, 0, 1, m.tampa + m.base + em(17, -24, 7, 0.9, anima('espia', O.balao(c))));
    },
    // da meia de bebê à samba-canção gigante, na mesma corda
    varal: (c) => fundo(c, 'raios', '#7ddf52', '#d2f98a', '#1f9e5a', 84, 60) + chao(c, 122, '#6fd64a', '#58c840') + chaoSombra(104, 126, 34, 4.5, '#1c7a3c') +
      anima('vento', traco('M24 84H48Q56 84 56 77Q56 71 50 72M20 94H60M34 104H52Q58 104 58 109', '#fff', 3.4, 0.8)) + tubo('M-8 20Q80 42 168 18', '#fff', 3) +
      O.pendurada(c, 66, 31, 2, 0.94, O.camiseta(c), [], 2) + O.pendurada(c, 40.5, 29, 3, 1, O.meia(c), [[40, 28, -5, 0.56]], 1) +
      O.pendurada(c, 106.5, 28.5, -2, 0.94, O.samba(c), [[60, 30, 0, 0.56], [84, 30, -4, 0.62], [126, 26.5, 5, 0.62]])
  };

  /* ---------- cenas: tudo apoiado em y = 194 ---------- */

  const CENA = {
    camelos: (c) => chaoSombra(180, 194, 168, 6) + tubo('M60 190V40M300 190V40', '#c8784a', 6, '#ffd98a') +
      em(116, 104, -3, 1.12, anima('grita', O.sapo(c, 1))) + em(258, 106, 3, 1.08, anima('grita', O.polvo(c), 2)) +
      em(180, 8, 0, 1, O.toldo(c, 284, 36, 10, 0.86, ['#ff6a5c', '#e01e48'], ['#fff', '#ffe6cf'])) +
      solido(c, caixa(48, 146, 264, 46, 6), c.lin(['#ffc06a', '#e8763a', '#a8421c'], 0.3, 1), { e: 7, s: '#6a1a0c' }) + em(180, 144, 0, 1, O.toldo(c, 272, 14, 12, 1, ['#3fe0cc', '#12a0a6'], ['#fff6a8', '#ffc02e'])) +
      em(166, 122, -6, 0.86, O.megafone(c)) + mao(c, 162, 134, '#b6f56a', '#2fa04a') + O.berro(210, 106, 0.55, -6) + braco('M292 140C304 132 314 140 308 150C303 157 294 153 297 147M222 144C214 134 224 126 232 132') +
      em(33, 194, -4, 0.96, em(-8, -76, -6, 0.86, tubo('M0 0L6 40', '#fff', 3) + O.catavento(c, '#ffd63b', '#ff3f80')) + O.sacola(c, '#8fe0ff', '#2f9dff', '#1c4fc8')) +
      em(324, 194, 4, 0.96, em(6, -76, 6, 0.86, tubo('M0 0L-6 40', '#fff', 3) + O.catavento(c, '#ffd63b', '#2f8bff', 1)) + O.sacola(c, '#ff9ac8', '#ff4f8b', '#a8145c')),
    bico: (c) => chaoSombra(180, 194, 165, 6) + em(90, -4, 0, 1.25, em(4, 14, 0, 0.5, zeCorpo(c)) + '<g transform="translate(-6 14) rotate(-7 74 50) scale(.52)">' + anima('segura', zeCabeca(c)) + '</g>') +
      em(52, 54, 0, 1, anima('flutua', pensa(c, 'M-28 28C-44 28-48 8-36 0C-46-18-26-36-10-30C0-46 28-42 30-26C46-24 48-2 38 6C42 22 24 34 12 28C2 38-18 38-28 28Z') + em(0, 2, 0, 0.82, O.lampada(c)))) + peca(bolinha(96, 86, 5.5) + bolinha(107, 78, 3), '#fff', 3) +
      solido(c, 'M76 150H284L294 194H66Z', c.lin(['#8f6cf0', '#5a34c0', '#321878'], 0.3, 1), { e: 7 }) + solido(c, caixa(66, 142, 228, 14, 6), c.lin(['#ffe06a', '#ff9a1c'], 0, 1), { e: 3 }) +
      em(95, 12, 0, 0.625, zeMedalha(c)) +
      em(97, 142, 0, 0.95, peca('M-19 0Q-19-7-12-7H12Q19-7 19 0Z', '#33265a') + solido(c, 'M-13-7C-13-24 13-24 13-7Z', c.rad(['#ff9a9a', '#f0344e', '#a80a3c']), { e: 4 })) +
      em(324, 194, 9, 1.05, O.prendedor(c)) + em(36, 194, -6, 0.98, O.cadeado(c)),
    contrabando: (c) => chaoSombra(180, 194, 165, 6) + em(286, 101, 3, 1.22, O.cao(c)) +
      solido(c, caixa(20, 152, 320, 40, 14), c.lin(['#8a6ce0', '#4b2f9e', '#2a1560'], 0, 1), { e: 6 }) + peca(caixa(14, 146, 332, 11, 5), '#33265a') + tracejo('M24 151H338', '#a48be8', 2.6, '10 14') + [50, 102, 154, 206, 258, 310].map((x) => em(x, 175, 0, 1, anima('roda', c.reusa('rolete', () => peca(bolinha(0, 0, 9), c.lin(['#fff', '#a79fd0']), 3) + traco('M-4 0H4', T, 2.4))))).join('') +
      // o fundo falso corre para fora da mala com o balão dentro
      em(166, 146, 0, 1.12, em(-60, 0, 0, 1, anima('gaveta', peca('M-38-26H40V-8H-38Z', '#5a2418') + em(-16, -22, -8, 1, anima('espia', O.balao(c))) + solido(c, caixa(-42, -17, 90, 17, 4), c.lin(['#ffc08a', '#d9743a', '#8a2f1c'], 0.2, 1), { e: 4, s: '#4a120c' }) + peca(bolinha(-22, -8.5, 3.4), '#ffe06a', 2.6))) + O.mala(c) + traco('M-46-20H46', T, 3) + traco('M-44-17.6H44', '#fff', 1.6, 0.5)) +
      anima('luz', cheio('M214 116L108 72V145H190L214 136Z', c.lin([['#fff6a0', 0, 0], ['#fff6a0', 1, 0.75]], 1, 0))) + em(236, 126, 0, 1.05, O.lanterna(c)) + mao(c, 256, 130, '#ffd79a', '#c87832') +
      em(328, 147, 5, 0.86, O.carimbador(c)) + em(27, 147, -6, 0.72, O.passaporte(c)),
    // quintal: o Zé segura a menor e acabou preso no varal pelo topete
    varal: (c) => tubo('M22 184V26M340 184V22', '#c8784a', 7, '#ffd98a') + tubo('M8 34H36M326 30H354', '#c8784a', 6, '#ffd98a') +
      solido(c, 'M16 194C2 194 4 183 24 183Q100 175 180 176Q260 175 336 183C356 183 358 194 344 194Z', c.lin(['#b8f266', '#3fb84a', '#127a48'], 0, 1), { e: 3.5, s: '#0b4a3c' }) +
      chaoSombra(290, 185, 46, 3.6, '#0f6a3c') + chaoSombra(84, 188, 50, 4, '#0f6a3c') + O.capim(30, 186, 0.8, '#58cc46') + O.capim(218, 184, 0.7, '#58cc46') + O.capim(338, 186, 0.9, '#58cc46') +
      tubo('M22 36Q190 62 340 32', '#fff', 3.4) +
      O.pendurada(c, 221, 49, 0, 1.12, O.camiseta(c), [[204, 48, -3, 0.72]], 2) +
      O.pendurada(c, 285, 45, -3, 1.42, O.samba(c), [[246, 47, -5, 0.8], [317, 40, 4, 0.8]]) +
      em(28, 40, 0, 0.55, zeCorpo(c)) + em(185, 143, 5, 1.2, anima('balanca', O.meia(c), 1)) +
      solido(c, 'M114 152C128 144 146 143 160 138C168 133 179 136 177 143C182 145 181 151 174 152C176 158 168 161 162 158C148 170 130 179 116 176C102 173 102 158 114 152Z', asa(c), { e: 4 }) +
      '<g transform="translate(24 40) rotate(-6 64 50) scale(.57)">' + zeCabeca(c, 1) + '</g>' + em(83, 50, -6, 0.8, O.pregador(c))
  };

  const PECA = {
    carimbo: [220, 150, (c) => em(108, 73, -11, 1, anima('carimba', solido(c, caixa(-92, -46, 184, 92, 16), c.lin(['#ff8a7a', '#f0344e', '#b80f3c']), { x: [4, 8, '#7a0b2e'], s: '#6a0630', e: 8, w: 4.6 }) + traco(caixa(-80, -34, 160, 68, 9), '#fff3d4', 4.6) +
      '<g fill="#fff3d4">' + [-56, 56].map((x) => em(x, 0, 0, 1.15, '<path d="M0-13L3.8-4.5L13-3.7L6 2.3L8.2 11.5L0 6.6L-8.2 11.5L-6 2.3L-13-3.7L-3.8-4.5Z" stroke="#fff3d4" stroke-width="3"/>')).join('') + '</g>' +
      solido(c, 'M0-58Q16-48 36-49V-4C36 24 18 42 0 52C-18 42-36 24-36-4V-49Q-16-48 0-58Z', c.lin(['#fff', '#fff3d4', '#ffc98a']), { e: 7, s: '#a83a1c', w: 4.6 }) +
      // mão de pare
      '<g transform="translate(1 4)">' + ['#1b1030', '#f0344e'].map((k, i) => '<g stroke="' + k + '" stroke-width="' + (i ? 7 : 13) + '"><path d="M-12 6V-20M-4 4V-27M4 4V-26M12 6V-19M-20 2Q-19 10-12 16"/><path d="M-11 6H11V14Q9 22 0 22Q-9 22-11 14Z" fill="' + k + '"/></g>').join('') + '</g>' + gota(-76, -31, -34, 0.9)))],
    passou: [220, 160, (c) => chaoSombra(112, 146, 74, 7) + anima('vento', traco('M14 66H38M10 90H34M18 114H38', T, 9) + traco('M14 66H38M10 90H34M18 114H38', '#ffd63b', 4.4)) + em(112, 138, 0, 1, anima('anda', em(0, -4, 6, 1.32, O.mala(c, 1)))) + em(172, 50, 10, 1, anima('pulsa', O.selo(c, 33)))],
    megafone: [160, 130, (c) => em(50, 74, -10, 1.45, anima('grita', O.megafone(c))) + O.berro(126, 46, 1.05, -10, '#ffd63b')],
    prendedor: [42, 54, (c) => em(21, 38, 0, 1, O.pregador(c))]
  };

  /* ---------- API ---------- */

  const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const chave = (id) => tem(CORES, id) ? id : 'camelos';
  function monta(desenha, classe, w, h, encaixe) {
    const c = caneta(), m = desenha(c);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="' + classe + '" preserveAspectRatio="' + encaixe + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><defs>' + c.defs + '</defs>' + m + '</svg>';
  }

  PF.arteJogos = {
    cartaz(id) { const k = chave(id); return monta(CARTAZ[k], 'cartaz cartaz-jogo cartaz-' + k, 160, 160, 'xMidYMid slice'); },
    cena(id) { const k = chave(id); return monta(CENA[k], 'cena-jogo cena-' + k, 360, 200, 'xMidYMax meet'); },
    cor: (id) => CORES[chave(id)],
    peca(nome) { const k = tem(PECA, nome) ? nome : 'megafone', p = PECA[k]; return monta(p[2], 'peca-jogo peca-' + k, p[0], p[1], 'xMidYMid meet'); }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PF.arteJogos;
})(typeof globalThis !== 'undefined' ? globalThis : this);
