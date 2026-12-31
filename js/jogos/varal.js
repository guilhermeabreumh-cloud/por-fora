// Varal: todos contra o jogo. Cada carta tem um número secreto e uma dica escrita; a turma pendura tudo do menor ao maior.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});
  const NIVEIS = 5;
  const DONOS = 7; // quem escreve por rodada; com mais gente, em rodízio
  const CARTAS = 10;
  const LETRAS = 32;
  const FOLGA = [8, 7, 6, 5, 4]; // distância mínima entre dois números, por nível
  const BATIDA = 180; // o número vira: animação varal-vira, no CSS
  const arte = (nome, x = 'varal') => (PF.arteJogos ? PF.arteJogos[nome](x) : nome === 'cartaz' ? '<svg viewBox="0 0 160 160"></svg>' : '');
  const TELA = (cls = '') => ({ cor: arte('cor'), cls });

  // ---------- regras ----------
  const norma = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const limpa = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, LETRAS);
  const NUMEROS = new Set(('dois duas tres quatro cinco seis sete oito nove dez onze doze treze quatorze catorze quinze dezesseis dezessete dezoito dezenove '
    + 'vinte trinta quarenta cinquenta sessenta setenta oitenta noventa cem cento duzia duzias dezena dezenas centena centenas metade').split(' '));
  const DISFARCE = /^(vint|trint|quarent|cinquent|sessent|setent|oitent|novent)(ao|oes|ona|onas|inha|inhas)$/; // noventão, cinquentinha
  // Devolve o que há de errado com a dica, ou ''.
  function defeito(s) {
    if (/[\p{N}%\u{1F4AF}\u{1F51F}]/u.test(s) || norma(s).split(/[^a-z]+/).some((x) => NUMEROS.has(x) || DISFARCE.test(x))) return 'Tem número aí! Troque essa palavra.';
    if (!/[\p{L}\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(s)) return 'Escreva uma dica para a sua carta.';
    return '';
  }

  const vidasDe = (n) => (n <= 4 ? 3 : n === 5 ? 4 : 5);
  const cabeDupla = (n) => n * 2 <= CARTAS;
  const quantas = (m, n) => {
    const b = Math.min(n, DONOS);
    return m.modo === 'vidas' ? Math.min(CARTAS, b * 2, b + m.nivel - 1) : b * m.porPessoa;
  };
  const folga = (m) => (m.modo === 'vidas' ? FOLGA[m.nivel - 1] : m.porPessoa === 2 ? 5 : 6);

  function sortearNumeros(p, k, f) {
    const teto = 100 - (k - 1) * (f - 1);
    const saem = new Set();
    while (saem.size < k) saem.add(1 + p.inteiro(teto));
    return p.embaralhar([...saem].sort((a, b) => a - b).map((v, i) => v + i * (f - 1)));
  }
  // As posições que é preciso tirar para o resto ficar em ordem: o menor número possível.
  function foraDeOrdem(lista) {
    const tam = [];
    const antes = [];
    let fim = -1;
    lista.forEach((v, i) => {
      tam[i] = 1; antes[i] = -1;
      for (let j = 0; j < i; j++) if (lista[j] < v && tam[j] + 1 > tam[i]) { tam[i] = tam[j] + 1; antes[i] = j; }
      if (fim < 0 || tam[i] > tam[fim]) fim = i;
    });
    const ficam = new Set();
    for (let i = fim; i >= 0; i = antes[i]) ficam.add(i);
    return lista.map((_, i) => i).filter((i) => !ficam.has(i));
  }

  // 18+: a chave geral mora no app; este jogo só usa o pacote se a turma ligar também aqui.
  const tem18 = (p) => p.temas().some((t) => t.id === 'festa18');
  const usa18 = (p) => tem18(p) && p.ajustes().adulto === true;
  const doModo = (p) => (p.ajustes().modo === 'vidas' ? 'vidas' : 'rapida');
  const porPessoa = (p) => (p.ajustes().porPessoa === 2 && cabeDupla(p.nomes().length) ? 2 : 1);

  function sortearAssuntos(p) {
    const todos = PF.conteudo.varal;
    const livres = todos.filter((x) => !x.a);
    const pega = ({ w, de, ate, ex }) => ({ w, de, ate, ex });
    const um = p.sortear('assuntos', livres);
    let dois = usa18(p) ? p.sortear('assuntos18', todos.filter((x) => x.a)) : p.sortear('assuntos', livres);
    if (dois.w === um.w) dois = livres.find((x) => x.w !== um.w);
    return p.embaralhar([pega(um), pega(dois)]);
  }
  // Com 8 ou mais, escreve quem espera há mais tempo; a fila vale de uma partida para a outra.
  function escolherDonos(p) {
    const nomes = p.nomes();
    if (nomes.length <= DONOS) return nomes.map((_, i) => i);
    const salva = p.ajustes().fila;
    const antiga = Array.isArray(salva) ? salva : [];
    const fila = [...p.embaralhar(nomes.filter((x) => !antiga.includes(x))), ...antiga.filter((x, i) => nomes.includes(x) && antiga.indexOf(x) === i)];
    p.guardar({ fila: [...fila.slice(DONOS), ...fila.slice(0, DONOS)] });
    return fila.slice(0, DONOS).map((x) => nomes.indexOf(x)).sort((a, b) => a - b);
  }
  function rodada(p, base) {
    const pessoas = escolherDonos(p);
    const k = quantas(base, p.nomes().length);
    const dobros = base.dobros.slice();
    // A carta extra vai para quem menos teve duas até agora.
    const extras = p.embaralhar(pessoas).sort((a, b) => dobros[a] - dobros[b]).slice(0, k - pessoas.length);
    extras.forEach((i) => { dobros[i] += 1; });
    const donos = pessoas.concat(extras).sort((a, b) => a - b);
    return {
      ...base, dobros, donos,
      nums: sortearNumeros(p, k, folga(base)),
      dicas: donos.map(() => ''), ordem: [],
      assuntos: sortearAssuntos(p), assunto: null, trocou: false,
      turn: 0, viu: false, mudando: false, foco: -1, abertas: 0, erros: 0, timer: null,
    };
  }

  const inteiro = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const lerRecorde = (r) => (r && inteiro(r.nivel, 0, NIVEIS) && inteiro(r.vidas, 0, 5) ? { nivel: r.nivel, vidas: r.vidas } : null);
  const melhor = (a, b) => (b ? a.nivel > b.nivel || (a.nivel === b.nivel && a.vidas > b.vidas) : a.nivel > 0);
  const seguidas = (p) => { const s = p.ajustes().seguidas; return inteiro(s, 0, 9999) ? s : 0; };
  const maiorSerie = (p) => { const s = p.ajustes().serie; return inteiro(s, 0, 9999) ? s : 0; };
  const naLinha = (m) => m.ordem.map((c) => m.nums[c]);

  function valida(m) {
    const texto = (s) => typeof s === 'string' && s.trim() !== '';
    const lista = (v, n, ok) => Array.isArray(v) && v.length === n && v.every(ok);
    const unicos = (v) => new Set(v).size === v.length;
    const assunto = (a) => Boolean(a) && [a.w, a.de, a.ate].every(texto) && lista(a.ex, 3, texto);
    const n = m.names.length;
    if (!['rapida', 'vidas'].includes(m.modo) || !inteiro(m.nivel, 1, NIVEIS) || ![1, 2].includes(m.porPessoa)) return false;
    if (m.porPessoa === 2 && !cabeDupla(n)) return false;
    if (!inteiro(m.maximo, 3, 5) || !inteiro(m.vidas, 0, m.maximo)) return false;
    const k = quantas(m, n);
    if (!lista(m.dobros, n, (x) => inteiro(x, 0, 99)) || !lista(m.donos, k, (i) => inteiro(i, 0, n - 1))) return false;
    if (!lista(m.nums, k, (x) => inteiro(x, 1, 100)) || !unicos(m.nums)) return false;
    if (!lista(m.dicas, k, (d) => typeof d === 'string') || !lista(m.assuntos, 2, assunto)) return false;
    if (!Array.isArray(m.ordem) || !unicos(m.ordem) || !m.ordem.every((c) => inteiro(c, 0, k - 1) && texto(m.dicas[c]))) return false;
    if (!inteiro(m.turn, 0, k - 1) || !inteiro(m.foco, -1, k - 1) || !inteiro(m.abertas, 0, k) || !inteiro(m.erros, 0, k)) return false;
    if (![m.viu, m.trocou, m.mudando, m.novo].every((x) => typeof x === 'boolean') || !inteiro(m.serie, 0, 9999)) return false;
    if (m.recorde !== null && !lerRecorde(m.recorde)) return false;
    if (m.stage === 'tema') return true;
    if (!assunto(m.assunto)) return false;
    if (['espiar', 'escrever'].includes(m.stage) && !m.mudando) return m.ordem.length === m.turn && m.ordem.every((c) => c < m.turn);
    if (m.ordem.length !== k) return false;
    return m.stage !== 'resultado' || ['venceu', 'caiu'].includes(m.fim);
  }

  // ---------- pedaços de tela ----------
  const coracoes = (p, m, agora = m.vidas) => `<p class="varal-vidas" role="img" aria-label="${p.plural(agora, 'vida', 'vidas')} de ${m.maximo}">${Array.from({ length: m.maximo }, (_, i) => `<span class="${i < agora ? '' : 'foi'}">${CORACAO}</span>`).join('')}</p>`;
  const CORACAO = '<svg viewBox="0 0 28 26" aria-hidden="true" focusable="false"><path d="M14 24C4 17 2 12 2 8.5C2 4.5 5 2 8.2 2C11 2 13 3.5 14 6C15 3.5 17 2 19.8 2C23 2 26 4.5 26 8.5C26 12 24 17 14 24Z" stroke="#1b1030" stroke-width="3" stroke-linejoin="round"/></svg>';
  const regua = (p, a) => `<div class="varal-regua"><span><b>1</b>${p.esc(a.de)}</span><i aria-hidden="true"></i><span><b>100</b>${p.esc(a.ate)}</span></div>`;
  const ponta = (p, n, t) => `<p class="varal-ponta"><b>${n}</b><span>${p.esc(t)}</span></p>`;
  const dona = (p, m, c) => p.nome(m.donos[c]);
  const cabecalho = (p, m, titulo, vidas = m.vidas) => `${p.topo(titulo)}${m.modo === 'vidas' ? `<div class="varal-canto">${coracoes(p, m, vidas)}</div>` : ''}`;
  const lista = (l) => `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`;
  const tituloDaVez = (m) => (m.modo === 'vidas' ? `Nível ${m.nivel} de ${NIVEIS}` : 'Rodada rápida');

  // A peça de roupa: na conversa dá para pegar e tocar; na revelação mostra o número.
  function roupa(p, m, c, { vira = false, caiu = false, agora = false, opa = false } = {}) {
    const mexe = m.stage === 'varal';
    const miolo = `${p.art.avatar(m.donos[c])}<span class="varal-texto"><b>${p.esc(m.dicas[c])}</b> <small>${p.esc(dona(p, m, c))}</small></span>`;
    return `<li class="varal-peca${caiu ? ' caiu' : ''}${agora ? ' agora' : ''}${opa ? ' opa' : ''}" data-c="${c}" style="--varal-dono:${p.art.cor(m.donos[c])}">
      <span class="varal-pega"${mexe ? ' data-pega' : ''} aria-hidden="true">${arte('peca', 'prendedor')}</span>
      ${mexe ? `<button type="button" class="varal-pano" data-jogada="tocar" data-c="${c}">${miolo}</button>` : `<div class="varal-pano">${miolo}<strong class="varal-num${vira ? ' aberto' : ''}">${vira ? m.nums[c] : '?'}</strong></div>`}
    </li>`;
  }

  // O assunto da conversa depois da revelação: quem explica a dica torta, ou o aperto entre duas vizinhas.
  function comentario(p, m, nums, fora) {
    const dica = (x) => `“${p.esc(m.dicas[m.ordem[x]])}”`;
    if (fora.length) return `<b>${p.esc(dona(p, m, m.ordem[fora[0]]))}, explica essa: ${dica(fora[0])} é ${nums[fora[0]]}?</b>`;
    let x = 1;
    nums.forEach((v, j) => { if (j && v - nums[j - 1] < nums[x] - nums[x - 1]) x = j; });
    return `<b>Que aperto! Só ${nums[x] - nums[x - 1]} de diferença entre ${dica(x - 1)} e ${dica(x)}.</b>`;
  }

  // Repinta posições e escolha sem trocar de tela.
  function pintarVaral(p) {
    const m = p.partida;
    const ul = p.$('.varal-linhas');
    if (!ul) return;
    const pecas = p.$$('.varal-peca');
    const de = new Map(pecas.map((el) => [Number(el.dataset.c), el]));
    if (pecas.some((el, i) => Number(el.dataset.c) !== m.ordem[i])) {
      ul.classList.add('varal-mexido'); // recolocar as peças não repete a animação de entrada
      m.ordem.forEach((c, i) => { if (ul.children[i] !== de.get(c)) ul.insertBefore(de.get(c), ul.children[i]); });
    }
    m.ordem.forEach((c, i) => {
      const botao = de.get(c).querySelector('.varal-pano');
      botao.setAttribute('aria-pressed', String(c === m.foco));
      botao.setAttribute('aria-label', `${m.dicas[c]}, de ${dona(p, m, c)}. Lugar ${i + 1} de ${m.ordem.length}`);
    });
    const barra = p.$('.varal-acoes');
    const lugar = m.ordem.indexOf(m.foco);
    barra.classList.toggle('vazia', lugar < 0);
    barra.querySelector('p').textContent = lugar < 0 ? (ul.classList.contains('solto') ? 'Arraste as roupas, ou toque numa delas.' : 'Arraste pelo prendedor, ou toque na roupa.') : '';
    barra.querySelectorAll('button').forEach((b) => {
      b.hidden = lugar < 0;
      // aria-disabled e não disabled: no limite, o foco do teclado fica onde está
      b.setAttribute('aria-disabled', String((b.dataset.jogada === 'subir' && lugar <= 0) || (b.dataset.jogada === 'descer' && lugar === m.ordem.length - 1)));
    });
  }
  function contarLugar(p) {
    const m = p.partida;
    const aviso = p.$('.varal-aviso');
    if (aviso) aviso.textContent = `${m.dicas[m.foco]}: lugar ${m.ordem.indexOf(m.foco) + 1} de ${m.ordem.length}.`;
  }
  function mover(p, passo) {
    const m = p.partida;
    const i = m.ordem.indexOf(m.foco);
    const j = i + passo;
    if (i < 0 || j < 0 || j >= m.ordem.length) return;
    [m.ordem[i], m.ordem[j]] = [m.ordem[j], m.ordem[i]];
    p.salvar();
    pintarVaral(p);
    contarLugar(p);
    const el = p.$(`.varal-peca[data-c="${m.foco}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  // Arrastar pelo prendedor. A lista rola sozinha quando o dedo chega perto da borda.
  // Cabe tudo na tela: a roupa inteira arrasta. Se a lista rola, só o prendedor, para o dedo poder rolar.
  function medir() {
    const ul = g.document && g.document.querySelector('[data-screen="varal-varal"] .varal-linhas');
    const caixa = ul && ul.closest('.conteudo');
    if (caixa) ul.classList.toggle('solto', caixa.scrollHeight <= caixa.clientHeight + 1);
  }
  if (g.addEventListener) g.addEventListener('resize', medir);

  function ligarArraste(p) {
    const ul = p.$('.varal-linhas');
    const caixa = p.$('.conteudo');
    if (!ul || !ul.addEventListener) return;
    let d = null;
    let toque = null; // dedo sobre a roupa: vira arraste depois de andar um pouco
    let engole = false; // o clique que vem depois do arraste não é um toque
    const lugar = () => {
      const dy = d.y - d.y0 + caixa.scrollTop - d.rola0;
      d.el.style.transform = `translateY(${dy}px)`;
      // troca quando a borda que vai na frente passa do meio da vizinha
      const cima = d.topos[d.i] + dy;
      const baixo = cima + d.alturas[d.i];
      let j = 0;
      d.pecas.forEach((_, k) => { if (k !== d.i && (k < d.i ? cima : baixo) > d.topos[k] + d.alturas[k] / 2) j += 1; });
      if (j === d.j) return;
      d.j = j;
      d.pecas.forEach((el, k) => {
        if (k === d.i) return;
        const pulo = k > d.i && k <= j ? -d.passo : k < d.i && k >= j ? d.passo : 0;
        el.style.transform = pulo ? `translateY(${pulo}px)` : '';
      });
    };
    const quadro = () => {
      if (!d) return;
      if (!ul.isConnected) { d = null; return; }
      if (g.innerWidth !== d.larga) return void soltar(false); // girou: as medidas não valem mais
      const r = caixa.getBoundingClientRect();
      const forca = d.y < r.top + 48 ? d.y - r.top - 48 : d.y > r.bottom - 48 ? d.y - r.bottom + 48 : 0;
      if (forca) { caixa.scrollTop = Math.min(d.fundo, caixa.scrollTop + Math.max(-9, Math.min(9, forca / 4))); lugar(); }
      g.requestAnimationFrame(quadro);
    };
    const soltar = (vale) => {
      if (!d) return;
      const { i, j, pecas, c } = d;
      d = null;
      ul.classList.remove('varal-arrastando');
      pecas.forEach((el) => { el.style.transform = ''; el.classList.remove('na-mao'); });
      const m = p.partida;
      if (!m || m.stage !== 'varal') return;
      if (vale && i !== j) {
        const ordem = m.ordem.slice();
        ordem.splice(j, 0, ordem.splice(i, 1)[0]);
        m.ordem = ordem;
        p.som('passa', 12);
      }
      m.foco = c;
      p.salvar();
      pintarVaral(p);
      if (vale) contarLugar(p);
    };
    ul.addEventListener('pointerdown', (e) => {
      engole = false;
      const el = e.target.closest('.varal-peca');
      toque = null;
      if (!el || d || e.button > 0 || e.isPrimary === false) return;
      if (e.target.closest('[data-pega]')) { e.preventDefault(); pegar(e, el); } else if (ul.classList.contains('solto')) toque = { el, id: e.pointerId, y: e.clientY };
    });
    ul.addEventListener('click', (e) => { if (engole) { engole = false; e.preventDefault(); e.stopPropagation(); } }, true);
    const pegar = (e, el, y0 = e.clientY) => {
      const pecas = p.$$('.varal-peca');
      const i = pecas.indexOf(el);
      const topos = pecas.map((x) => x.offsetTop);
      const alturas = pecas.map((x) => x.offsetHeight);
      const vao = pecas.length > 1 ? topos[1] - topos[0] - alturas[0] : 0;
      d = { el, pecas, i, j: i, c: Number(el.dataset.c), topos, alturas, passo: alturas[i] + vao, y: e.clientY, y0, rola0: caixa.scrollTop, fundo: caixa.scrollHeight - caixa.clientHeight, larga: g.innerWidth, id: e.pointerId };
      try { ul.setPointerCapture(e.pointerId); } catch (erro) { /* o ponteiro já foi embora */ }
      ul.classList.add('varal-arrastando');
      el.classList.add('na-mao');
      g.requestAnimationFrame(quadro);
    };
    // Sem isto o navegador lê a soltura como arremesso de rolagem e engole o toque seguinte.
    ul.addEventListener('touchstart', (e) => { if (e.cancelable && e.target.closest('[data-pega]')) e.preventDefault(); }, { passive: false });
    ul.addEventListener('touchmove', (e) => { if (e.cancelable && d) e.preventDefault(); }, { passive: false });
    ul.addEventListener('pointermove', (e) => {
      if (toque && !d && e.pointerId === toque.id && Math.abs(e.clientY - toque.y) > 8) { const { el, y } = toque; toque = null; engole = true; pegar(e, el, y); }
    });
    for (const nome of ['pointerup', 'pointercancel']) ul.addEventListener(nome, () => { toque = null; });
    ul.addEventListener('pointermove', (e) => { if (d && e.pointerId === d.id) { d.y = e.clientY; lugar(); } });
    ul.addEventListener('pointerup', (e) => { if (d && e.pointerId === d.id) soltar(true); });
    for (const nome of ['pointercancel', 'lostpointercapture']) ul.addEventListener(nome, (e) => { if (d && e.pointerId === d.id && (nome === 'pointercancel' || e.target === ul)) soltar(false); }); // o botão da roupa também avisa que perdeu o dedo, quando a lista o assume
  }

  const telas = {
    tema(p) {
      const m = p.partida;
      const n = p.nomes().length;
      const k = m.donos.length;
      p.tela('tema', `${cabecalho(p, m, tituloDaVez(m))}
        <div class="conteudo centro">
          <p class="apoio-forte">Qual assunto vai para o varal?</p>
          <div class="varal-assuntos">${m.assuntos.map((a, i) => `<button type="button" class="varal-assunto" data-jogada="assunto" data-i="${i}"><b>${p.esc(a.w)}</b>${regua(p, a)}</button>`).join('')}</div>
          <button type="button" class="botao pequeno" data-jogada="outros" ${m.trocou ? 'disabled' : ''}>${m.trocou ? 'Já trocaram nesta rodada' : 'Trocar os dois'}</button>
          <p class="apoio varal-nota">${n > DONOS ? `Desta vez escrevem: ${lista([...new Set(m.donos)].map((i) => p.esc(p.nome(i))))}. Todo mundo arruma!` : k > n ? `${k} cartas para ${n} pessoas: ${m.porPessoa === 2 ? 'duas para cada uma!' : 'alguém vai escrever duas!'}` : `${k} cartas nesta rodada.`}</p>
        </div>`, TELA());
    },
    espiar(p) {
      const m = p.partida;
      const c = m.turn;
      const outra = !m.mudando && c > 0 && m.donos[c - 1] === m.donos[c];
      p.tampa({
        i: m.donos[c], titulo: m.mudando ? 'Mudar a dica' : `Carta ${c + 1} de ${m.donos.length}`,
        rotulo: m.viu || m.mudando ? 'Esta carta é de' : outra ? 'Mais uma carta para' : 'Passe o celular para',
        html: () => p.carta({ rotulo: m.assunto.w, palavra: String(m.nums[c]), apoio: `1: ${m.assunto.de}. 100: ${m.assunto.ate}.` }),
        aviso: c > 0 && !m.viu && !m.mudando ? `Leia alto: “${m.dicas[c - 1]}” foi para o varal! Agora, os outros olham para o lado.` : undefined,
        botao: 'Escrever a dica', jogada: 'escrever', liberado: m.viu, faixa: '',
      });
    },
    escrever(p) {
      const m = p.partida;
      const c = m.turn;
      const prontas = m.mudando ? [] : m.ordem.map((x) => m.dicas[x]);
      p.tela('escrever', `${p.topo(m.mudando ? 'Mudar a dica' : 'Sua dica')}
        <div class="conteudo">
          <div class="cartao varal-cartao">
            <p class="varal-titulo">${p.esc(m.assunto.w)}</p>
            ${regua(p, m.assunto)}
            <label class="rotulo" for="varal-dica">${p.esc(dona(p, m, c))}, escreva algo que combine com o seu número</label>
            <input class="campo" id="varal-dica" maxlength="${LETRAS}" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" placeholder="Escreva a dica" value="${p.esc(m.dicas[c])}" aria-describedby="varal-erro">
            <p class="erro" id="varal-erro" role="alert" hidden></p>
            <p class="apoio">Uma coisa, uma pessoa, uma cena. Só não vale número!</p>
          </div>
          <div class="linha-botoes">
            <button type="button" class="botao pequeno" data-jogada="voltarAoNumero">${p.ic('olho')}<span>Rever número</span></button>
            <button type="button" class="botao pequeno" data-jogada="exemplos">Ver exemplos</button>
          </div>
          ${prontas.length ? `<div class="varal-prontas"><p class="apoio-forte">Já penduradas (ainda sem ordem)</p><ul>${prontas.map((d) => `<li>${p.esc(d)}</li>`).join('')}</ul></div>` : ''}
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="pendurar">${m.mudando ? 'Trocar a dica' : 'Pendurar'}</button>${m.mudando ? '<button type="button" class="botao pequeno largo" data-jogada="voltarSemMudar">Deixar como estava</button>' : ''}</footer>`, TELA());
      const campo = p.$('#varal-dica');
      if (campo) campo.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        campo.blur();
        p.$('[data-jogada="pendurar"]').click();
      });
    },
    varal(p) {
      const m = p.partida;
      p.tela('varal', `${cabecalho(p, m, 'Arrumem o varal')}
        <p class="varal-faixa">${p.esc(m.assunto.w)}</p>
        <div class="conteudo">
          ${ponta(p, 1, m.assunto.de)}
          <ol class="varal-linhas${m.ordem.length > 6 ? ' cheio' : ''}">${m.ordem.map((c) => roupa(p, m, c)).join('')}</ol>
          ${ponta(p, 100, m.assunto.ate)}
        </div>
        <p class="so-leitor varal-aviso" role="status"></p>
        <footer class="rodape">
          <div class="varal-acoes"><p class="apoio"></p>
            <button type="button" class="botao pequeno varal-seta" data-jogada="subir" aria-label="Subir a roupa">${p.ic('voltar')}</button>
            <button type="button" class="botao pequeno varal-seta desce" data-jogada="descer" aria-label="Descer a roupa">${p.ic('voltar')}</button>
            <button type="button" class="botao pequeno" data-jogada="mudarDica">Mudar dica</button></div>
          <button type="button" class="botao primario largo" data-jogada="fechar">Está em ordem!</button>
        </footer>`, TELA());
      medir();
      pintarVaral(p);
      ligarArraste(p);
    },
    revelar(p) {
      const m = p.partida;
      const k = m.ordem.length;
      const nums = naLinha(m);
      const fim = m.abertas === k;
      const fora = fim ? foraDeOrdem(nums) : [];
      const i = m.abertas - 1;
      const opa = (x) => x > 0 && x < m.abertas && nums[x] < nums[x - 1];
      const jaFoi = nums.some((_, x) => opa(x));
      const titulo = fim ? (fora.length ? 'Caiu roupa!' : 'Tudo em ordem!')
        : i < 0 ? 'Será que deu?' : opa(i) ? p.variar(['Opa!', 'Vixe!', 'Ih, trocou!'], i) : p.variar(jaFoi ? ['Essa ficou.', 'Segue o varal!', 'E a próxima?'] : ['Boa!', 'Segue firme!', 'Isso aí!', 'Que sintonia!'], i);
      const conta = !fora.length ? 'Nenhuma roupa fora do lugar.'
        : `${p.plural(fora.length, 'roupa fora do lugar', 'roupas fora do lugar')}${m.modo === 'vidas' ? `: menos ${p.plural(Math.min(fora.length, m.vidas), 'vida', 'vidas')}.` : '.'}`;
      const vez = i < 0 ? 'Contem até três e revelem!' : nums[i] === 100 ? 'Depois do 100? Ih...' : `${i === k - 2 ? 'Só falta uma! ' : ''}Agora tem de passar de ${nums[i]}!`;
      p.tela('revelar', `${cabecalho(p, m, titulo, Math.max(0, m.vidas - fora.length))}
        <p class="varal-faixa">${p.esc(m.assunto.w)}</p>
        <div class="conteudo">
          ${ponta(p, 1, m.assunto.de)}
          <ol class="varal-linhas${m.ordem.length > 6 ? ' cheio' : ''}">${m.ordem.map((c, x) => roupa(p, m, c, { vira: x < m.abertas, caiu: fora.includes(x), agora: x === i, opa: !fim && (opa(x) || opa(x + 1)) })).join('')}</ol>
          ${ponta(p, 100, m.assunto.ate)}
        </div>
        <footer class="rodape"><p class="rodape-nota" role="status">${fim ? `${conta} ${comentario(p, m, nums, fora)}` : vez}</p>
          <button type="button" class="botao primario largo" data-jogada="${fim ? 'seguir' : 'virar'}">${fim ? 'Continuar' : i < 0 ? 'Revelar a primeira' : i === k - 2 ? 'Revelar a última' : 'Revelar a próxima'}</button>
        </footer>`, TELA(fim ? 'varal-fechado' : ''));
      const cabeca = p.$('.titulo');
      if (cabeca && i >= 0) cabeca.setAttribute('aria-label', `${m.dicas[m.ordem[i]]}: ${nums[i]}. ${titulo}`);
      // No fim, rola até a última caída e volta à primeira: aparecem todas as que couberem.
      for (const x of fim && fora.length ? [fora.at(-1), fora[0]] : [Math.min(i + 1, k - 1)]) {
        const alvo = p.$$('.varal-peca')[x];
        if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ block: 'nearest' });
      }
    },
    total(p) {
      const m = p.partida;
      const frase = m.erros ? p.variar(['Passou raspando, mas passou!', 'Um remendo aqui, outro ali.', 'O varal balançou e ficou de pé.'], m.nivel)
        : p.variar(['Nem o vento derruba!', 'Vocês leem pensamento?', 'Roupa passada e dobrada!'], m.nivel);
      p.tela('total', `${p.topo(`Nível ${m.nivel} vencido!`)}
        <div class="conteudo centro">
          <div class="varal-cena">${arte('cena')}</div>
          <div class="cartao varal-cartao varal-placar">
            <p class="apoio-forte">${frase}</p>
            ${coracoes(p, m)}
            <p class="apoio">${m.ganhou ? 'Passar de nível devolveu 1 vida.' : 'Vidas cheias!'}</p>
          </div>
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="proximo">Ir para o nível ${m.nivel + 1}</button></footer>`, TELA());
    },
    resultado(p) {
      const m = p.partida;
      const venceu = m.fim === 'venceu';
      const fora = foraDeOrdem(naLinha(m)).map((x) => m.ordem[x]);
      const certa = m.ordem.slice().sort((a, b) => m.nums[a] - m.nums[b]);
      const marca = m.modo === 'rapida'
        ? (m.novo ? `Novo recorde: ${p.plural(m.serie, 'vitória seguida', 'vitórias seguidas')}!` : m.serie > 1 ? `${m.serie} vitórias seguidas!` : '')
        : m.novo && venceu ? 'Novo recorde da turma!' : m.novo ? `Melhor marca até agora: ${p.plural(m.nivel - 1, 'nível vencido', 'níveis vencidos')}!` : m.recorde ? `Recorde da turma: ${m.recorde.nivel === NIVEIS ? `os ${NIVEIS} níveis, com ${p.plural(m.recorde.vidas, 'vida', 'vidas')}` : p.plural(m.recorde.nivel, 'nível vencido', 'níveis vencidos')}` : '';
      p.resultado({
        titulo: m.modo === 'rapida' ? (venceu ? 'Varal perfeito!' : 'Caiu roupa do varal!') : venceu ? 'Varal completo!' : `O varal caiu no nível ${m.nivel}`,
        frase: venceu ? (m.modo === 'rapida' ? 'Todo mundo na mesma sintonia.' : `${NIVEIS} níveis vencidos, com ${p.plural(m.vidas, 'vida', 'vidas')} de sobra.`)
          : m.modo === 'rapida' ? `${p.plural(fora.length, 'roupa ficou', 'roupas ficaram')} fora do lugar.` : p.variar(['Acabaram as vidas da turma.', 'Zé Migué recolheu o que sobrou.', 'Choveu no varal da turma.'], m.nums[0]),
        mascote: venceu ? 'vitoria' : 'suspeito',
        cls: `varal-fim${venceu ? '' : ' varal-caiu'}`,
        html: `${marca ? `<p class="varal-recorde${m.novo && venceu ? ' novo' : ''}">${marca}</p>` : ''}
          <div class="cartao varal-cartao"><h3 class="subtitulo">A ordem certa</h3><p class="apoio">${p.esc(m.assunto.w)}</p>
          <ol class="varal-lista">${certa.map((c) => `<li class="${fora.includes(c) ? 'caiu' : ''}">${p.art.avatar(m.donos[c])}<span class="varal-texto"><b>${p.esc(m.dicas[c])}</b><small>${p.esc(dona(p, m, c))}${fora.includes(c) ? ', fora do lugar' : ''}</small></span><strong>${m.nums[c]}</strong></li>`).join('')}</ol></div>`,
      });
    },
  };

  // ---------- jogadas ----------
  // A rápida se decide na última roupa: sair antes de tocar em Continuar não salva a série.
  function contarSerie(p, venceu) {
    const serie = venceu ? Math.min(9999, seguidas(p) + 1) : 0;
    const maior = maiorSerie(p);
    p.guardar({ seguidas: serie, serie: Math.max(serie, maior) });
    return { serie, novo: serie > 1 && serie > maior };
  }
  // Grava o recorde a cada nível vencido. Devolve se passou o que havia no começo da partida.
  function anotar(p, feito) {
    if (melhor(feito, lerRecorde(p.ajustes().recorde))) p.guardar({ recorde: feito });
    return melhor(feito, p.partida.recorde);
  }
  function encerrar(p, fim) {
    const m = p.partida;
    m.fim = fim;
    if (m.modo === 'vidas') m.novo = anotar(p, fim === 'venceu' ? { nivel: NIVEIS, vidas: m.vidas } : { nivel: m.nivel - 1, vidas: 0 });
    p.pontuar(p.nomes().map(() => 0), m.novo ? 'recorde' : fim === 'caiu' ? 'impostor' : 'grupo', m.novo ? [60, 40, 160] : 60); // cooperativo: ninguém pontua
  }
  const acoes = {
    comecar: (p) => p.comecar(),
    assunto(p, el) {
      const a = p.partida.assuntos[Number(el.dataset.i)];
      if (a) p.ir('espiar', { assunto: a, turn: 0, viu: false });
    },
    outros(p) {
      if (!p.partida.trocou) p.ir('tema', { assuntos: sortearAssuntos(p), trocou: true });
    },
    escrever: (p) => p.ir('escrever', { viu: true }),
    voltarAoNumero(p) {
      const m = p.partida;
      const campo = p.$('#varal-dica');
      if (campo) m.dicas[m.turn] = limpa(campo.value); // o rascunho não se perde
      p.ir('espiar', m.mudando && !m.dicas[m.turn] ? { dicas: m.dicas.map((d, i) => (i === m.turn ? m.antiga : d)) } : {});
    },
    exemplos(p) {
      const a = p.partida.assunto;
      return p.dialog({
        title: 'Para dar uma ideia',
        body: `<ul class="varal-exemplos">${['Perto do 1', 'No meio', 'Perto do 100'].map((t, i) => `<li><small>${t}</small><b>${p.esc(a.ex[i])}</b></li>`).join('')}</ul><p class="apoio">São iguais para todo mundo. Travou? Peça ajuda à turma, sem dizer o número.</p>`,
        buttons: [{ text: 'Entendi', value: 'ok', cls: 'primario' }],
      });
    },
    pendurar(p, el) {
      const m = p.partida;
      const campo = p.$('#varal-dica');
      const dica = limpa(campo ? campo.value : el.dataset.dica);
      const ruim = defeito(dica);
      if (ruim) {
        const erro = p.$('#varal-erro');
        if (erro) { erro.textContent = ruim; erro.hidden = false; }
        if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); }
        if (erro && erro.scrollIntoView) erro.scrollIntoView({ block: 'nearest' });
        return;
      }
      const dicas = m.dicas.map((d, i) => (i === m.turn ? dica : d));
      if (m.mudando) return p.ir('varal', { dicas, mudando: false, viu: false, foco: m.turn, antiga: '' });
      const ordem = m.ordem.concat(m.turn);
      if (m.turn < m.donos.length - 1) return p.ir('espiar', { dicas, ordem, viu: false, turn: m.turn + 1 });
      p.ir('varal', { dicas, ordem: p.embaralhar(ordem), viu: false, foco: -1 });
    },
    tocar(p, el) {
      const m = p.partida;
      const c = Number(el.dataset.c);
      m.foco = m.foco === c ? -1 : c;
      p.salvar();
      pintarVaral(p);
    },
    subir: (p) => mover(p, -1),
    descer: (p) => mover(p, 1),
    voltarSemMudar(p) {
      const m = p.partida;
      if (m.mudando) p.ir('varal', { dicas: m.dicas.map((d, i) => (i === m.turn ? m.antiga : d)), mudando: false, viu: false, antiga: '' });
    },
    async mudarDica(p) {
      if (p.partida.foco < 0) return;
      const quem = dona(p, p.partida, p.partida.foco);
      if (!await p.confirmar('Mudar a dica?', `Passe o celular para ${quem}. Só ${quem} pode ver o número de novo.`, 'Mudar', 'Deixar assim')) return;
      const m = p.partida;
      if (!m || m.stage !== 'varal' || m.foco < 0) return;
      p.ir('espiar', { turn: m.foco, mudando: true, viu: false, antiga: m.dicas[m.foco] });
    },
    async fechar(p) {
      if (!await p.confirmar('Fechar o varal?', 'Depois disso, ninguém mexe mais!', 'Revelar', 'Ainda não')) return;
      if (p.partida && p.partida.stage === 'varal') p.ir('revelar', { abertas: 0, foco: -1 });
    },
    virar(p) {
      const m = p.partida;
      if (m.abertas >= m.ordem.length) return;
      const nums = naLinha(m);
      const x = m.abertas;
      const ultima = x === nums.length - 1;
      if (m.modo === 'rapida' && x > 0 && nums[x] < nums[x - 1]) p.guardar({ seguidas: 0 }); // já perdeu: sair agora não salva a série
      p.ir('revelar', { abertas: x + 1, ...(ultima && m.modo === 'rapida' ? contarSerie(p, !foraDeOrdem(nums).length) : {}) });
      if (x > 0 && nums[x] < nums[x - 1]) p.som('errado', [60, 40, 60], BATIDA);
      else if (ultima && foraDeOrdem(nums).length) p.som('errado', [60, 40, 60], BATIDA);
      else p.som('certo', 30, BATIDA);
    },
    seguir(p) {
      const m = p.partida;
      if (m.stage !== 'revelar' || m.abertas < m.ordem.length) return;
      m.erros = foraDeOrdem(naLinha(m)).length;
      if (m.modo === 'rapida') return encerrar(p, m.erros ? 'caiu' : 'venceu');
      m.vidas = Math.max(0, m.vidas - m.erros);
      if (!m.vidas) return encerrar(p, 'caiu');
      if (m.nivel === NIVEIS) return encerrar(p, 'venceu');
      anotar(p, { nivel: m.nivel, vidas: 0 });
      const ganhou = m.vidas < m.maximo;
      p.ir('total', { vidas: m.vidas + (ganhou ? 1 : 0), ganhou });
      p.som('nivel', [40, 40, 80]);
    },
    proximo(p) {
      const m = p.partida;
      if (m.stage === 'total') p.ir('tema', rodada(p, { ...m, nivel: m.nivel + 1 }));
    },
  };

  const explica = (p, modo) => (modo === 'vidas'
    ? `${NIVEIS} níveis, cada um mais apertado. São ${vidasDe(p.nomes().length)} vidas: roupa que cai custa uma, nível vencido devolve uma.`
    : 'Um varal só. Caiu uma roupa, acabou!');

  (PF.jogos = PF.jogos || {}).varal = {
    id: 'varal',
    nome: 'Varal',
    frase: 'Do menor ao maior!',
    regras: [
      'A turma joga junto, contra o jogo. Escolham um assunto, como “Tamanho dos bichos”.',
      'Cada pessoa vê um número secreto. No assunto dos bichos, 1 é minúsculo e 100 é gigante.',
      'Escreva uma dica que combine com ele: 95 pode ser “Baleia”; 10, “Joaninha”. Número não vale!',
      'Celular na mesa! Conversem e arrastem as roupas: perto do 1 em cima, perto do 100 embaixo. Ninguém diz o número.',
      'Revelem uma a uma. Roupa fora do lugar cai!',
      'Rápida: um varal, sem errar. Com vidas: 5 níveis, e cada roupa que cai custa uma vida.',
    ],
    arte: () => arte('cartaz'),
    ajustes(p) {
      const modo = doModo(p);
      const dupla = cabeDupla(p.nomes().length);
      p.tela('ajustes', `${p.topo('Varal')}
        <div class="conteudo centro">
          <div class="varal-cena">${arte('cena')}</div>
          <div class="cartao">
            <h3 class="subtitulo" id="varal-modo">Tipo de partida</h3>
            ${p.segmentos('modo', [['rapida', 'Rápida'], ['vidas', 'Com vidas']], modo, 'varal-modo')}
            <p class="apoio varal-explica" role="status">${explica(p, modo)}</p>
          </div>
          ${dupla ? `<div class="cartao varal-dupla"${modo === 'vidas' ? ' hidden' : ''}>
            <h3 class="subtitulo" id="varal-por">Cartas por pessoa</h3>
            ${p.segmentos('porPessoa', [['1', 'Uma'], ['2', 'Duas']], porPessoa(p), 'varal-por')}
          </div>` : ''}
          ${tem18(p) ? `<div class="cartao">${p.interruptor('adulto', 'Usar o pacote 18+', 'Um dos dois assuntos vem dele. Só vale neste jogo.', usa18(p))}</div>` : ''}
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="comecar">Esticar o varal</button></footer>`, TELA());
    },
    mudou(p, campo) {
      if (campo.name === 'modo') {
        p.guardar({ modo: campo.value });
        p.$('.varal-explica').textContent = explica(p, campo.value);
        const dupla = p.$('.varal-dupla');
        if (dupla) dupla.hidden = campo.value === 'vidas';
      } else if (campo.name === 'porPessoa') p.guardar({ porPessoa: Number(campo.value) });
      else if (campo.name === 'adulto') p.guardar({ adulto: campo.checked });
    },
    nova(p) {
      const n = p.nomes().length;
      const modo = doModo(p);
      const maximo = vidasDe(n);
      return {
        stage: 'tema',
        ...rodada(p, {
          modo, nivel: 1, porPessoa: modo === 'rapida' ? porPessoa(p) : 1, maximo, vidas: maximo, dobros: p.nomes().map(() => 0),
          recorde: lerRecorde(p.ajustes().recorde), serie: 0, novo: false, ganhou: false, fim: '', antiga: '',
        }),
      };
    },
    valida, telas, acoes,
    _teste: { foraDeOrdem, defeito, quantas, vidasDe, sortearNumeros },
  };
})(globalThis);
