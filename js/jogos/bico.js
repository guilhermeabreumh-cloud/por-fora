// Bico Calado: todos contra o jogo. Cada dono dá uma dica para a sua palavra e a turma descobre qual é.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});
  const TEMPO = 150;
  const OPCOES = 4;
  const TROCAS = 2;
  const arte = (nome) => (PF.arteJogos ? PF.arteJogos[nome]('bico') : nome === 'cartaz' ? '<svg viewBox="0 0 160 160"></svg>' : '');
  const BATIDA = 220; // a verdade acaba de virar e o selo bate: animações bico-vira e bico-carimba, no CSS
  const TELA = () => ({ cor: arte('cor') });

  // ---------- regras ----------
  const norma = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const partes = (s) => norma(s).split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !['dos', 'das', 'com', 'uma', 'que', 'para'].includes(x));
  // Mesma palavra ou mesma família: Dança e Dançarina, Pesca e Pescador.
  const raiz = (s) => (s.length > 5 ? s.slice(0, 5) : s.replace(/s$/, ''));
  const guardadas = new Map(); // as mesmas palavras são comparadas centenas de vezes por rodada
  function familia(s) {
    if (!guardadas.has(s)) guardadas.set(s, new Set([norma(s), ...partes(s).map(raiz)]));
    return guardadas.get(s);
  }
  const parentes = (a, b) => { const f = familia(b); return [...familia(a)].some((x) => f.has(x)); };
  const sosias = (a, b) => norma(a.s || '') === norma(b.w) || norma(b.s || '') === norma(a.w) || parentes(a.w, b.w);

  const quantosDonos = (n) => (n > 6 ? 5 : n);
  const tamanho = (donos, nivel) => donos + (nivel >= 3 ? 5 : 3);
  const limite = (donos) => (donos >= 5 ? 2 : 1);
  const certos = (m) => m.marcas.filter((k, i) => k === m.alvo[i]).length;
  const passou = (m) => m.donos.length - certos(m) <= limite(m.donos.length);

  // 18+: a chave geral mora no app; este jogo só usa o pacote se a turma ligar também aqui.
  const tem18 = (p) => p.temas().some((t) => t.id === 'festa18');
  const usa18 = (p) => tem18(p) && p.ajustes().adulto === true;

  function semRepetir(words) {
    const ja = new Set();
    return words.filter(({ w }) => { const k = norma(w); return k && !ja.has(k) && ja.add(k); });
  }
  function escolherTema(p, precisa, atual) {
    const todos = p.temas().filter((t) => t.id !== 'festa18' || usa18(p)).map((t) => ({ id: t.id, nome: t.nome, words: semRepetir(t.words) })).filter((t) => t.words.length >= precisa);
    const outros = todos.filter((t) => t.id !== atual);
    const lista = outros.length ? outros : todos;
    const { w } = p.sortear('temas', lista.map((t) => ({ w: t.id })));
    return lista.find((t) => t.id === w);
  }
  function montarQuadro(p, tema, n, nivel, usadas) {
    const quadro = [];
    const por = (serve) => {
      for (const x of p.embaralhar(tema.words)) if (quadro.length < n && !quadro.includes(x) && serve(x)) quadro.push(x);
    };
    const nova = (x) => !usadas.includes(norma(x.w));
    if (nivel === 1) por((x) => nova(x) && !quadro.some((y) => sosias(x, y)));
    por(nova);
    por(() => true);
    return p.embaralhar(quadro);
  }
  // Dicas do baralho que ainda não apareceram e não entregam nenhuma palavra do quadro.
  function tirarDicas(p, r, n) {
    const naMesa = new Set(r.opcoes.flat().concat(r.dica.filter(Boolean)).map(norma));
    const doQuadro = new Set(r.quadro.flatMap((w) => [...familia(w)]));
    const cabem = PF.conteudo.bico.dicas.filter((d) => !naMesa.has(norma(d)) && ![...familia(d)].some((x) => doQuadro.has(x)));
    const livres = () => cabem.filter((d) => !r.vistas.includes(d));
    if (livres().length < n) r.vistas = [];
    const saem = p.embaralhar(livres()).slice(0, n);
    r.vistas = r.vistas.concat(saem);
    return saem;
  }
  // Com 7 ou mais, joga quem espera há mais tempo; a fila vale de uma partida para a outra.
  function escolherDonos(p) {
    const nomes = p.nomes();
    const n = quantosDonos(nomes.length);
    if (n === nomes.length) return nomes.map((_, i) => i);
    const salva = p.ajustes().fila;
    const antiga = Array.isArray(salva) ? salva : [];
    const fila = [...p.embaralhar(nomes.filter((x) => !antiga.includes(x))), ...antiga.filter((x, i) => nomes.includes(x) && antiga.indexOf(x) === i)];
    p.guardar({ fila: [...fila.slice(n), ...fila.slice(0, n)] });
    return fila.slice(0, n).map((x) => nomes.indexOf(x)).sort((a, b) => a - b);
  }
  // refazer: { donos, tema } troca só o quadro, sem gastar a vez de ninguém na fila.
  function rodada(p, nivel, antes, refazer = {}) {
    const donos = refazer.donos || escolherDonos(p);
    const n = donos.length;
    const precisa = tamanho(n, nivel);
    const pedido = refazer.tema && p.temas().find((t) => t.id === refazer.tema);
    const tema = pedido && semRepetir(pedido.words).length >= precisa
      ? { ...pedido, words: semRepetir(pedido.words) } : escolherTema(p, precisa, antes && antes.tema.id);
    const palavras = montarQuadro(p, tema, tamanho(n, nivel), nivel, antes ? antes.usadas : []);
    const r = {
      nivel, turn: 0, timer: null, donos,
      tema: { id: tema.id, nome: tema.nome },
      quadro: palavras.map((x) => x.w),
      alvo: p.embaralhar(palavras.map((_, k) => k)).slice(0, n),
      opcoes: [], dica: donos.map(() => null), pre: null, trocas: TROCAS, viu: false,
      marcas: donos.map(() => null), foco: 0, abertas: 0, virada: false,
      vistas: antes ? antes.vistas : [],
      usadas: (antes ? antes.usadas : []).concat(palavras.map((x) => norma(x.w))),
    };
    // A dica original: para todos no nível 1, para metade no 2, para ninguém do 3 em diante.
    const comOriginal = p.embaralhar(donos.map((_, i) => i)).slice(0, nivel === 1 ? n : nivel === 2 ? Math.ceil(n / 2) : 0);
    const originais = donos.map(() => '');
    comOriginal.forEach((i) => {
      const serve = (h) => h && !r.quadro.some((w) => parentes(h, w)) && !originais.some((o) => norma(o) === norma(h));
      originais[i] = p.embaralhar([].concat(palavras[r.alvo[i]].h || '').map((h) => h.trim())).find(serve) || '';
    });
    donos.forEach((_, i) => {
      const h = originais[i];
      const mesa = { ...r, opcoes: r.opcoes.concat([originais]) };
      const outras = tirarDicas(p, mesa, OPCOES - (h ? 1 : 0));
      r.vistas = mesa.vistas;
      r.opcoes.push(p.embaralhar(h ? [h, ...outras] : outras));
    });
    return r;
  }

  const inteiro = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const lerRecorde = (r) => (r && inteiro(r.nivel, 1, 999) && inteiro(r.acertos, 0, 9999) ? { nivel: r.nivel, venceu: r.venceu === true, acertos: r.acertos } : null);
  const vale = (r) => r.nivel * 2 + (r.venceu ? 1 : 0);
  const melhor = (a, b) => !b || vale(a) > vale(b) || (vale(a) === vale(b) && a.acertos > b.acertos);

  const bateuRecorde = (m) => m.acertos > 0 && melhor({ nivel: m.nivel, venceu: m.fim !== 'caiu', acertos: m.acertos }, m.recorde);

  function valida(m) {
    const texto = (s) => typeof s === 'string' && s.trim() !== '';
    const lista = (v, n, ok) => Array.isArray(v) && v.length === n && v.every(ok);
    const unicos = (v) => new Set(v).size === v.length;
    const n = quantosDonos(m.names.length);
    if (!inteiro(m.nivel, 1, 999) || !m.tema || !texto(m.tema.id) || !texto(m.tema.nome)) return false;
    const q = tamanho(n, m.nivel);
    if (!lista(m.donos, n, (i) => inteiro(i, 0, m.names.length - 1)) || !unicos(m.donos)) return false;
    if (!lista(m.quadro, q, texto) || !unicos(m.quadro.map(norma))) return false;
    if (!lista(m.alvo, n, (k) => inteiro(k, 0, q - 1)) || !unicos(m.alvo)) return false;
    if (!lista(m.opcoes, n, (o) => lista(o, OPCOES, texto) && unicos(o))) return false;
    if (!lista(m.dica, n, (d) => d === null || texto(d)) || !lista(m.marcas, n, (k) => k === null || inteiro(k, 0, q - 1))) return false;
    if (!unicos(m.marcas.filter((k) => k !== null))) return false;
    if (!inteiro(m.turn, 0, n - 1) || !inteiro(m.foco, 0, n - 1) || !inteiro(m.abertas, 0, n - 1)) return false;
    if (!inteiro(m.trocas, 0, TROCAS) || !inteiro(m.acertos, 0, 9999) || !(m.pre === null || inteiro(m.pre, 0, OPCOES - 1))) return false;
    if (typeof m.virada !== 'boolean' || typeof m.viu !== 'boolean') return false;
    if (![m.vistas, m.usadas].every((v) => Array.isArray(v) && v.every(texto))) return false;
    if (m.recorde !== null && !lerRecorde(m.recorde)) return false;
    const dadas = { quadro: 0, espiar: m.turn, escolher: m.turn }[m.stage];
    if (!m.dica.slice(0, dadas === undefined ? n : dadas).every(texto)) return false;
    return m.stage !== 'resultado' || ['caiu', 'parou'].includes(m.fim);
  }

  // ---------- pedaços de tela ----------
  const fichas = (p, m) => `<ul class="bico-fichas">${m.quadro.map((w) => `<li class="bico-ficha">${p.esc(w)}</li>`).join('')}</ul>`;
  const selo = (p, ok) => `<span class="bico-selo ${ok ? 'certo' : 'errado'}">${ok ? `${p.ic('check')}Certo` : `<span class="icone-x">${p.ic('mais')}</span>Errado`}</span>`;
  const resumo = (p, m) => `<ul class="bico-resumo">${m.donos.map((d, i) => {
    const ok = m.marcas[i] === m.alvo[i];
    return `<li>${p.art.avatar(d)}<span class="bico-linha"><b>${p.esc(m.dica[i])}</b><span>${p.esc(m.quadro[m.alvo[i]])}</span></span>
      <span class="bico-ponto ${ok ? 'certo' : 'errado'}" role="img" aria-label="${ok ? 'Certo' : 'Errado'}">${p.ic(ok ? 'check' : 'mais')}</span></li>`;
  }).join('')}</ul>`;
  const recordeTexto = (p, r) => `nível ${r.nivel}, ${p.plural(r.acertos, 'acerto', 'acertos')}`;

  // Atualiza a mesa sem trocar de tela: o toque seguinte vale na hora.
  function pintarMesa(p) {
    const m = p.partida;
    p.$$('.bico-dono').forEach((el, i) => {
      const w = m.marcas[i] === null ? '' : m.quadro[m.marcas[i]];
      const pintado = el.hasAttribute('aria-pressed'); // a primeira pintura da tela não anima
      el.classList.toggle('bico-pula', pintado && i === m.foco && el.getAttribute('aria-pressed') !== 'true');
      el.classList.toggle('bico-encaixa', pintado && Boolean(w) && el.querySelector('.bico-vaga').textContent !== w);
      el.setAttribute('aria-pressed', String(i === m.foco));
      el.setAttribute('aria-label', `${p.nome(m.donos[i])}, dica ${m.dica[i]}. ${w ? `Palavra: ${w}` : 'Sem palavra'}`);
      el.querySelector('.bico-vaga').textContent = w || '?';
      el.classList.toggle('ligado', Boolean(w));
    });
    p.$$('.bico-palavra').forEach((el, k) => {
      const i = m.marcas.indexOf(k);
      el.classList.toggle('usada', i >= 0);
      el.classList.toggle('minha', i === m.foco);
      if (i >= 0) el.style.setProperty('--bico-dono', p.art.cor(m.donos[i])); else el.style.removeProperty('--bico-dono');
      el.setAttribute('aria-label', `${m.quadro[k]}${i >= 0 ? `, com ${p.nome(m.donos[i])}` : ''}`);
    });
    const calado = p.$('.bico-calado span');
    if (calado) calado.textContent = `${p.nome(m.donos[m.foco])}, bico calado!`;
    const botao = p.$('[data-jogada="conferir"]');
    if (botao) {
      const faltam = m.marcas.filter((k) => k === null).length;
      botao.disabled = faltam > 0 && !esgotado(m);
      botao.textContent = botao.disabled ? p.plural(faltam, 'dica sem palavra', 'dicas sem palavra') : 'Conferir';
    }
  }
  // A palavra voa do quadro até a vaga da dica. Só enfeite: a mesa já está gravada e pintada.
  function voar(p, el, i) {
    const vaga = p.$$('.bico-vaga')[i];
    if (!vaga || !el.animate || g.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tela = el.closest('.screen');
    const [a, b, t] = [el, vaga, tela].map((x) => x.getBoundingClientRect());
    const voa = document.createElement('span');
    voa.className = 'bico-voa';
    voa.setAttribute('aria-hidden', 'true');
    voa.textContent = el.textContent;
    voa.style.cssText = `left:${a.left - t.left}px;top:${a.top - t.top}px;width:${a.width}px;height:${a.height}px;background-color:${p.art.cor(p.partida.donos[i])}`;
    tela.appendChild(voa);
    const x = b.left + b.width / 2 - a.left - a.width / 2;
    const y = b.top + b.height / 2 - a.top - a.height / 2;
    voa.animate([{ transform: 'scale(1.08)' }, { transform: `translate(${x}px, ${y}px) scale(.7)` }], { duration: 200, easing: 'cubic-bezier(.4, 0, .5, 1)' }).onfinish = () => voa.remove();
  }
  const esgotado = (m) => Boolean(m.timer && m.timer.rang);
  let ultimo = { k: -1, em: 0 }; // o segundo toque de um toque duplo não passa a palavra adiante

  const telas = {
    quadro(p) {
      const m = p.partida;
      const n = m.donos.length;
      const max = limite(n);
      const adulto = usa18(p) || m.tema.id === 'festa18';
      p.tela('quadro', `${p.topo(`Nível ${m.nivel}`)}
        <div class="conteudo centro">
          ${m.nivel === 1 && tem18(p) ? `<div class="cartao bico-adulto">${p.interruptor('adulto', 'Usar o pacote 18+', 'Balada e ressaca nos quadros. Só vale neste jogo.', adulto)}</div>
          ${adulto ? '<p class="selo bico-selo18">Pacote 18+ ligado</p>' : ''}` : ''}
          <p class="bico-tema">${p.esc(m.tema.nome)}</p>
          ${fichas(p, m)}
          <p class="apoio-forte">${n < p.nomes().length ? 'Estas pessoas dão as dicas. Todo mundo decifra!' : 'Cada pessoa vai ganhar uma destas palavras.'}</p>
          ${n < p.nomes().length ? `<ul class="bico-donos">${m.donos.map((i) => `<li>${p.art.avatar(i)}<span>${p.esc(p.nome(i))}</span></li>`).join('')}</ul>` : ''}
          <p class="apoio bico-regra">${max === 1 ? 'Para passar, no máximo 1 erro.' : 'Para passar, no máximo 2 erros.'}</p>
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="distribuir">Distribuir as palavras</button></footer>`, TELA());
    },
    espiar(p) {
      const m = p.partida;
      const i = m.turn;
      p.tampa({
        i: m.donos[i], titulo: `Palavra ${i + 1} de ${m.donos.length}`,
        rotulo: m.viu ? 'Esta palavra é de' : 'Passe o celular para',
        html: () => p.carta({ rotulo: 'Sua palavra é', palavra: m.quadro[m.alvo[i]], apoio: 'Guarde bem. Bico calado!' }),
        botao: 'Escolher a dica', jogada: 'escolher', liberado: m.viu, faixa: m.tema.id,
      });
    },
    escolher(p) {
      const m = p.partida;
      p.tela('escolher', `${p.topo('Sua dica')}
        <div class="conteudo centro">
          <p class="apoio-forte">${p.esc(p.nome(m.donos[m.turn]))}, qual combina mais com a sua palavra?</p>
          <div class="bico-dicas" role="group" aria-label="Dicas">${m.opcoes[m.turn].map((d, k) => `<button type="button" class="botao bico-dica" data-jogada="marcar" data-k="${k}" aria-pressed="${m.pre === k}">${p.esc(d)}</button>`).join('')}</div>
          <div class="linha-botoes">
            <button type="button" class="botao pequeno" data-jogada="rever">${p.ic('olho')}<span>Rever palavra</span></button>
            <button type="button" class="botao pequeno" data-jogada="trocar" ${m.trocas ? '' : 'disabled'} aria-label="Trocar as 4 dicas. ${p.plural(m.trocas, 'troca', 'trocas')} para a turma toda"><span>${m.trocas ? `Trocar dicas (${m.trocas})` : 'Sem trocas'}</span></button>
          </div>
          <div class="bico-lembrete"><p class="apoio">O quadro da turma</p>${fichas(p, m)}</div>
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="dar" ${m.pre === null ? 'disabled' : ''}>Dar esta dica</button></footer>`, TELA());
    },
    mesa(p) {
      p.tela('mesa', `${p.topo('Celular na mesa!')}
        <div class="conteudo centro">
          <div class="bico-cena">${arte('cena')}</div>
          <div class="cartao bico-cartao"><p class="apoio-forte">Liguem cada dica a uma palavra em 2 minutos e meio.</p>
          <p class="apoio">Falaram da sua dica? Nem pio, nem careta!</p></div>
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="valer">Valendo!</button></footer>`, TELA());
    },
    decifrar(p) {
      const m = p.partida;
      p.tela('decifrar', `${p.topo('Decifrem!')}
        <div class="bico-tempo">${p.relogio(TEMPO, { rotulo: 'Tempo para decifrar' })}</div>
        <div class="conteudo">
          <p class="bico-calado" aria-live="polite">${p.art.icone('mudo')}<span></span></p>
          <div class="bico-mesa" role="group" aria-label="Pessoas e dicas">${m.donos.map((d, i) => `<button type="button" class="bico-dono" data-jogada="dono" data-i="${i}" style="--bico-dono:${p.art.cor(d)}">
            <span class="bico-nome">${p.art.avatar(d)}<span>${p.esc(p.nome(d))}</span></span><b>${p.esc(m.dica[i])}</b><span class="bico-vaga">?</span></button>`).join('')}</div>
          <div class="bico-palavras" role="group" aria-label="Palavras do quadro">${m.quadro.map((w, k) => `<button type="button" class="bico-palavra" data-jogada="palavra" data-k="${k}">${p.esc(w)}</button>`).join('')}</div>
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="conferir" disabled></button></footer>`, TELA());
      pintarMesa(p);
      p.correr(() => p.ir('revelar', { abertas: 0, virada: false, timer: null, tempo: true }));
    },
    revelar(p) {
      const m = p.partida;
      const i = m.abertas;
      const ok = m.marcas[i] === m.alvo[i];
      const ultima = i === m.donos.length - 1;
      const reacao = ok ? ['Acertaram!', 'Na mosca!', 'Isso aí, turma!', 'Que sintonia!'] : ['Ih, não era!', 'Passou longe!', 'Quase, hein?', 'Essa enganou!'];
      p.tela('revelar', `${p.topo(m.virada ? p.variar(reacao, m.nivel + i) : m.tempo && !i ? 'Acabou o tempo!' : 'Será que foi?')}
        <div class="conteudo centro">
          <ol class="bico-trilha">${m.donos.map((_, k) => {
            const aberta = k < i || (k === i && m.virada);
            const bom = m.marcas[k] === m.alvo[k];
            return `<li class="bico-ponto ${aberta ? (bom ? 'certo' : 'errado') : k === i ? 'agora' : ''}" aria-label="${aberta ? (bom ? 'Certo' : 'Errado') : 'Fechada'}">${aberta ? p.ic(bom ? 'check' : 'mais') : ''}</li>`;
          }).join('')}</ol>
          <div class="cartao bico-cartao bico-revela">
            <div class="bico-quem">${p.art.avatar(m.donos[i])}<span>${p.esc(p.nome(m.donos[i]))} deu a dica</span></div>
            <p class="palavra-revelada">${p.esc(m.dica[i])}</p>
            <p class="bico-marcaram">Vocês ${m.marcas[i] === null ? 'não marcaram <b>nada</b>' : `marcaram <b>${p.esc(m.quadro[m.marcas[i]])}</b>`}</p>
          </div>
          ${m.virada
            ? `<div class="bico-verdade ${ok ? 'certo' : 'errado'}" role="status"><small>A palavra era</small><p class="palavra-revelada">${p.esc(m.quadro[m.alvo[i]])}</p>${selo(p, ok)}</div>`
            : '<div class="bico-verdade fechada"><small>A palavra era</small><p class="palavra-revelada" aria-hidden="true">? ? ?</p></div>'}
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="${m.virada ? 'seguir' : 'virar'}">${m.virada ? (ultima ? 'Ver o total' : 'Próxima dica') : 'Revelar'}</button></footer>`, { ...TELA(), cls: m.virada ? 'bico-virada' : '' });
    },
    total(p) {
      const m = p.partida;
      const n = m.donos.length;
      const nota = m.nivel === 1 ? 'Agora as dicas ficam mais tortas.' : m.nivel === 2 ? 'O quadro cresce e as dicas entortam de vez.'
        : p.variar(['Tema novo, mesma encrenca.', 'Tá fácil? Então segura essa!', 'Zé Migué duvida do próximo.', 'Bico afiado! Vamos de novo.'], m.nivel - 3);
      p.tela('total', `${p.topo(`Nível ${m.nivel} vencido!`)}
        <div class="conteudo centro">
          <p class="bico-placar"><b>${certos(m)}</b> de ${n}</p>
          <div class="cartao bico-cartao">${resumo(p, m)}</div>
          <p class="apoio-forte">${nota}</p>
        </div>
        <footer class="rodape">
          <button type="button" class="botao primario largo" data-jogada="subir">Ir para o nível ${m.nivel + 1}</button>
          <button type="button" class="botao pequeno largo" data-jogada="parar">Parar por aqui</button>
        </footer>`, TELA());
    },
    resultado(p) {
      const m = p.partida;
      const caiu = m.fim === 'caiu';
      const novo = bateuRecorde(m);
      const consolo = p.variar(['Aqueçam o bico e tentem de novo!', 'Nem Zé Migué entendeu as dicas.', 'Bico calado demais desta vez!'], m.quadro.join('').length);
      p.resultado({
        titulo: caiu ? `Chegaram ao nível ${m.nivel}` : `Nível ${m.nivel} no papo!`,
        frase: `${p.plural(m.acertos, 'acerto', 'acertos')} da turma na partida.`,
        mascote: caiu ? 'suspeito' : 'vitoria',
        cls: `bico-fim${caiu && !novo ? ' bico-caiu' : ''}`,
        html: `<p class="bico-recorde${novo ? ' novo' : ''}">${novo ? 'Novo recorde da turma!' : m.recorde ? `Recorde da turma: ${recordeTexto(p, m.recorde)}` : consolo}</p>
          <div class="cartao bico-cartao"><h3 class="subtitulo">Última rodada: ${certos(m)} de ${m.donos.length}</h3>${resumo(p, m)}</div>`,
      });
    },
  };

  // ---------- jogadas ----------
  function encerrar(p, fim) {
    p.partida.fim = fim;
    const recorde = bateuRecorde(p.partida);
    p.pontuar(p.nomes().map(() => 0), recorde ? 'recorde' : fim === 'caiu' ? 'impostor' : 'grupo', recorde ? [60, 40, 160] : 60); // cooperativo: ninguém pontua
  }
  const acoes = {
    distribuir: (p) => p.ir('espiar'),
    escolher: (p) => p.ir('escolher', { viu: true }),
    rever: (p) => p.ir('espiar'),
    marcar(p, el) {
      const m = p.partida;
      m.pre = Number(el.dataset.k);
      p.salvar();
      p.$$('.bico-dica').forEach((b, k) => b.setAttribute('aria-pressed', String(k === m.pre)));
      const botao = p.$('[data-jogada="dar"]');
      if (botao) botao.disabled = false;
    },
    trocar(p) {
      const m = p.partida;
      if (!m.trocas) return;
      const r = { ...m };
      const novas = tirarDicas(p, r, OPCOES);
      p.ir('escolher', { opcoes: m.opcoes.map((o, i) => (i === m.turn ? novas : o)), vistas: r.vistas, trocas: m.trocas - 1, pre: null });
    },
    dar(p) {
      const m = p.partida;
      if (m.pre === null) return;
      const dica = m.dica.map((d, i) => (i === m.turn ? m.opcoes[i][m.pre] : d));
      const fim = m.turn === m.donos.length - 1;
      p.ir(fim ? 'mesa' : 'espiar', { dica, pre: null, viu: false, turn: fim ? m.turn : m.turn + 1 });
    },
    valer(p) {
      p.ir('decifrar', { timer: null, foco: 0 });
      p.som('ja', 60);
    },
    dono(p, el) {
      p.partida.foco = Number(el.dataset.i);
      ultimo = { k: -1, em: 0 };
      p.salvar();
      pintarMesa(p);
    },
    palavra(p, el) {
      const m = p.partida;
      const k = Number(el.dataset.k);
      const agora = Date.now();
      if (esgotado(m) || (ultimo.k === k && agora - ultimo.em < 450)) return;
      ultimo = { k, em: agora };
      const dono = m.marcas.indexOf(k);
      const vez = m.foco;
      if (dono === m.foco) m.marcas[m.foco] = null;
      else {
        if (dono >= 0) m.marcas[dono] = m.marcas[m.foco]; // troca as duas de lugar
        m.marcas[m.foco] = k;
        const n = m.donos.length;
        for (let j = 1; j < n; j++) if (m.marcas[(m.foco + j) % n] === null) { m.foco = (m.foco + j) % n; break; }
      }
      p.salvar();
      pintarMesa(p);
      if (dono !== vez) voar(p, el, vez);
    },
    conferir(p) {
      const m = p.partida;
      if (m.marcas.includes(null) && !esgotado(m)) return;
      p.ir('revelar', { abertas: 0, virada: false, tempo: false, timer: null });
    },
    virar(p) {
      const m = p.partida;
      if (m.virada) return;
      p.ir('revelar', { virada: true });
      if (m.marcas[m.abertas] === m.alvo[m.abertas]) p.som('certo', 30, BATIDA);
      else p.som('errado', [60, 40, 60], BATIDA);
    },
    seguir(p) {
      const m = p.partida;
      if (!m.virada) return;
      if (m.abertas < m.donos.length - 1) return p.ir('revelar', { abertas: m.abertas + 1, virada: false });
      const venceu = passou(m);
      m.acertos += certos(m);
      const feito = { nivel: m.nivel, venceu, acertos: m.acertos };
      if (m.acertos && melhor(feito, lerRecorde(p.ajustes().recorde))) p.guardar({ recorde: feito });
      if (!venceu) return encerrar(p, 'caiu');
      p.ir('total');
      p.som('nivel', [40, 40, 80]);
    },
    subir: (p) => p.ir('quadro', rodada(p, p.partida.nivel + 1, p.partida)),
    parar: (p) => encerrar(p, 'parou'),
  };

  (PF.jogos = PF.jogos || {}).bico = {
    id: 'bico',
    nome: 'Bico Calado',
    frase: 'Dê a dica e segure!',
    regras: [
      'A turma joga junto, contra o jogo. Não vale ponto: vale passar de nível!',
      'Todo mundo vê o quadro. Cada pessoa espia em segredo qual palavra é a sua e escolhe uma dica para ela.',
      'Com 7 ou mais, 5 pessoas dão dicas em cada nível, em rodízio. Todo mundo decifra.',
      'Com o celular na mesa, a turma liga cada dica a uma palavra. São 2 minutos e meio!',
      'Quando falarem da sua dica, bico calado: nem careta.',
      'Para passar de nível: até 1 erro com 3 ou 4 dicas, até 2 erros com 5 ou 6.',
    ],
    arte: () => arte('cartaz'),
    nova: (p) => ({ stage: 'quadro', acertos: 0, tempo: false, fim: '', recorde: lerRecorde(p.ajustes().recorde), ...rodada(p, 1, null) }),
    valida, telas, acoes,
    // O interruptor do 18+ fica no primeiro quadro: ligou, o quadro já vem do pacote; desligou, sai dele.
    mudou(p, campo) {
      const m = p.partida;
      if (campo.name !== 'adulto' || !m || m.stage !== 'quadro' || m.nivel !== 1) return;
      p.guardar({ adulto: campo.checked });
      const refaz = campo.checked !== (m.tema.id === 'festa18');
      p.ir('quadro', refaz ? rodada(p, 1, null, { donos: m.donos, tema: campo.checked ? 'festa18' : '' }) : {});
    },
  };
})(globalThis);
