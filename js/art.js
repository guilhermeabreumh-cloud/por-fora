/* Por Fora: desenhos em SVG inline, acabamento de brinquedo de vinil.
   Script clássico, sem DOM: só devolve strings. As animações ficam em css/arte.css.

   Luz sempre do alto à esquerda. Cada volume V() empilha, dentro do recorte da própria forma:
   luz de borda, sombra de forma e a cor iluminada, cada camada deslocada para o alto. */
(function (g) {
  const PF = (g.PF = g.PF || {});

  const T = '#150b28'; // tinta do contorno
  const PAPEL = '#fff6e0';
  const PENA = '#4d36a8';
  const ASA = '#6248c8';
  const MANGA = '#ffbe2e';
  const LARANJA = '#ff8a3d';
  const ROSA = '#ff5c93';
  const TURQUESA = '#19c2b1';
  const LIMA = '#b7e34b';
  const BOCA = '#7d0f3c';

  let serie = 0;

  /* ---------- Cor ---------- */

  function hsl(cor) {
    const n = parseInt(cor.slice(1), 16), r = (n >> 16) / 255, v = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, v, b), min = Math.min(r, v, b), d = max - min, l = (max + min) / 2;
    const h = !d ? 0 : max === r ? ((v - b) / d + 6) % 6 : max === v ? (b - r) / d + 2 : (r - v) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  }
  function hex(h, s, l) {
    const a = s * Math.min(l, 1 - l);
    return '#' + [0, 8, 4].map((n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
    }).join('');
  }
  // gira o matiz pelo caminho mais curto: sombra puxa para o roxo, luz puxa para o amarelo
  const gira = (h, alvo, q) => {
    const d = ((alvo - h + 540) % 360) - 180;
    return (h + Math.sign(d) * Math.min(Math.abs(d), q) + 360) % 360;
  };
  function sombra(cor, t) {
    const [h, s, l] = hsl(cor);
    if (l > 0.88) return hex(262, 0.6, l - 0.17 * t);
    return hex(gira(h, 265, 14 * t), Math.min(1, s * 1.06), l * (1 - 0.32 * t));
  }
  function luz(cor, t) {
    const [h, s, l] = hsl(cor);
    return hex(gira(h, 55, 9 * t), Math.min(1, s * 1.05), l + (1 - l) * 0.42 * t);
  }

  const mistura = (a, b, t) => '#' + [16, 8, 0].map((k) => Math.round(((parseInt(a.slice(1), 16) >> k) & 255) * (1 - t) + ((parseInt(b.slice(1), 16) >> k) & 255) * t).toString(16).padStart(2, '0')).join('');

  /* ---------- Peças de volume ---------- */

  // Estado do desenho em andamento: ids únicos por chamada e gradientes sem repetição.
  let q;
  function svg(caixa, classe, desenha, rotulo) {
    q = { id: 'pf' + (++serie).toString(36), n: 0, defs: '', cores: {} };
    const miolo = desenha();
    const acesso = rotulo ? 'role="img" aria-label="' + rotulo + '"' : 'aria-hidden="true"';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + caixa + '" class="' + classe + '" ' +
      acesso + ' focusable="false">' + (q.defs && '<defs>' + q.defs + '</defs>') + miolo + '</svg>';
  }
  const novo = () => q.id + '-' + (q.n++).toString(36);

  // tinta iluminada de uma cor (gradiente radial criado uma vez por desenho)
  function tom(cor) {
    if (!q.cores[cor]) {
      const id = (q.cores[cor] = novo());
      q.defs += '<radialGradient id="' + id + '" cx=".34" cy=".22" r=".86"><stop stop-color="' + luz(cor, 1) + '"/><stop offset=".42" stop-color="' + cor +
        '"/><stop offset="1" stop-color="' + sombra(cor, 0.62) + '"/></radialGradient>';
    }
    return 'url(#' + q.cores[cor] + ')';
  }
  // gradiente vertical livre: paradas [posição, cor, opacidade]
  function faixa(paradas, eixo) {
    const id = novo();
    q.defs += '<linearGradient id="' + id + '" ' + (eixo || 'x2="0" y2="1"') + '>' + paradas.map((p) =>
      '<stop offset="' + p[0] + '" stop-color="' + p[1] + '"' + (p[2] == null ? '' : ' stop-opacity="' + p[2] + '"') + '/>').join('') + '</linearGradient>';
    return 'url(#' + id + ')';
  }
  function recorte(d) {
    const id = novo();
    q.defs += '<clipPath id="' + id + '"><path id="' + id + 'f" d="' + d + '"/></clipPath>';
    return id;
  }

  /* V: forma com volume. o.s = quanto a sombra entra, o.b = largura da luz de borda,
     o.w = contorno, o.in = manchas presas dentro da forma, o.cor2, o.borda e o.fill trocam os tons. */
  function V(cor, d, o) {
    o = o || {};
    const id = recorte(d), s = o.s == null ? 6 : o.s, b = o.b == null ? 3 : o.b, w = o.w || 4;
    const u = (k, attrs) => '<use href="#' + id + 'f"' + (k ? ' x="' + -(+(k * 0.75).toFixed(1)) + '" y="' + -k + '"' : '') + ' ' + attrs + '/>';
    return '<g clip-path="url(#' + id + ')">' +
      u(0, 'fill="' + (o.borda || luz(cor, 0.25)) + '"') +
      u(b, 'fill="' + (o.cor2 || sombra(cor, 1)) + '"') +
      u(b + s, 'fill="' + (o.fill || tom(cor)) + '"') + (o.in || '') + '</g>' +
      u(0, 'fill="none" stroke="' + T + '" stroke-width="' + w + '" stroke-linejoin="round"');
  }
  const aro = (x, y, r, ry) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + (ry || r) + ' 0 1 1 ' + 2 * r + ' 0a' + r + ' ' + (ry || r) + ' 0 1 1 ' + -2 * r + ' 0Z';

  const m = (cor, d, op) => '<path d="' + d + '" fill="' + cor + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const li = (d, w, cor) => '<path d="' + d + '" fill="none" stroke="' + (cor || T) + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const bo = (x, y, r, cor, op) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (cor || T) + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  const el = (x, y, rx, ry, cor, giro, op) => '<ellipse rx="' + rx + '" ry="' + ry + '" transform="translate(' + x + ' ' + y + ')' + (giro ? ' rotate(' + giro + ')' : '') +
    '" fill="' + cor + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  // brilho em gota: traço gordo e um pingo na ponta de baixo
  function gota(x, y, r, giro, op) {
    const a = ((giro == null ? -38 : giro) * Math.PI) / 180;
    return el(x, y, r, +(r * 0.46).toFixed(1), '#fff', giro == null ? -38 : giro, op || 0.9) +
      bo(+(x - Math.cos(a) * r * 1.62).toFixed(1), +(y - Math.sin(a) * r * 1.62).toFixed(1), +(r * 0.27).toFixed(1), '#fff', op || 0.9);
  }
  // Grupo animado com pivô em (x, y): a animação gira em torno da origem local, sem depender
  // da caixa do desenho (que os recortes deixariam maior do que parece).
  const pivo = (x, y, classe, miolo) => '<g transform="translate(' + x + ' ' + y + ')"><g class="' + classe + '"><g transform="translate(' + -x + ' ' + -y + ')">' + miolo + '</g></g></g>';

  /* ---------- Óculos (Zé Migué e o O do logo) ---------- */

  function lente(cx, cy, w, h) {
    const x = cx - w / 2, y = cy - h / 2, r = (v) => +v.toFixed(1);
    const d = 'M' + r(x) + ' ' + r(y) + 'Q' + cx + ' ' + r(y - 4) + ' ' + r(x + w) + ' ' + r(y) + 'C' + r(x + w + 1) + ' ' + r(y + h * 0.7) + ' ' + r(x + w * 0.8) + ' ' + r(y + h) + ' ' + cx + ' ' + r(y + h) +
      'C' + r(x + w * 0.2) + ' ' + r(y + h) + ' ' + r(x - 1) + ' ' + r(y + h * 0.7) + ' ' + r(x) + ' ' + r(y) + 'Z';
    const id = recorte(d), u = (a, k) => '<use href="#' + id + 'f"' + (k || '') + ' ' + a + ' stroke-linejoin="round"/>';
    return u('stroke="' + T + '" stroke-width="20"') +
      u('stroke="#c21f68" fill="none" stroke-width="11"') +
      u('stroke="' + ROSA + '" fill="none" stroke-width="7.5"', ' x="-1" y="-1.5"') +
      u('stroke="#ffc2d8" fill="none" stroke-width="2"', ' x="-2.2" y="-3"') +
      u('fill="' + (q.lente = q.lente || faixa([[0, '#6b45d8'], [0.45, '#2a1660'], [1, '#0c0518']])) + '" stroke="' + T + '" stroke-width="3"') +
      '<g clip-path="url(#' + id + ')">' +
      el(r(cx + w * 0.16), r(cy + h * 0.5), r(w * 0.42), r(h * 0.24), '#ff5cc8', -8, 0.55) +
      '<path d="M' + r(x + w * 0.3) + ' ' + r(y - 6) + 'h' + r(w * 0.24) + 'l' + r(-w * 0.34) + ' ' + r(h + 8) + 'h' + r(-w * 0.24) + 'Z" fill="#fff" opacity=".92"/>' +
      '<path d="M' + r(x + w * 0.66) + ' ' + r(y - 6) + 'h' + r(w * 0.09) + 'l' + r(-w * 0.34) + ' ' + r(h + 8) + 'h' + r(-w * 0.09) + 'Z" fill="#fff" opacity=".92"/></g>';
  }
  const haste = (d) => li(d, 19) + li(d, 10, '#c21f68') + '<g transform="translate(-1 -1.5)">' + li(d, 6, ROSA) + '</g>';

  /* ---------- Zé Migué ---------- */

  const Z = {
    corpo: 'M122 132C164 132 194 166 194 208C194 250 166 272 122 272C78 272 50 250 50 208C50 166 80 132 122 132Z',
    cabeca: 'M112 30C156 30 186 60 186 100C186 142 156 170 114 170C70 170 38 142 38 100C38 60 68 30 112 30Z',
    topete: 'M84 52C66 46 54 31 58 16C71 13 84 21 92 32C85 17 91 2 106 0C115 8 116 20 113 31C119 18 131 10 145 14C147 30 137 45 122 54Z',
    cauda: 'M74 218C48 218 22 230 9 248C3 260 13 270 26 264C21 277 34 285 46 277C50 288 64 287 70 277C84 266 96 252 98 236Z',
    cima: 'M142 82C152 48 200 36 240 50C284 66 304 106 294 154C292 163 283 164 278 156C268 141 252 135 234 133C202 129 172 134 148 134C133 121 134 98 142 82Z',
    baixo: 'M147 127C182 135 218 130 250 134C242 162 202 176 168 162C150 154 141 141 147 127Z'
  };
  const ASA_E = {
    quadril: 'M72 156C38 150 8 178 8 210C8 228 22 238 35 233C40 246 58 248 65 237C80 237 88 224 85 208C88 186 86 164 72 156Z',
    alto: 'M70 214C38 204 12 178 1 140C-3 125 10 116 20 125C10 106 13 89 26 88C36 87 41 97 43 110C44 95 55 88 64 95C74 104 71 118 76 134C86 150 100 176 96 198C93 213 82 218 70 214Z'
  };
  const ASA_D = {
    quadril: 'M172 158C208 156 236 184 235 214C234 232 218 240 205 233C192 242 176 234 174 220Z',
    alto: 'M160 190C196 204 226 204 246 184C254 173 268 178 266 191C278 182 292 189 288 202C299 206 297 222 284 225C262 244 208 252 164 232Z',
    psiu: 'M162 246C160 222 176 202 192 188C180 164 180 138 193 131C204 126 211 135 214 150C213 127 222 113 234 116C246 119 246 137 242 154C248 141 260 136 267 145C275 158 265 183 253 201C240 232 200 262 162 246Z'
  };
  const PE = 'M20 0V12C6 9 -5 18 -5 29C-5 33 -2 35 2 35H46C52 35 54 29 52 23C50 15 44 11 38 12V0Z';

  const olhoZe = (x, y, r, px, py, pr) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + tom('#ffffff') + '" stroke="' + T + '" stroke-width="6"/>' +
    bo(x + px, y + py, pr) + bo(x + px - pr * 0.3, y + py - pr * 0.4, +(pr * 0.38).toFixed(1), '#fff') + bo(x + px + pr * 0.35, y + py + pr * 0.4, +(pr * 0.18).toFixed(1), '#fff');

  const POSES = ['suspeito', 'vitoria', 'pego'];

  function mascote(pose) {
    const p = POSES.indexOf(pose) >= 0 ? pose : 'normal';
    const festa = p === 'vitoria', pego = p === 'pego', susp = p === 'suspeito', aberto = festa || pego;
    return svg('-4 -10 312 312', 'mascote mascote-' + p, () => {
      const W = { w: 7.5, s: 11, b: 6.5, borda: '#9a7dff' };
      const vol = (cor, d, mais) => V(cor, d, Object.assign({}, W, mais));
      const asaE = aberto ? ASA_E.alto : ASA_E.quadril, asaD = aberto ? ASA_D.alto : ASA_D.quadril;
      const escuro = (d, x, y, op) => '<path d="' + d + '" transform="translate(' + x + ' ' + y + ')" fill="#2c0f78" opacity="' + op + '"/>';

      const pes = [66, 128].map((x, i) => '<g transform="translate(' + x + ' 258)">' + V('#ff9a35', PE, { w: 7, s: 4, b: 4, borda: '#ffc07a', cor2: '#e8561c' }) +
        li('M14 34V27M32 34V27', 4.5) + el(12, 18, 7, 3, '#fff', -24, 0.85) + '</g>').join('');

      const penas = aberto ? '' : li('M35 232C31 226 30 220 32 214M65 236C60 231 58 225 59 219', 5);
      const asaEsq = pivo(74, 178, 'mz-asa-e', vol(ASA, asaE) + penas +
        (aberto ? li('M20 126C23 131 26 135 30 138M43 111C44 117 46 121 49 125', 5) + gota(24, 158, 9, 52, 0.75) : gota(30, 184, 10, -52, 0.8)));
      const asaDir = pivo(176, 200, 'mz-asa-d', vol(ASA, asaD) +
        (aberto ? li('M266 191C264 197 261 200 257 203M288 203C283 207 279 209 274 210', 5) + el(206, 212, 12, 3.6, '#fff', 4, 0.5) : ''));

      const corpo = vol(PENA, Z.corpo, {
        in: m('#ff8a2e', aro(140, 172, 56, 52)) + '<path d="' + aro(139, 168, 49, 46) + '" fill="' + tom(PAPEL) + '"/>' +
          escuro(Z.cabeca, 4, 14, 0.32) + escuro(asaE, 9, 9, 0.34) + el(92, 250, 34, 9, '#a48bff', 14, 0.3)
      });

      // corrente de bolinhas douradas (traço de pontos) e medalha
      const elo = 'M72 166C88 206 166 212 190 160';
      const conta = (w, cor, dx, dy) => '<path d="' + elo + '" transform="translate(' + (dx || 0) + ' ' + (dy || 0) + ')" fill="none" stroke="' + cor + '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="0 12.5"/>';
      const corrente = '<path d="' + elo + '" transform="translate(4 9)" fill="none" stroke="#0d0524" stroke-width="13" opacity=".3"/>' +
        conta(18, T) + conta(11, '#c96a00') + conta(9, MANGA, -0.8, -1.2) + conta(3.6, '#fffbe0', -2, -2.6);
      const medalha = pivo(134, 194, 'mz-medalha', el(140, 229, 25, 24, '#0d0524', 0, 0.32) + li('M134 196V204', 12) + li('M134 196V204', 5, MANGA) +
        V(MANGA, aro(134, 224, 24), {
          w: 7, s: 5, b: 5, borda: '#fff0a0', cor2: '#d96f00',
          in: '<circle cx="133" cy="223" r="16" fill="' + faixa([[0, '#e07b00'], [1, '#ffd65c']]) + '"/>'
        }) + '<g transform="translate(1.5 2)">' + li('M126 218C126 208 142 208 142 218C142 225 134 224 134 230M134 236.5V237', 6, '#ffeaa0') + '</g>' +
        li('M126 217C126 207 142 207 142 217C142 224 134 223 134 229M134 235.5V236', 6) + el(119, 212, 6.5, 2.8, '#fff', -48, 0.95));

      /* cabeça */
      const topete = pivo(102, 46, 'mz-topete', vol(ASA, Z.topete, { s: 7 }) + el(70, 26, 6, 2.6, '#fff', 40, 0.75) + el(101, 12, 6, 2.6, '#fff', -72, 0.75));
      const cabeca = vol(PENA, Z.cabeca, {
        in: m('#ff8a2e', aro(146, 128, 62, 50)) + '<path d="' + aro(147, 129, 54, 43) + '" fill="' + tom(PAPEL) + '"/>' +
          escuro(Z.cima, -7, 15, 0.26) + (susp || pego ? '' : escuro('M62 78H190V96C170 132 146 116 134 100C122 122 82 122 70 98Z', 0, 6, 0.28))
      }) + gota(74, 55, 14, -40, 0.88);

      const pinta = (d, cor) => m(cor, d);
      const dBaixo = Z.baixo;
      const idCima = recorte(Z.cima);
      const bicoBaixo = pivo(152, 132, 'mz-bico', '<g transform="rotate(' + (aberto ? 20 : 0) + ' 152 132)">' +
        V('#ff9433', dBaixo, { w: 7.5, s: 7, b: 6, cor2: '#dc4a1c', borda: '#ffb066' }) + (aberto ? '' : el(196, 158, 16, 3, '#fff', 2, 0.45)) + '</g>');
      const goela = aberto ? '<path d="M150 124L262 134C258 162 222 188 186 182C160 172 146 150 150 124Z" fill="' + BOCA + '" stroke="' + T + '" stroke-width="7.5" stroke-linejoin="round"/>' +
        '<path d="M176 158C190 138 224 138 244 152C240 180 196 196 176 158Z" fill="' + tom('#ff5478') + '"/>' : '';
      // bico listrado: a mesma pintura em tons de sombra e, por cima, em tons de luz recuada
      const listras = (fundo, r1, t1, ponta) => '<path d="M120 20H320V190H120Z" fill="' + fundo + '"/>' +
        pinta('M206 30H232C220 68 220 104 226 156H200C194 104 196 68 206 30Z', r1) + pinta('M241 30H259C248 70 248 104 254 156H235C230 104 230 70 241 30Z', t1) +
        pinta('M268 20C257 76 268 112 256 186H330V20Z', ponta);
      const bicoCima = '<g clip-path="url(#' + idCima + ')">' + listras('#ffc890', '#ffa3c4', '#8ff0dc', '#7f62e8') +
        '<g transform="translate(-3 -6)"><g clip-path="url(#' + idCima + ')"><g transform="translate(3 6)">' + listras('#e04a18', '#c4186a', '#0b7f8c', '#0f0620') + '</g></g></g>' +
        '<g transform="translate(-8 -16)"><g clip-path="url(#' + idCima + ')"><g transform="translate(8 16)">' +
        listras(faixa([[0.1, '#ffe04a'], [0.45, '#ffae28'], [0.8, '#ff7a22']]), faixa([[0.1, '#ff86b0'], [0.7, '#ff3f80']]), faixa([[0.1, '#3fe0cc'], [0.7, '#12b0a6']]), faixa([[0.1, '#6a4fd0'], [0.45, '#33206e'], [0.8, '#1a0d38']])) + '</g></g></g>' +
        '<path d="M160 82C172 60 206 54 240 63C262 69 276 81 283 96C268 84 252 78 234 76C206 72 180 74 166 90C160 95 157 89 160 82Z" fill="#fff" opacity=".88"/>' +
        bo(288, 110, 3.6, '#fff', 0.88) + '</g>' +
        '<use href="#' + idCima + 'f" fill="none" stroke="' + T + '" stroke-width="7.5" stroke-linejoin="round"/>' +
        el(176, 100, 4.5, 2.6, '#8a2c0a', -20);
      const sorriso = aberto ? '' : li('M136 122C137 131 142 136 152 135', 7);

      /* olhar */
      const par = (dy) => haste('M46 ' + (80 + dy) + 'L72 ' + (82 + dy) + 'M124 ' + (80 + dy) + 'L138 ' + (80 + dy)) + lente(98, 92 + dy, 52, 40) + lente(161, 90 + dy, 46, 38);
      let rosto;
      if (susp) {
        const palpebra = (x, y, r) => '<path d="M' + (x - r) + ' ' + (y + 1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + (y - 1) + 'Z" fill="' + tom(ASA) + '" stroke="' + T + '" stroke-width="6" stroke-linejoin="round"/>';
        rosto = pivo(128, 80, 'mz-olhos', olhoZe(100, 80, 23, 9, 5, 9) + olhoZe(156, 78, 20, 8, 5, 8.5) + palpebra(100, 74, 23)) +
          li('M74 54L118 62', 9) + pivo(156, 50, 'mz-sobrancelha', li('M138 50C147 39 163 38 173 47', 9)) + pivo(120, 110, 'mz-oculos', par(26));
      } else if (pego) {
        rosto = pivo(128, 86, 'mz-olhos', olhoZe(98, 88, 27, 4, 3, 7.5) + olhoZe(158, 84, 24, 2, 3, 7)) +
          li('M66 60L92 50M150 44L178 52', 8) + el(66, 122, 11, 7, ROSA, 0, 0.75) +
          pivo(120, 30, 'mz-oculos', '<g transform="translate(-6 -46) rotate(-12 120 90) scale(.94)">' + par(0) + '</g>');
      } else {
        rosto = pivo(128, 88, 'mz-olhos', olhoZe(100, 90, 20, 4, -8, 8) + olhoZe(159, 88, 18, 3, -7, 7.5)) +
          pivo(120, 90, 'mz-oculos', '<g transform="rotate(' + (festa ? -5 : 0) + ' 120 90)">' + par(0) + '</g>');
      }

      const frente = susp ? pivo(176, 236, 'mz-psiu', vol(ASA, ASA_D.psiu) + li('M214 150C215 158 215 164 214 170M242 154C240 162 238 168 235 173', 5) + el(196, 148, 9, 3.6, '#fff', 74, 0.75) + el(231, 131, 8, 3.4, '#fff', -80, 0.75)) : '';

      const papel = (d, cor, c) => '<g class="mz-confete mz-c' + c + '">' + V(cor, d, { w: 5, s: 3, b: 0 }) + '</g>';
      const extras = festa ? papel('M20 36L42 28L48 48L26 56Z', MANGA, 1) + papel('M206 6L228 14L219 32L198 24Z', LIMA, 2) + papel(aro(182, 10, 9), ROSA, 3) + papel('M42 2L56 20L34 24Z', TURQUESA, 1) + papel(aro(284, 28, 10), '#7fd8ff', 3)
        : pego ? [['M218 8C230 24 235 32 228 41C220 49 208 44 208 34C208 26 212 19 218 8Z', 1], ['M254 14C264 27 268 34 262 42C255 49 245 44 245 36C245 30 249 23 254 14Z', 2]].map((s) =>
          '<g class="mz-suor mz-s' + s[1] + '">' + V('#5cc8ff', s[0], { w: 5, s: 4, b: 3, borda: '#d8f6ff' }) + '</g>').join('') + el(215, 31, 3, 5, '#fff', 14, 0.9) + el(252, 34, 2.4, 4, '#fff', 14, 0.9) : '';

      return '<ellipse cx="124" cy="291" rx="96" ry="9" fill="#0d0524" opacity=".28"/>' +
        pivo(86, 236, 'mz-cauda', vol(ASA, Z.cauda, { s: 8 }) + li('M26 264C32 260 38 257 44 255M46 277C51 272 55 268 60 265', 5) + el(38, 236, 10, 3.4, '#fff', -28, 0.7)) + pes +
        pivo(124, 270, 'mz-respira', asaDir + corpo + corrente + medalha +
          pivo(120, 160, 'mz-cabeca', topete + cabeca + sorriso + goela + bicoBaixo + bicoCima + rosto) + asaEsq + frente) + extras;
    });
  }

  /* ---------- Logo: letras de balão com lateral grossa; o O da fila de baixo espia ---------- */

  // Esqueletos: o volume vem de traços redondos empilhados, do mais gordo ao mais fino.
  const LETRAS = {
    P: 'M0 64V0H13C39 0 39 39 13 39H0',
    O: 'M21 -1C46 -1 46 65 21 65C-4 65 -4 -1 21 -1Z',
    R: 'M0 64V0H13C38 0 38 36 13 36H0M17 37L35 64',
    F: 'M36 0H0V64M0 33H29',
    A: 'M0 64L20 0L40 64M9 44H31'
  };

  function logo() {
    return svg('0 0 350 246', 'logo', () => {
      // letra, x, y, giro, cor
      const fila = [['P', 76, 28, -6, PAPEL], ['O', 145, 22, 4, PAPEL], ['R', 221, 26, 5, PAPEL],
        ['F', 34, 142, -6, MANGA], ['R', 197, 138, -3, MANGA], ['A', 268, 138, 5, MANGA]];
      const lado = '#7a35e8';
      const pega = (l) => 'transform="translate(' + l[1] + ' ' + l[2] + ') rotate(' + l[3] + ' 20 32)"';
      const id = novo();
      q.defs += '<g id="' + id + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' + fila.map((l) => '<path ' + pega(l) + ' d="' + LETRAS[l[0]] + '"/>').join('') + '</g>';
      const u = (cor, w, x, y, alvo) => '<use href="#' + (alvo || id) + '" stroke="' + cor + '" stroke-width="' + w + '"' + (x || y ? ' x="' + x + '" y="' + y + '"' : '') + '/>';
      const bloco = (alvo, claro, w) => [0, 4, 8, 12].map((k) => u(T, w + 13, k * 0.45, k, alvo)).join('') + // casca escura
        [12, 10, 8, 6, 4].map((k) => u(k > 8 ? '#4a1ca8' : claro, w + 3, +(k * 0.45).toFixed(1), k, alvo)).join('') + u(T, w + 7, 0, 0, alvo);

      const letra = (l) => {
        const c = l[4], d = '" d="' + LETRAS[l[0]] + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
        const claro = c === PAPEL;
        const face = faixa(claro ? [[0, '#ffffff'], [0.6, '#fff3d6'], [1, '#ffdca0']] : [[0, '#ffe85c'], [0.5, '#ffc02a'], [1, '#ff8c1a']], 'gradientUnits="userSpaceOnUse" x1="0" y1="-14" x2="0" y2="78"');
        const s = (cor, w, x, y) => '<path transform="translate(' + x + ' ' + y + ')" stroke="' + cor + '" stroke-width="' + w + d;
        return '<g ' + pega(l) + '>' + s(claro ? '#ffe9c4' : '#ffa23a', 27, 0, 0) + s(claro ? '#d9a7e8' : '#e8501c', 24.5, -0.4, -0.8) + s(face, 21, -1.8, -2.8) + (l[0] === 'A' ? '<path d="M19.5 21L25 36H14Z" fill="' + T + '" stroke="#e8501c" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>' : '') + '</g>';
      };
      const brilhos = { P: [[-6, 13, -78], [16, -6, 6]], O: [[2, 14, -62]], R: [[-6, 13, -78], [16, -6, 6]], F: [[-6, 13, -78], [22, -6, 0]], A: [[7, 14, -68]] };
      const luzes = fila.map((l) => '<g ' + pega(l) + '>' + brilhos[l[0]].map((b, i) => i ? el(b[0], b[1], 7, 2.4, '#fff', b[2], 0.95) : gota(b[0], b[1], 7.5, b[2], 1)).join('') + '</g>').join('');

      // brilho que atravessa as letras: faixa mascarada pelo próprio traço
      const mask = novo();
      q.defs += '<mask id="' + mask + '" maskUnits="userSpaceOnUse" x="0" y="0" width="350" height="246">' + u('#fff', 24, 0, 0) + '</mask>';
      const passa = '<g mask="url(#' + mask + ')"><g class="lg-brilho" opacity="0"><path d="M-60 -10H-26L-86 256H-120ZM-14 -10H-4L-64 256H-74Z" fill="#fff" opacity=".75"/></g></g>';

      // O rosa: bolacha com furo (que vira boca), óculos e olhos escondidos atrás deles
      const dO = aro(44, 52, 40, 48) + 'M44 58C35 58 33 66 34 74C35 83 39 87 44 87C49 87 53 83 54 74C55 66 53 58 44 58Z', dF = 'fill-rule="evenodd" stroke-linejoin="round"';
      const oid = novo(), oc = novo();
      q.defs += '<path id="' + oid + '" d="' + dO + '" ' + dF + '/><clipPath id="' + oc + '"><path d="' + dO + '" clip-rule="evenodd"/></clipPath>';
      const o = (cor, w, x, y) => '<use href="#' + oid + '" fill="' + cor + '" stroke="' + cor + '" stroke-width="' + w + '" x="' + x + '" y="' + y + '"/>';
      const oRosa = '<g transform="translate(92 124) rotate(10 44 52)">' + [0, 4, 8, 12].map((k) => o(T, 13, +(k * 0.45).toFixed(1), k)).join('') +
        [12, 10, 8, 6, 4].map((k) => o(k > 8 ? '#4a1ca8' : lado, 3, +(k * 0.45).toFixed(1), k)).join('') + o(T, 7, 0, 0) +
        '<g clip-path="url(#' + oc + ')"><path d="M0 0H90V110H0Z" fill="#ff9cc4"/><use href="#' + oid + '" fill="#b8126e" x="-1.5" y="-3"/><use href="#' + oid + '" fill="' + faixa([[0, '#ff9ac0'], [0.45, '#ff4f8e'], [1, '#ee2478']]) + '" x="-6" y="-10"/></g>' +
        gota(22, 20, 9, -42, 1) +
        pivo(44, 40, 'lg-olhos', olhoZe(26, 38, 12, 3, -2, 5.5) + olhoZe(62, 38, 12, 3, -2, 5.5)) +
        pivo(44, 36, 'lg-oculos', '<g transform="translate(-37.5 -16) scale(.63)">' + haste('M50 82L74 82M124 82L138 82M182 82L206 82') + lente(98, 92, 48, 38) + lente(160, 92, 48, 38) + '</g>') + '</g>';

      return bloco(id, lado, 27) + fila.map(letra).join('') + passa + luzes + pivo(136, 176, 'lg-o', oRosa);
    }, 'Por Fora');
  }

  /* ---------- Avatares ---------- */

  // olho de botão com dois reflexos; globo branco com pupila; piscada em volta de y
  const pt = (x, y, r) => { r = r || 6; return bo(x, y, r) + bo(+(x - r * 0.3).toFixed(1), +(y - r * 0.38).toFixed(1), +(r * 0.4).toFixed(1), '#fff') + bo(+(x + r * 0.36).toFixed(1), +(y + r * 0.4).toFixed(1), +(r * 0.2).toFixed(1), '#fff'); };
  const olhao = (x, y, r, dx) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + tom('#ffffff') + '" stroke="' + T + '" stroke-width="3.5"/>' + pt(x + (dx || 0), y + 0.5, +(r * 0.58).toFixed(1));
  const pisca = (y, miolo) => pivo(50, y, 'av-olhos', miolo);
  const bola = (cor, x, y, r, o) => V(cor, aro(x, y, r), Object.assign({ s: r * 0.3, b: 2.5 }, o));
  const face = (cor, d) => '<path d="' + d + '" fill="' + tom(cor) + '"/>';
  const blush = (x, y, cor) => el(x, y, 5.5, 3.8, cor || '#ff4f7d', 0, 0.6) + el(100 - x, y, 5.5, 3.8, cor || '#ff4f7d', 0, 0.6);
  const boca = (d) => '<path d="' + d + '" fill="' + BOCA + '" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/>';

  // [nome, cor do fundo, desenho]
  const BICHOS = [
    ['Onça', '#ffcf40', () =>
      bola('#ff9a1f', 24, 28, 13, { in: bo(25, 29, 6.5, '#7a2a10') }) + bola('#ff9a1f', 76, 28, 13, { in: bo(75, 29, 6.5, '#7a2a10') }) +
      V('#ffa526', 'M50 18C78 18 90 36 88 57C86 79 69 89 50 89C31 89 14 79 12 57C10 36 22 18 50 18Z', {
        in: li('M41 20L44 29M59 20L56 29M50 20V31M12 48L22 50M88 48L78 50M13 62L21 61M87 62L79 61M22 36L27 40M78 36L73 40', 5.5, '#7a2a10') + face(PAPEL, 'M50 57C68 53 75 66 70 76C65 85 57 87 50 87C43 87 35 85 30 76C25 66 32 53 50 57Z')
      }) + gota(30, 31, 6.5) + pisca(49, pt(34, 49, 7) + pt(66, 49, 7)) + V(ROSA, 'M42 59Q50 56 58 59Q58 66 50 69Q42 66 42 59Z', { s: 2, b: 1, w: 3.5 }) + li('M50 69V73C46 79 39 78 37 74M50 73C54 79 61 78 63 74', 3.5)],
    ['Capivara', '#7fd8ff', () =>
      bola('#94551f', 25, 30, 9) + bola('#94551f', 75, 30, 9) +
      V('#c07f3c', 'M50 22C74 22 82 36 83 54C84 78 74 90 50 90C26 90 16 78 17 54C18 36 26 22 50 22Z', { in: face('#935223', 'M50 54C68 52 76 60 75 72C74 84 64 88 50 88C36 88 26 84 25 72C24 60 32 52 50 54Z') }) +
      gota(29, 39, 6) + pisca(47, pt(31, 48, 6) + pt(69, 48, 6)) + el(41, 63, 4, 3, T, 20) + el(59, 63, 4, 3, T, -20) + el(50, 57, 9, 2, '#fff', 0, 0.4) + li('M50 69V74C45 80 38 78 36 75M50 74C55 80 62 78 64 75', 3.5) +
      V('#ff9420', aro(50, 14, 13, 11.5), { s: 4, b: 2.5, cor2: '#e2560f' }) + V('#5cc443', 'M50 5C53 -3 63 -3 66 1C63 7 56 9 50 5Z', { s: 2, b: 1, w: 3.5 }) + el(43, 10, 4, 2, '#fff', -36, 0.95)],
    ['Sapo', '#ff9ec4', () =>
      V('#58cc46', 'M50 25C54 5 90 3 90 31C90 36 89 40 87 44C95 54 95 63 91 71C86 86 68 91 50 91C32 91 14 86 9 71C5 63 5 54 13 44C11 40 10 36 10 31C10 3 46 5 50 25Z', { in: face('#dcf79a', 'M50 71C70 69 82 74 78 82C72 90 62 92 50 92C38 92 28 90 22 82C18 74 30 69 50 71Z') }) +
      pisca(31, olhao(31, 31, 12.5, 1.5) + olhao(69, 31, 12.5, -1.5)) + gota(20, 53, 4.5) + li('M18 59C32 78 68 78 82 59', 4.5) + bo(46, 52, 2) + bo(54, 52, 2) + blush(20, 70)],
    ['Polvo', '#ffe08a', () =>
      V('#9a5cff', 'M50 9C78 9 86 32 80 52C82 63 94 61 94 74C93 87 78 84 74 77C74 92 60 94 57 81C55 93 45 93 43 81C40 94 26 92 26 77C22 84 7 87 6 74C6 61 18 63 20 52C14 32 22 9 50 9Z', { in: [[14, 74], [33, 84], [67, 84], [86, 74]].map((v) => el(v[0], v[1], 3.6, 2.6, '#e0b8ff', 0, 0.8)).join('') + bo(69, 22, 4.5, '#6d30d8') + bo(75, 34, 3, '#6d30d8') + bo(60, 16, 2.5, '#6d30d8') }) +
      gota(34, 23, 8) + pisca(45, olhao(37, 45, 11, 1.5) + olhao(63, 45, 11, -1.5)) + boca(aro(50, 63, 4.5, 5)) + blush(26, 58)],
    ['Abacaxi', '#8fe3d6', () =>
      V('#35b04a', 'M50 37L26 28L36 23L24 9L43 15L50 -1L57 15L76 9L64 23L74 28Z', { s: 4 }) +
      V('#ffc01f', 'M50 28C75 28 82 45 80 63C78 82 66 92 50 92C34 92 22 82 20 63C18 45 25 28 50 28Z', { cor2: '#f0761a', in: li('M26 40L72 90M18 56L52 94M46 26L86 68M74 40L28 90M82 56L48 94M54 26L14 68', 2.6, '#e8860f') }) +
      gota(32, 39, 5.5) + pisca(56, '<path d="M24 48H49L46 63Q36 69 27 62ZM51 48H76L73 62Q64 69 54 63Z" fill="#2a1660" stroke="' + T + '" stroke-width="5" stroke-linejoin="round"/>' + li('M31 60L37 51M37 61L41 54M58 60L64 51M64 61L68 54', 3, '#fff')) + boca('M40 72H60C60 83 40 83 40 72Z')],
    ['Coruja', '#c7a6ff', () =>
      V('#a8642f', 'M17 11C31 20 69 20 83 11C86 28 88 44 86 62C84 82 68 91 50 91C32 91 16 82 14 62C12 44 14 28 17 11Z', { in: face('#ffd693', 'M50 62C70 62 74 75 68 83C60 91 40 91 32 83C26 75 30 62 50 62Z') + li('M39 74L43 78L47 74M53 74L57 78L61 74M46 82L50 86L54 82', 3.2, '#a8642f') + m('#7a3f1c', 'M10 5L50 34L90 5L88 34L62 26L50 36L38 26L12 34Z', 0.8) }) +
      pisca(46, olhao(33, 46, 15.5, 2) + olhao(67, 46, 15.5, -2)) + V(MANGA, 'M43 54Q50 50 57 54L50 68Z', { s: 3, b: 1.5, w: 3.5 })],
    ['Tubarão', '#ffb08a', () =>
      V('#3f8fe0', 'M44 3C55 9 61 17 63 25C82 32 90 48 90 66C90 83 78 90 50 90C22 90 10 83 10 66C10 47 20 32 38 25C41 18 43 11 44 3Z', { in: face('#ffffff', 'M50 55C76 53 87 60 87 71C86 85 74 89 50 89C26 89 14 85 13 71C13 60 24 53 50 55Z') }) + gota(27, 40, 6.5) +
      boca('M22 62C38 68 62 68 78 62C76 80 63 85 50 85C37 85 24 80 22 62Z') + '<path d="M25 64L31 73L38 67L44 76L50 68L56 76L62 67L69 73L75 64C60 68 40 68 25 64Z" fill="#fff"/>' + el(50, 81, 9, 3, ROSA) +
      pisca(47, pt(31, 48, 6.5) + pt(69, 48, 6.5)) + li('M22 36L38 41M78 36L62 41', 4.5)],
    ['Porquinho', '#a9e86b', () =>
      V('#ff6f9f', 'M20 42C9 30 11 16 16 11C29 11 38 19 41 27ZM80 42C91 30 89 16 84 11C71 11 62 19 59 27Z', { s: 4 }) + V('#ff9cc0', 'M50 19C78 19 91 36 91 56C91 78 73 89 50 89C27 89 9 78 9 56C9 36 22 19 50 19Z') + gota(29, 32, 7.5) +
      pisca(46, pt(29, 47, 6.5) + pt(71, 47, 6.5)) + V('#ff6fa2', 'M50 50C67 50 72 56 72 63C72 72 65 75 50 75C35 75 28 72 28 63C28 56 33 50 50 50Z', { s: 4, b: 2.5 }) + el(42, 63, 4, 5.5, '#7d0f3c') + el(58, 63, 4, 5.5, '#7d0f3c') + el(41, 54.5, 6, 1.8, '#fff', -4, 0.85) + li('M43 81C48 84 52 84 57 81', 3.5)],
    ['Gato', '#ff8f8f', () =>
      V('#6a6f9e', 'M12 7L37 23C46 20 54 20 63 23L88 7C93 26 91 44 90 57C89 79 72 90 50 90C28 90 11 79 10 57C9 44 7 26 12 7Z', { in: m('#ff8dbb', 'M19 19L33 28L20 41ZM81 19L67 28L80 41Z') + li('M50 20V30M41 21L43 28M59 21L57 28', 4.5, '#3b3a6b') + face('#d6d8f5', 'M50 66C62 60 71 68 68 76C64 85 57 87 50 87C43 87 36 85 32 76C29 68 38 60 50 66Z') }) +
      gota(36, 34, 5, -30) + pisca(51, [32, 68].map((x) => '<ellipse cx="' + x + '" cy="51" rx="11.5" ry="11" fill="' + tom('#d2f53c') + '" stroke="' + T + '" stroke-width="3.5"/>' + el(x, 51, 4, 8.5, T) + bo(x - 3, 46, 3, '#fff')).join('')) +
      V('#ff8dbb', 'M44 65Q50 63 56 65L50 71Z', { s: 1, b: 1, w: 3.5 }) + li('M50 71C48 79 41 79 39 75M50 71C52 79 59 79 61 75', 3.3) + li('M4 63L19 66M5 77L20 73M96 63L81 66M95 77L80 73', 3)],
    ['Pinguim', '#ffd166', () =>
      V('#33489c', 'M50 8C78 8 89 30 89 56C89 80 73 91 50 91C27 91 11 80 11 56C11 30 22 8 50 8Z', { borda: '#7f9bff', in: face('#ffffff', 'M50 38C54 22 80 22 80 48C84 74 68 88 50 88C32 88 16 74 20 48C20 22 46 22 50 38Z') }) + gota(30, 20, 6.5) +
      pisca(46, pt(35, 46, 7) + pt(65, 46, 7)) + V(LARANJA, 'M36 59C43 51 57 51 64 59C60 69 55 72 50 72C45 72 40 69 36 59Z', { s: 3.5, b: 2 }) + li('M38 60C46 63 54 63 62 60', 2.8) + el(46, 56, 4, 1.5, '#fff', -8, 0.9) + blush(26, 62)],
    ['Caranguejo', '#9fe0ff', () =>
      li('M20 72L6 78M24 82L12 90M80 72L94 78M76 82L88 90', 6) + V('#ff5a3c', 'M22 50C6 46 -1 31 5 14L17 25L25 10C38 22 38 40 29 50ZM78 50C94 46 101 31 95 14L83 25L75 10C62 22 62 40 71 50Z', { s: 4 }) + li('M39 52V32M61 52V32', 7) +
      V('#ff5a3c', 'M50 44C80 44 91 55 89 69C87 84 70 90 50 90C30 90 13 84 11 69C9 55 20 44 50 44Z') + gota(26, 55, 6, -28) + pisca(28, olhao(38, 28, 11, 1.5) + olhao(62, 28, 11, -1.5)) + boca('M36 66C44 69 56 69 64 66C62 80 38 80 36 66Z') + el(50, 75, 6, 2.6, ROSA) + blush(25, 71, '#ffb199')],
    ['Cacto', '#ffbd80', () =>
      V('#2fb46c', 'M31 86V69C13 71 6 60 6 42C6 31 22 31 22 42C22 51 24 54 31 54V32C31 5 69 5 69 32V48C76 48 78 45 78 35C78 24 94 24 94 35C94 54 86 63 69 63V86Z', { s: 5 }) +
      li('M42 17V22M50 13V17M42 69V74M58 69V74M14 44V50M86 38V44', 3.5, '#dcff9e') + gota(38, 27, 5, -56) + pisca(41, pt(41, 41, 6) + pt(59, 41, 6)) + boca('M43 52H57C57 63 43 63 43 52Z') + el(38.5, 51, 3.8, 2.8, '#ff4f7d', 0, 0.6) + el(61.5, 51, 3.8, 2.8, '#ff4f7d', 0, 0.6) + V('#8a5cff', 'M24 77Q50 81 76 77L70 92Q50 97 30 92Z', { s: 3.5, b: 2 }) + el(36, 84, 4, 1.8, '#fff', 14, 0.85) +
      V(ROSA, 'M62 13C57 1 69 -3 72 5C79 -3 89 5 82 13C89 18 82 28 74 23C69 29 59 24 62 13Z', { s: 3, b: 1.5 }) + bola(MANGA, 73, 13, 4, { w: 3 })],
    ['ET', '#d3b8ff', () =>
      li('M36 24L27 9M64 24L73 9', 5) + bola(ROSA, 26, 8, 7) + bola(ROSA, 74, 8, 7) + V('#7fe07a', 'M50 15C82 15 93 36 87 56C80 76 63 93 50 93C37 93 20 76 13 56C7 36 18 15 50 15Z') + gota(30, 27, 7) +
      pisca(53, '<path d="M18 43C32 39 45 48 46 64C32 67 19 59 18 43ZM82 43C68 39 55 48 54 64C68 67 81 59 82 43Z" fill="' + faixa([[0, '#5a35c8'], [0.6, '#150b28']]) + '" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/>' + el(27, 49, 4.5, 3, '#fff', 30) + el(64, 53, 4.5, 3, '#fff', -36) + bo(37, 59, 1.8, '#fff') + bo(74, 58, 1.8, '#fff')) + li('M42 77C47 82 54 82 58 76')],
    ['Fantasma', '#6fc3ff', () =>
      V('#ffffff', 'M50 7C78 7 87 28 87 53V86C81 95 75 83 68 85C61 87 60 95 50 94C40 95 39 87 32 85C25 83 19 95 13 86V53C13 28 22 7 50 7Z', { cor2: '#b3a4ee', borda: '#ffffff', s: 8 }) +
      pisca(41, el(35, 41, 7, 10, T) + el(62, 41, 7, 10, T) + bo(33, 37, 2.8, '#fff') + bo(60, 37, 2.8, '#fff') + bo(37, 46, 1.4, '#fff') + bo(64, 46, 1.4, '#fff')) + boca('M35 58C44 62 54 62 62 58C62 76 55 79 49 79C42 79 35 75 35 58Z') + el(50, 73, 8, 4.5, ROSA) + blush(23, 56)],
    ['Raposa', '#7be0c3', () =>
      V('#ff7a26', 'M14 8L38 24C46 21 54 21 62 24L86 8C92 30 91 49 86 59L58 89C53 93 47 93 42 89L14 59C9 49 8 30 14 8Z', { in: m('#4a1f3c', 'M19 18L32 27L18 40ZM81 18L68 27L82 40Z') + face('#ffffff', 'M10 55C30 50 43 62 50 80C57 62 70 50 90 55L60 92H40Z') }) + gota(38, 31, 5.5, -24) +
      pisca(50, pt(32, 50, 6.5) + pt(68, 50, 6.5)) + li('M24 39C28 35 33 35 37 38M76 39C72 35 67 35 63 38', 3.8) + '<path d="M41 78C43 72 57 72 59 78C57 86 43 86 41 78Z" fill="' + T + '"/>' + el(47, 77, 3.5, 1.7, '#fff', -10)],
    ['Jacaré', '#ffe45c', () =>
      V('#36a04a', 'M50 28C54 6 85 5 85 29C85 35 83 39 81 43C90 51 95 60 94 72C93 87 77 93 50 93C23 93 7 87 6 72C5 60 10 51 19 43C17 39 15 35 15 29C15 5 46 6 50 28Z', { in: face('#c5ec7e', 'M4 80C30 90 70 90 96 80V98H4Z') + el(50, 38, 5, 2.5, '#17662f', 0, 0.7) + el(41, 44, 3.5, 2, '#17662f', 0, 0.7) + el(59, 44, 3.5, 2, '#17662f', 0, 0.7) }) +
      pisca(28, olhao(33, 28, 11, 1.5) + olhao(67, 28, 11, -1.5)) + gota(21, 55, 5.5) + el(43, 55, 3.4, 2.4, T, 20) + el(57, 55, 3.4, 2.4, T, -20) +
      '<path d="M13 67C34 74 66 74 87 67L78 80L68 72L59 82L50 73L41 82L32 72L22 80Z" fill="#fff" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/>'],
    ['Coxinha', '#ff7d6b', () =>
      V('#ffb23a', 'M50 2C57 22 89 42 89 66C89 84 71 92 50 92C29 92 11 84 11 66C11 42 43 22 50 2Z', { s: 8, cor2: '#de781f', in: [[52, 26], [72, 47], [79, 63], [24, 77], [66, 83], [40, 85], [20, 61], [60, 36]].map((v) => el(v[0], v[1], 2.8, 1.8, '#a34a0c', v[0], 0.85)).join('') }) +
      gota(34, 41, 7, -50) + pisca(57, pt(36, 57, 7) + pt(64, 57, 7)) + boca('M39 68H61C61 82 39 82 39 68Z') + el(50, 77, 6, 2.8, ROSA) + blush(25, 68)],
    ['Preguiça', '#b5e853', () =>
      V('#9a7b5c', 'M42 13C39 5 44 2 48 3C48 0 57 -1 57 9C80 12 91 32 90 56C88 80 71 91 50 91C29 91 12 80 10 56C9 33 20 16 42 13Z', { in: face('#ffe7bd', 'M50 26C74 23 84 41 81 59C78 78 64 85 50 85C36 85 22 78 19 59C16 41 26 23 50 26Z') + m('#6b4a35', 'M12 50C24 36 43 41 45 53C42 64 24 66 12 60ZM88 50C76 36 57 41 55 53C58 64 76 66 88 60Z') }) + gota(28, 24, 6) +
      pisca(52, pt(34, 53, 6.5) + pt(66, 53, 6.5) + '<path d="M26 52A8 8 0 0 1 42 52ZM58 52A8 8 0 0 1 74 52Z" fill="#8a6147" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>') + V('#3a2238', 'M42 61Q50 57 58 61Q57 68 50 69Q43 68 42 61Z', { s: 1.5, b: 1, w: 3 }) + el(47, 62, 3, 1.3, '#fff', -8, 0.9) + li('M34 70C42 80 58 80 66 70')],
    ['Galo', '#8fb4ff', () =>
      V('#f5274f', 'M30 32C17 19 28 4 38 13C40 -2 58 -2 60 12C70 2 83 16 70 32Z', { s: 4 }) + V('#ffffff', 'M50 21C76 21 86 41 86 61C86 82 71 92 50 92C29 92 14 82 14 61C14 41 24 21 50 21Z', { cor2: '#aeb0ee', s: 8 }) +
      pisca(47, pt(33, 47, 7) + pt(67, 47, 7)) + V('#f5274f', 'M43 66C35 82 43 90 50 82C57 90 65 82 57 66Z', { s: 3, b: 2 }) + V(MANGA, 'M31 58Q50 40 69 58Q50 82 31 58Z', { s: 5, b: 2 }) + li('M33 59C44 63 56 63 67 59', 3) + el(44, 53, 5, 2, '#fff', -22, 0.95) + blush(23, 63)],
    ['Abelha', '#ff9adf', () =>
      V('#cfeeff', 'M29 47C5 43 1 18 17 13C32 9 40 28 40 40ZM71 47C95 43 99 18 83 13C68 9 60 28 60 40Z', { s: 4, borda: '#ffffff' }) + li('M42 24C40 13 34 9 29 8M58 24C60 13 66 9 71 8', 4.5) + bo(28, 8, 5) + bo(72, 8, 5) +
      V('#ffd015', 'M50 19C75 19 86 37 84 58C82 80 66 92 50 92C34 92 18 80 16 58C14 37 25 19 50 19Z', { cor2: '#f0811a', in: m('#2b1650', 'M10 64C36 71 64 71 90 64L87 76C62 83 38 83 13 76ZM20 86C42 92 58 92 80 86V100H20Z') + el(28, 73, 6, 2.4, '#a48bff', 10, 0.8) }) + gota(32, 30, 7) + pisca(46, pt(35, 46, 7) + pt(65, 46, 7)) + li('M42 56C46 62 54 62 58 56') + blush(24, 56, '#ff6a3c')]
  ];

  const FUNDOS = [
    'M50 2C80 0 99 20 98 50C97 82 80 99 50 98C18 98 1 80 2 50C2 18 20 3 50 2Z',
    'M12 8C36 0 68 2 90 8C99 32 99 68 92 90C68 99 32 99 9 92C1 68 2 32 12 8Z',
    'M50 1C62 10 74 5 86 14C95 26 90 38 99 50C90 62 96 74 86 86C74 95 62 90 50 99C38 90 26 95 14 86C5 74 10 62 1 50C10 38 4 26 14 14C26 5 38 10 50 1Z',
    'M30 3L72 2L98 30L97 71L70 98L29 97L2 69L3 29Z'
  ];

  const indice = (i, n) => (((Math.floor(Number(i)) || 0) % n) + n) % n;

  function avatar(i) {
    const k = indice(i, BICHOS.length), b = BICHOS[k];
    return svg('-3 -3 106 106', 'avatar', () => {
      const cor = b[1], claro = novo();
      q.defs += '<radialGradient id="' + claro + '" cx=".46" cy=".4" r=".68"><stop stop-color="' + luz(cor, 1.5) + '"/><stop offset=".55" stop-color="' + cor + '"/><stop offset="1" stop-color="' + mistura(cor, sombra(cor, 0.8), 0.4) + '"/></radialGradient>';
      return V(cor, FUNDOS[k % 4], { s: 2.5, b: 2.5, fill: 'url(#' + claro + ')', cor2: mistura(cor, sombra(cor, 1), 0.7), borda: luz(cor, 1), in: li('M8 42C8 24 22 9 40 7', 3, '#fff') }) +
        el(53, 88, 31, 5, T, 0, 0.22) + '<g transform="translate(7 6.5) scale(.86)">' + b[2]() + '</g>';
    });
  }

  /* ---------- Ilustrações dos modos ---------- */

  const peao = (x, y, cor, miolo) => '<g transform="translate(' + x + ' ' + y + ')">' + V(cor, 'M2 47C1 35 10 28 20 28C30 28 39 35 38 47C34 51 6 51 2 47Z', { s: 4, b: 2.5 }) +
    V(cor, aro(20, 17, 14.5), { s: 4, b: 2.5 }) + el(12, 8.5, 4, 2, '#fff', -40, 0.95) + el(9, 36, 3.5, 1.6, '#fff', -44, 0.8) + miolo + '</g>';
  const rosto = pt(14.5, 17, 3) + pt(25.5, 17, 3) + li('M15.5 23.5C18 26.5 22 26.5 24.5 23.5', 2.6);
  const escuros = '<path d="M5 12.5H19V17C18 23 7 23 5.5 17ZM21 12.5H35L34.5 17C33 23 22 23 21 17Z" fill="#2a1660" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>' + li('M9 18.5L12 14M25 18.5L28 14', 2, '#fff') + li('M16 26.5C19 28 22 27.5 25 25', 2.6);
  // dado em perspectiva: três faces com um tom cada
  function dado(x, y, giro, k, cor, a, b, c) {
    const pinga = (l) => l.map((v) => el(v[0], v[1], v[2], v[3], T, v[4])).join('');
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + giro + ') scale(' + k + ')"><path d="M0 -22L20 -12V12L0 23L-20 12V-12Z" fill="' + T + '" stroke="' + T + '" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M0 -21L18 -12L0 -2.5L-18 -12Z" fill="' + luz(cor, 0.8) + '" stroke="' + luz(cor, 0.8) + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M-19 -9.5L-1.5 0V20.5L-19 11Z" fill="' + tom(cor) + '" stroke="' + tom(cor) + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M19 -9.5L1.5 0V20.5L19 11Z" fill="' + sombra(cor, 1.1) + '" stroke="' + sombra(cor, 1.1) + '" stroke-width="2" stroke-linejoin="round"/>' +
      li('M-17.5 -13L-1 -21', 1.6, '#fff') + li('M-19 -7V4', 1.8, '#fff') + pinga(a) + pinga(b) + pinga(c) + '</g>';
  }
  const balao = (cor, d, x, y, pontos) => V(cor, d, { s: 4, b: 2.5 }) + gota(x, y, 4.2, -24) + pontos;
  const MODOS = {
    classico: () => peao(-1, 8, '#1fd0be', rosto) + peao(41, 8, '#1fd0be', rosto) + peao(20, 15, ROSA, escuros),
    sosia: () => peao(-1, 14, MANGA, rosto) + peao(41, 14, '#ff9d2e', pt(14.5, 17, 3) + pt(25.5, 17, 3) + li('M10.5 11.5L17 13M29.5 11.5L23 13', 2.4) + li('M16 25C19 26 22 25 25 22.5', 2.6)) +
      li('M31 7C34.5 3 38 3 41 6S47 9 50.5 5M31 15C34.5 11 38 11 41 14S47 17 50.5 13', 6.5) + li('M31 7C34.5 3 38 3 41 6S47 9 50.5 5M31 15C34.5 11 38 11 41 14S47 17 50.5 13', 2.6, '#fff'),
    caos: () => dado(26, 32, -10, 1.15, '#ffffff', [[0, -12, 4.2, 2.4]], [[-14, -1, 2, 2.9], [-10, 6, 2, 2.9], [-6, 13, 2, 2.9]], [[6, 4, 2, 2.9], [14, 9, 2, 2.9]]) +
      dado(59, 42, 14, 0.95, ROSA, [[-8, -12, 3, 1.8], [8, -12, 3, 1.8]], [[-14, 0, 2, 2.9], [-6, 11, 2, 2.9]], [[10, 6, 2.6, 3.6]]) + li('M54 12L57 5M63 14L70 7M68 21L76 18', 4),
    livre: () => balao('#5cc8ff', 'M10 5H52C59 5 63 9 63 15V31C63 37 59 41 52 41H29L16 54V41H10C3 41 0 37 0 31V15C0 9 3 5 10 5Z', 11, 13, li('M22 16H51M17 25H28', 4, '#fff')) +
      balao(LIMA, 'M37 25H71C77 25 81 29 81 34V48C81 53 77 57 71 57H70V64L59 57H37C31 57 27 53 27 48V34C27 29 31 25 37 25Z', 36, 32, bo(43, 43, 3.6) + bo(54, 43, 3.6) + bo(65, 43, 3.6))
  };
  const modo = (id) => svg('-4 0 88 68', 'arte-modo', () => '<g class="am-pula">' + (MODOS[id] || MODOS.classico)() + '</g>');

  /* ---------- Ícones ---------- */

  const ICONES = {
    som: '<path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>',
    mudo: '<path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
    mais: '<path d="M12 4.5v15M4.5 12h15"/>',
    menos: '<path d="M4.5 12h15"/>',
    lapis: '<path d="M4 20l1-5L16 4l4 4L9 19Z"/><path d="M13.5 6.5l4 4"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    voltar: '<path d="M14.5 4.5L7 12l7.5 7.5"/>',
    ajuda: '<path d="M8 8.5C8 3 16.5 3 16.5 8.5C16.5 12 12 11.5 12 15.5"/><path d="M12 20v.1"/>',
    olho: '<path d="M2 12C6 5 18 5 22 12C18 19 6 19 2 12Z"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
    tempo: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/>',
    pausa: '<path d="M8 5v14M16 5v14" stroke-width="4.5"/>',
    tocar: '<path d="M7 4.5v15L19.5 12Z" fill="currentColor"/>',
    coroa: '<path d="M3 7l4.5 4L12 4.5l4.5 6.5L21 7l-2 11.5H5Z" fill="currentColor"/>',
    check: '<path d="M4 12.5l5.5 5.5L20 6.5" stroke-width="4"/>'
  };
  const icone = (nome) => svg('0 0 24 24', 'icone', () => '<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[nome] || ICONES.ajuda) + '</g>');

  PF.art = {
    mascote, logo, avatar, icone, modo,
    cor: (i) => BICHOS[indice(i, BICHOS.length)][1],
    nomeAvatar: (i) => BICHOS[indice(i, BICHOS.length)][0],
    total: BICHOS.length
  };
})(globalThis);
