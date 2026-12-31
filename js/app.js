// Telas e fluxo do Por Fora. As regras ficam em engine.js e os dados em store.js.
(function (g) {
  'use strict';
  const PF = g.PF;
  const { engine, store, art, sound, cenas } = PF;
  const { variar } = engine;
  const app = document.getElementById('app');
  const tela = document.getElementById('tela');
  const aviso = document.getElementById('aviso');

  let state = store.load();
  let match = state.match; // partida em andamento, ou null. Com match.jogo, é de um módulo de PF.jogos
  let jogo = null; // id do módulo escolhido; null é o jogo do impostor
  let screen = 'inicio';
  let lockedUntil = 0; // ignora toque duplo logo depois de trocar de tela
  let ticker = 0;
  let installEvent = null; // o convite do Chrome, quando ele oferece
  let instalado = false; // acabou de instalar: a aba continua aberta, sem o botão
  let guard = false; // há uma entrada no histórico para o botão voltar do aparelho

  sound.set(state.sound);

  // ---------- ajudas ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);
  const ic = (name) => art.icone(name);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const $ = (sel, root) => (root || tela).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || tela).querySelectorAll(sel));
  const themes = () => engine.mergeThemes(PF.themes, state.custom);
  const save = (partial) => { state = store.save(partial); };
  const saveMatch = () => save({ match });

  function toast(text) {
    aviso.textContent = text;
    aviso.classList.add('visivel');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => aviso.classList.remove('visivel'), 2600);
  }

  const topo = (title, { back = 'voltar', label = 'Voltar', extra = '<span></span>' } = {}) => `
    <header class="topo">
      <button type="button" class="botao-icone" data-acao="${back}" aria-label="${label}">${ic('voltar')}</button>
      <h2 class="titulo" tabindex="-1">${esc(title)}</h2>${extra}
    </header>`;
  const topoPartida = (title) => topo(title, { back: 'sair', label: 'Sair da partida' });

  // ---------- diálogos ----------
  // Devolve uma promessa com o valor do botão tocado, ou null se fechado de outro jeito.
  function dialog({ title, body, buttons, close, setup, beforeCancel, grade }) {
    fecharCarta();
    return new Promise((resolve) => {
      const id = `dlg-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
      const el = document.createElement('dialog');
      el.className = 'dialogo';
      el.setAttribute('aria-labelledby', id);
      el.innerHTML = `
        <div class="dialogo-topo"><h2 class="titulo" id="${id}">${esc(title)}</h2>
        ${close ? `<button type="button" class="botao-icone liso" data-fechar aria-label="Fechar"><span class="icone-x">${ic('mais')}</span></button>` : ''}</div>
        <div class="dialogo-corpo">${body}</div>
        <div class="dialogo-acoes${grade ? ' grade' : ''}">${buttons.map((b) => `<button type="button" class="botao ${b.cls || ''}" data-valor="${b.value}">${esc(b.text)}</button>`).join('')}</div>`;
      let result = null;
      let done = false;
      let asking = false;
      const abertoEm = performance.now(); // o segundo toque de um toque duplo não fecha
      let pressed = null; // onde o toque começou: arrastar para fora não fecha
      const finish = (value) => {
        if (done) return;
        done = true;
        result = value;
        if (el.open) el.close();
        el.remove();
        resolve(result);
      };
      const cancel = async () => {
        if (done || asking) return;
        asking = true;
        const leave = !beforeCancel || (await beforeCancel(el));
        asking = false;
        if (leave) finish(null);
      };
      el.encerrar = finish;
      el.addEventListener('cancel', (e) => { e.preventDefault(); cancel(); });
      el.addEventListener('close', () => { // o navegador pode fechar à força
        if (done) return;
        if (!beforeCancel) return finish(null);
        $$('dialog[open]', app).forEach((d) => d.encerrar(null));
        el.showModal();
      });
      el.addEventListener('pointerdown', (e) => { pressed = e.target; });
      el.addEventListener('click', (e) => {
        const cedo = performance.now() - abertoEm;
        if (e.detail && cedo < 400) return; // segundo toque de um toque duplo; teclado tem detail 0
        if ((e.target === el && pressed === el && cedo > 550) || e.target.closest('[data-fechar]')) return void cancel();
        const btn = e.target.closest('[data-valor]');
        if (!btn) return;
        sound.play('toque');
        const b = buttons.find((x) => x.value === btn.dataset.valor);
        if (b.check && !b.check(el)) return;
        finish(b.value);
      });
      el.cancelar = cancel;
      app.appendChild(el);
      if (setup) setup(el);
      el.showModal();
      ensureGuard();
    });
  }
  const confirmar = (title, text, yes, no = 'Cancelar', danger = true) => dialog({
    title, body: `<p>${esc(text)}</p>`,
    buttons: [{ text: no, value: 'nao' }, { text: yes, value: 'sim', cls: danger ? 'perigo' : 'primario' }],
  }).then((v) => v === 'sim');

  function ajuda() {
    return dialog({
      title: 'Como jogar', close: true,
      body: `<ol class="passos">
        <li>O celular passa de mão em mão. Na sua vez, arraste a tela para cima e espie a carta em segredo.</li>
        <li>Quase todos recebem a mesma palavra: são os civis. Quem está por fora é impostor e não recebe.</li>
        <li>Em roda, cada pessoa dá uma dica curta sobre a palavra. Sem entregar demais!</li>
        <li>O relógio corre: conversem, desconfiem e votem em quem está por fora.</li>
        <li>Cada votação tira uma pessoa. Era civil? O jogo continua, com a mesma palavra, e quem saiu só assiste.</li>
        <li>Os civis vencem quando pegam todos os impostores. Os impostores vencem quando sobra só um civil para cada um deles.</li>
      </ol>
      <p><strong>Pontos:</strong> cada civil, até quem saiu, ganha 1 por impostor pego. Impostor que escapa ganha 2. Pegaram só alguns? Meia vitória: os dois lados pontuam.</p>
      <p><strong>Última chance:</strong> se todos forem pegos e acertarem a palavra, a vitória é roubada. Cada impostor ganha 1 e os civis ficam sem nada.</p>
      <p><strong>Partida:</strong> depois da última rodada tem pódio. A cada 3 rodadas, uma é surpresa: a dica segue uma regra diferente. Mude isso nos ajustes.</p>
      ${podeInstalar() ? '<p><strong>Para instalar:</strong> toque em Instalar, na tela inicial. Depois o jogo abre até sem internet.</p>' : ''}`,
      buttons: [{ text: 'Entendi', value: 'ok', cls: 'primario' }],
    }).then((v) => { save({ seenHelp: true }); return v; });
  }
  // ---------- instalar ----------
  // Só onde dá: página própria em https, fora do app já instalado e fora de um quadro de outro site.
  function podeInstalar() {
    const aberto = g.matchMedia && matchMedia('(display-mode: standalone)').matches;
    return !instalado && !aberto && !navigator.standalone && g.top === g
      && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  }
  const DESENHO = (d) => `<svg viewBox="0 0 24 24" class="icone" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const COMPARTILHAR = DESENHO('M12 15V3M8 7l4-4 4 4M8 11H5v10h14V11h-3');
  const PONTOS = DESENHO('M12 5v.01M12 12v.01M12 19v.01');
  // O iPhone não deixa o site instalar sozinho: resta mostrar onde tocar.
  function passosInstalar() {
    const ua = navigator.userAgent;
    const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const dentro = /FBAN|FBAV|Instagram|; wv\)/.test(ua); // navegador de dentro de outro app não instala
    if (dentro) return [`Toque no menu desta página, em cima ou embaixo.`, `Escolha <strong>Abrir no ${iphone ? 'Safari' : 'Chrome'}</strong> ou <strong>Abrir no navegador</strong>.`, 'Lá, toque em <strong>Instalar</strong> de novo.'];
    if (iphone) return [`Toque em <strong>Compartilhar</strong> ${COMPARTILHAR}. Não achou? Toque antes nos três pontinhos.`, 'Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.', 'Toque em <strong>Adicionar</strong>. Pronto!'];
    if (/Android/.test(ua)) return [`Toque nos três pontinhos ${PONTOS} do navegador.`, 'Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.', 'Confirme em <strong>Instalar</strong>. Pronto!'];
    return ['Abra este mesmo endereço no celular.', 'Lá, toque em <strong>Instalar</strong>.'];
  }
  const ensinarInstalar = () => dialog({
    title: 'Instalar no celular', close: true,
    body: `<ol class="passos passos-instalar">${passosInstalar().map((p) => `<li><span>${p}</span></li>`).join('')}</ol>
      <p>O jogo vira um ícone na tela e abre até sem internet.</p>`,
    buttons: [{ text: 'Entendi', value: 'ok', cls: 'primario' }],
  });
  const primeiraVez = () => dialog({
    title: 'É simples assim', close: true,
    body: '<ol class="passos"><li>Espie a sua carta.</li><li>Dê uma dica curta sobre a palavra.</li><li>Descubra quem está por fora da palavra.</li></ol>',
    buttons: [{ text: 'Entendi', value: 'ok', cls: 'primario' }],
  }).then((v) => { save({ seenHelp: true }); return v; });

  // ---------- navegação ----------
  function ensureGuard() {
    if (guard) return;
    try { history.pushState({ pf: 1 }, ''); guard = true; } catch (e) { /* quadro sem histórico */ }
  }
  addEventListener('popstate', () => {
    guard = false;
    const open = $$('dialog[open]', app).pop();
    if (open) { open.cancelar(); ensureGuard(); return; }
    if (screen === 'inicio') return;
    ensureGuard();
    rumo = 'volta';
    if (match) acoes.sair(); else acoes.voltar();
  });

  const travar = (ms) => { lockedUntil = performance.now() + ms; };
  let agenda = []; // passos com hora marcada da tela atual: trocar de tela cancela todos
  const depois = (ms, fn) => agenda.push(setTimeout(fn, ms));
  // Como a tela entra, para o CSS animar só quando há novidade:
  // avanca ou volta (outra tela), mesma (redesenho), parada (recarregou no meio), abre (início do app).
  let entrou = false;
  let rumo = ''; // 'volta' quando o botão tocado desfaz o caminho
  const calmo = () => Boolean(g.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function entrada(name) {
    const r = rumo || 'avanca';
    rumo = '';
    if (!entrou) { entrou = true; return match ? 'parada' : 'abre'; }
    return name === screen && !['espiar', 'passar'].includes(name) ? 'mesma' : r; // nessas duas, a pessoa é outra
  }
  // Som e vibração do mesmo momento. Com atraso, espera a batida da animação; sem animação, sai na hora.
  // Trocar de tela antes disso cancela.
  function soar(name, vibra, atraso = 0) {
    const toca = () => { sound.play(name); if (vibra) sound.vibrate(vibra); };
    if (atraso > 0 && !calmo()) depois(atraso, toca); else toca();
  }
  const BATIDA = 200; // o carimbo encosta no papel: animação carimbar, no CSS
  function show(name, html, { cls = '', cor = '' } = {}) {
    clearInterval(ticker);
    agenda.forEach(clearTimeout);
    agenda = [];
    sound.hush();
    fecharCarta(true);
    aviso.classList.remove('visivel');
    tela.dataset.entra = entrada(name);
    screen = name;
    tela.className = `screen ativa ${cls}`;
    tela.dataset.screen = name;
    tela.removeAttribute('style');
    if (cor) tela.style.setProperty('--cor', cor);
    tela.innerHTML = html;
    travar(/resultado$|^podio$/.test(name) ? 1000 : 550);
    if (name !== 'inicio') ensureGuard();
    const title = $('.titulo[tabindex="-1"]') || $('.titulo');
    if (title && title.tabIndex === -1) title.focus({ preventScroll: true });
  }

  // ---------- 1 início ----------
  function inicio() {
    jogo = null;
    const outros = Object.values(jogos());
    show('inicio', `
      <header class="topo">${outros.length ? `<button type="button" class="botao-icone" data-acao="ajuda" aria-label="Como jogar Impostor">${ic('ajuda')}</button>` : '<span></span>'}
        <button type="button" class="botao-icone" data-acao="som" aria-label="Som" aria-pressed="${state.sound}">${ic(state.sound ? 'som' : 'mudo')}</button>
        ${outros.length && podeInstalar() ? `<button type="button" class="botao pequeno instalar" data-acao="instalar">${DESENHO('M12 4v10M7 10l5 5 5-5M5 20h14')}<span>Instalar</span></button>` : ''}
      </header>
      <div class="inicio-palco">
        <h1 class="logo-caixa">${art.logo()}</h1>
        <p class="inicio-frase">Todo mundo sabe a palavra. Quase.</p>
        <div class="inicio-mascote">${art.mascote('normal')}</div>
      </div>
      <footer class="rodape">
        <button type="button" class="botao primario gigante largo" data-acao="jogar">${outros.length ? 'Jogar Impostor' : 'Jogar'}</button>
        ${outros.length ? `<div class="outros-jogos" role="group" aria-label="Outros jogos">${outros.map(cartaoJogo).join('')}</div>`
    : `<button type="button" class="botao largo" data-acao="ajuda">Como jogar</button>
        ${podeInstalar() ? '<button type="button" class="botao pequeno largo" data-acao="instalar">Instalar no celular</button>' : ''}`}
      </footer>`, { cls: outros.length ? 'com-jogos' : '' });
    // A arte preenche o cartão em qualquer proporção: sobra é cortada, nunca vira tarja.
    $$('.jogo-arte > svg').forEach((s) => s.setAttribute('preserveAspectRatio', 'xMidYMid slice'));
    if (outros.length && !calmo()) depois(900, () => respirar(0));
  }
  // Um cartão vivo por vez, e o Zé Migué olha para ele.
  function respirar(k) {
    const cards = $$('.jogo');
    cards.forEach((el, i) => el.classList.toggle('vivo', i === k));
    $('.inicio-mascote').dataset.olha = Math.min(2, Math.floor((k * 3) / cards.length));
    depois(2800, () => respirar((k + 1) % cards.length));
  }
  const cartaoJogo = (m) => `
    <button type="button" class="jogo" data-acao="escolher" data-id="${esc(m.id)}">
      <span class="jogo-arte" aria-hidden="true">${m.arte()}</span>
      <span class="jogo-nome${m.nome.split(' ').some((w) => w.length > 8) ? ' longo' : ''}">${esc(m.nome)}</span><span class="jogo-frase">${esc(m.frase)}</span>
    </button>`;

  // ---------- 2 jogadores ----------
  const temPlacar = () => state.names.some((n) => state.scores[n] > 0);
  const lider = () => Math.max(0, ...state.names.map((n) => state.scores[n] || 0));
  const pontos = (n) => {
    const p = state.scores[n] || 0;
    const top = p > 0 && p === lider();
    return `<span class="pontos${top ? ' lider' : ''}">${top ? ic('coroa') : ''}${p}<span class="so-leitor"> ${p === 1 ? 'ponto' : 'pontos'}</span></span>`;
  };

  function jogadores() {
    show('jogadores', `${topo('Quem vai jogar?', { extra: botaoRegras() })}
      <form class="adicionar" data-form="adicionar">
        <label class="so-leitor" for="novo-nome">Nome da pessoa</label>
        <input class="campo" id="novo-nome" name="nome" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Escreva um nome" aria-describedby="erro-nome">
        <button type="submit" class="botao-icone" aria-label="Adicionar nome">${ic('mais')}</button>
      </form>
      <p class="erro" id="erro-nome" role="alert" hidden></p>
      <div class="conteudo"></div>
      <footer class="rodape"></footer>`);
    listaJogadores();
  }
  function listaJogadores() {
    const placar = temPlacar();
    $('.conteudo').innerHTML = `
      <ul class="jogadores">${state.names.map((n, i) => `
        <li class="jogador">${art.avatar(i)}
          <button type="button" class="jogador-nome" data-acao="renomear" data-i="${i}" aria-label="Mudar o nome de ${esc(n)}"><span class="nome">${esc(n)}</span>${ic('lapis')}</button>
          ${placar ? pontos(n) : ''}
          <button type="button" class="botao-icone liso" data-acao="tirar" data-i="${i}" aria-label="Tirar ${esc(n)}">${ic('lixo')}</button>
        </li>`).join('')}</ul>
      ${placar ? '<button type="button" class="botao pequeno" data-acao="zerar">Zerar placar</button>' : ''}`;
    const n = state.names.length;
    const falta = engine.MIN_PLAYERS - n;
    $('.rodape').innerHTML = `
      <p class="rodape-nota">${falta > 0 ? (falta === 1 ? 'Falta 1 jogador' : `Faltam ${falta} jogadores`) : jogo ? `${n} jogadores` : `${n} jogadores, modo ${MODOS.find(([id]) => id === state.settings.mode)[1]}`}</p>
      ${jogo ? `<button type="button" class="botao primario largo" data-acao="config" ${falta > 0 ? 'disabled' : ''}>${modulo().ajustes ? 'Continuar' : 'Começar'}</button>`
    : `<div class="linha-botoes comeco"><button type="button" class="botao" data-acao="config" ${falta > 0 ? 'disabled' : ''}>Ajustes</button>
        <button type="button" class="botao primario" data-acao="comecar" ${falta > 0 ? 'disabled' : ''}>Começar</button></div>`}`;
  }
  // Devolve a mensagem de erro, ou '' se o nome serve.
  function erroNome(name, skip) {
    if (!name) return 'Escreva um nome.';
    if (name in {}) return 'Escolha outro nome.'; // "constructor" e afins confundem o placar
    if (Array.from(name).length > engine.MAX_NAME) return 'Use até 14 caracteres.';
    if (state.names.some((n, i) => i !== skip && n.toLowerCase() === name.toLowerCase())) return 'Já tem alguém com esse nome.';
    return '';
  }
  function mostrarErro(input, p, text) {
    p.textContent = text;
    p.hidden = !text;
    if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  // ---------- 3 ajustes ----------
  const MODOS = [
    ['classico', 'Clássico', 'O impostor sabe que está por fora.'],
    ['sosia', 'Sósia', 'O impostor recebe outra palavra e nem desconfia.'],
    ['caos', 'Caos', 'Ninguém sabe quantos são os impostores.'],
    ['livre', 'Livre', 'Contem uma história em grupo. Alguém quer estragar.'],
  ];
  const NIVEIS = {
    facil: 'Ajuda bastante o impostor. Bom para crianças e novatos.',
    medio: 'Ajuda o impostor a blefar, sem entregar.',
    dificil: 'Quase não ajuda. O impostor sofre!',
  };
  const segmentos = (name, options, value, label) => `
    <div class="segmentos${options.length > 4 ? ' quebra' : ''}" role="radiogroup" aria-labelledby="${label}">
      ${options.map(([v, t, off]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(value) ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${t}</span></label>`).join('')}
    </div>`;
  const interruptor = (name, title, text, on) => `
    <label class="interruptor"><span class="interruptor-texto">${title}<small>${text}</small></span>
      <input type="checkbox" role="switch" name="${name}" ${on ? 'checked' : ''}></label>`;

  function escolhidos() {
    const map = themes();
    return state.settings.themes.filter((id) => Object.hasOwn(map, id) && map[id].words.length && (!map[id].adult || state.settings.adult));
  }
  function config() {
    show('config', `${topo('Ajustes')}<div class="conteudo"></div><footer class="rodape com-borda"></footer>`);
    corpoConfig();
  }
  const contagem = (n) => (n ? plural(n, 'escolhido', 'escolhidos') : 'Escolha pelo menos 1');
  function corpoConfig() {
    const s = state.settings;
    const n = state.names.length;
    const max = engine.maxImpostors(n);
    const imp = s.impostors === 'auto' ? 'auto' : Math.min(s.impostors, max);
    const ids = escolhidos();
    const caos = s.mode === 'caos';
    const livre = s.mode === 'livre';
    const voto = s.voting;
    const list = Object.values(themes()).filter((t) => !t.adult || s.adult);
    const box = $('.conteudo');
    const top = box.scrollTop;
    const f = document.activeElement;
    const focus = f && box.contains(f) ? (f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : f.name ? `[name="${f.name}"]${f.type === 'radio' ? `[value="${f.value}"]` : ''}` : '') : '';

    box.innerHTML = `
      <h3 class="subtitulo" id="r-modo">Modo de jogo</h3>
      <div class="modos" role="radiogroup" aria-labelledby="r-modo">${MODOS.map(([id, nome, texto]) => `
        <label class="modo"><input type="radio" name="mode" value="${id}" ${s.mode === id ? 'checked' : ''}>
          <span class="modo-corpo">${art.modo(id)}<span class="modo-nome">${nome}</span><span class="modo-texto">${texto}</span></span></label>`).join('')}
      </div>
      ${livre ? '' : `
      <div class="cartao-topo"><h3 class="subtitulo" id="r-temas">Temas</h3><span class="apoio" id="n-temas">${contagem(ids.length)}</span></div>
      <div class="temas" role="group" aria-labelledby="r-temas">
        ${list.map((t) => `<button type="button" class="tema" data-acao="tema" data-id="${esc(t.id)}" style="--cor-tema:${cenas.cor(t.id)}" aria-pressed="${ids.includes(t.id)}">${cenas.cartaz(t.id)}<span class="tema-nome">${esc(t.nome)}</span></button>`).join('')}
        <button type="button" class="tema novo" data-acao="criarTema" data-id="novo">${ic('mais')}<span class="tema-nome">Criar tema</span></button>
      </div>
      ${state.custom.map((t) => `<button type="button" class="botao pequeno" data-acao="editarTema" data-tema="${esc(t.id)}">${ic('lapis')}<span>Editar ${esc(t.nome)}</span></button>`).join('')}
      <div class="cartao">${interruptor('adult', 'Pacote 18+', 'Balada, ressaca e micos de adulto.', s.adult)}</div>`}
      ${caos ? '' : `<div class="cartao"><h3 class="subtitulo" id="r-imp">Impostores</h3>
        ${segmentos('impostors', [['auto', 'Auto'], ...Array.from({ length: max }, (_, i) => [i + 1, i + 1])], imp, 'r-imp')}
        <p class="apoio">No automático: ${engine.autoImpostors(n)} para ${n} jogadores.</p></div>`}
      <div class="cartao"><h3 class="subtitulo" id="r-rodadas">Rodadas até o pódio</h3>
        ${segmentos('rounds', [[3, 3], [5, 5], [8, 8], [0, 'Sem fim']], s.rounds, 'r-rodadas')}</div>
      <div class="cartao"><h3 class="subtitulo" id="r-tempo">Tempo de conversa</h3>
        ${segmentos('time', [[60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min'], [480, '8 min'], [0, 'Sem limite']], s.time, 'r-tempo')}</div>
      <div class="cartao"><h3 class="subtitulo" id="r-voto">Votação</h3>
        ${segmentos('voting', [['apontar', 'Com o dedo'], ['secreta', 'Secreta']], voto, 'r-voto')}
        <p class="apoio">${voto === 'secreta' ? 'O celular passa e cada pessoa vota em segredo.' : 'A turma aponta junto e marca no celular.'}</p></div>
      ${livre ? '' : `<div class="cartao">
        ${s.mode === 'sosia' ? '' : `${interruptor('hint', 'Dica para o impostor', 'Uma palavrinha para ajudar no blefe.', s.hint)}
        ${s.hint ? `<div class="nivel-dica"><h3 class="rotulo" id="r-nivel">Nível da dica</h3>
          ${segmentos('hintLevel', [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], s.hintLevel, 'r-nivel')}
          <p class="apoio">${NIVEIS[s.hintLevel]}</p></div>` : ''}`}
        ${interruptor('lastChance', 'Última chance', 'Pegaram todos os impostores? Eles ainda chutam a palavra.', s.lastChance)}
        ${interruptor('surprise', 'Rodada surpresa', 'A cada 3 rodadas, a dica tem uma regra maluca.', s.surprise)}</div>`}`;
    $('.rodape').innerHTML = `<button type="button" class="botao primario largo" data-acao="comecar" ${livre || ids.length ? '' : 'disabled'}>Começar</button>`;
    box.scrollTop = top;
    const again = focus && $(focus, box);
    if (again) again.focus({ preventScroll: true });
  }
  // Poucos cartazes se mexem por vez, em rodízio, para não pesar.
  setInterval(() => {
    if (document.hidden || match || !$('.temas') || !$('.conteudo')) return;
    const box = $('.conteudo').getBoundingClientRect();
    const chosen = [...document.querySelectorAll('.tema[aria-pressed="true"]')].filter((t) => {
      const r = t.getBoundingClientRect();
      return r.bottom > box.top && r.top < box.bottom;
    });
    document.querySelectorAll('.tema.vivo').forEach((t) => t.classList.remove('vivo'));
    chosen.sort(() => Math.random() - 0.5).slice(0, 2).forEach((t) => t.classList.add('vivo'));
  }, 3000);
  function ajustar(partial) {
    save({ settings: Object.assign({}, state.settings, partial) });
    corpoConfig();
  }

  // Criar ou editar um tema próprio.
  async function editarTema(id) {
    const old = state.custom.find((t) => t.id === id);
    const words = old ? old.words.map((w) => Object.assign({}, w)) : [];
    let dirty = false;
    const add = (el) => { // false quando há algo escrito que não serve
      const [w, h, s] = ['p-w', 'p-h', 'p-s'].map((k) => $(`#${k}`, el));
      const v = { w: engine.cleanName(w.value), h: engine.cleanName(h.value), s: engine.cleanName(s.value) };
      const fail = (t) => { mostrarErro(w, $('#erro-p', el), t); w.focus(); return false; };
      if (!v.w) return fail(v.h || v.s ? 'Escreva a palavra secreta.' : 'Escreva uma palavra.');
      if (words.some((x) => x.w.toLowerCase() === v.w.toLowerCase())) return fail('Essa palavra já está na lista.');
      if (v.s && v.s.toLowerCase() === v.w.toLowerCase()) return fail('A sósia precisa ser diferente da palavra.');
      mostrarErro(w, $('#erro-p', el), '');
      words.push(v);
      dirty = true;
      [w, h, s].forEach((i) => { i.value = ''; });
      draw(el);
      return true;
    };
    const draw = (el) => {
      $('.proprias', el).innerHTML = words.map((x, i) => {
        const extra = [x.h && `Dica: ${x.h}`, x.s && `Sósia: ${x.s}`].filter(Boolean).join('. ');
        return `<li><div>${esc(x.w)}${extra ? `<small>${esc(extra)}</small>` : ''}</div><button type="button" class="botao-icone liso" data-tirar="${i}" aria-label="Tirar ${esc(x.w)}">${ic('lixo')}</button></li>`;
      }).join('');
    };
    const pending = (el) => ['p-w', 'p-h', 'p-s'].some((k) => $(`#${k}`, el).value.trim());
    let nome = '';
    const choice = await dialog({
      title: old ? 'Editar tema' : 'Seu tema', close: true,
      body: `
        <div><label class="rotulo" for="tema-nome">Nome do tema</label><input class="campo" id="tema-nome" value="${esc(old ? old.nome : '')}" maxlength="24" autocomplete="off" placeholder="Ex.: Nossa família" aria-describedby="erro-t"><p class="erro" id="erro-t" role="alert" hidden></p></div>
        <div><label class="rotulo" for="p-w">Palavra secreta</label><input class="campo" id="p-w" maxlength="24" autocomplete="off" placeholder="Ex.: Sítio do vovô" aria-describedby="erro-p"><p class="erro" id="erro-p" role="alert" hidden></p></div>
        <div><label class="rotulo" for="p-h">Dica para o impostor (opcional)</label><input class="campo" id="p-h" maxlength="20" autocomplete="off" placeholder="Ex.: Domingo"></div>
        <div><label class="rotulo" for="p-s">Palavra sósia (opcional)</label><input class="campo" id="p-s" maxlength="24" autocomplete="off" placeholder="Ex.: Casa da praia"></div>
        <button type="button" class="botao pequeno largo" data-add>${ic('mais')}<span>Adicionar palavra</span></button>
        <ul class="proprias"></ul>`,
      buttons: [
        ...(old ? [{ text: 'Apagar', value: 'apagar', cls: 'perigo' }] : []),
        { text: 'Salvar tema', value: 'salvar', cls: 'primario', check(el) {
          if (pending(el) && !add(el)) return false;
          const campo = $('#tema-nome', el);
          nome = engine.cleanName(campo.value);
          mostrarErro(campo, $('#erro-t', el), nome ? '' : 'Dê um nome ao tema.');
          if (!nome) { campo.focus(); return false; }
          if (words.length < 3) {
            mostrarErro($('#p-w', el), $('#erro-p', el), 'Adicione pelo menos 3 palavras.');
            $('#p-w', el).focus();
            return false;
          }
          return true;
        } }],
      setup(el) {
        draw(el);
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-add]')) { if (add(el)) $('#p-w', el).focus(); }
          const t = e.target.closest('[data-tirar]');
          if (t) { words.splice(+t.dataset.tirar, 1); dirty = true; draw(el); }
        });
        el.addEventListener('input', (e) => { if (e.target.id === 'tema-nome') dirty = true; });
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && e.target.matches('#p-w,#p-h,#p-s')) { e.preventDefault(); if (add(el)) $('#p-w', el).focus(); }
        });
      },
      beforeCancel: async (el) => !(dirty || pending(el)) || confirmar('Descartar mudanças?', 'O que você escreveu neste tema será perdido.', 'Descartar', 'Continuar'),
    });
    if (choice === 'salvar') {
      const theme = { id: old ? old.id : `custom-${Date.now()}`, nome, words };
      const left = (state.used[theme.id] || []).filter((w) => words.some((x) => x.w === w));
      save({
        used: Object.assign({}, state.used, { [theme.id]: left.length < words.length ? left : [] }),
        custom: old ? state.custom.map((t) => (t.id === old.id ? theme : t)) : [...state.custom, theme],
        settings: Object.assign({}, state.settings, { themes: Array.from(new Set([...state.settings.themes, theme.id])) }),
      });
      corpoConfig();
      toast('Tema salvo.');
    } else if (choice === 'apagar' && (await confirmar('Apagar este tema?', `“${old.nome}” e suas palavras serão apagados.`, 'Apagar'))) {
      save({
        custom: state.custom.filter((t) => t.id !== old.id),
        settings: Object.assign({}, state.settings, { themes: state.settings.themes.filter((t) => t !== old.id) }),
      });
      corpoConfig();
    }
  }

  // ---------- partida ----------
  // match = { round, stage, turn, votes, accused, tied, slots, timer, shown, verdict, stolen, gains, review,
  //   surpresa, aberto, rodada, fora, inicio, votadas }. aberto: o carimbo já caiu; rodada = { n, total }, só no fim.
  // fora: quem já saiu nesta rodada, em ordem. votes vai por jogador, com null para quem saiu.
  // inicio: quem começa a roda. votadas: os votos secretos das votações que já passaram. accused: a pessoa da vez.
  // state.partida soma as rodadas até o pódio; as contas são do engine.
  function novaPartida() {
    try {
      const map = themes();
      const round = engine.createRound({ names: state.names, settings: state.settings, themes: map, used: state.used, dicas: state.dicas });
      match = { round, stage: 'passar', turn: 0, votes: [], accused: [], tied: [], slots: 0, timer: null, resume: false, shown: false, verdict: null, stolen: false, gains: [], review: null, surpresa: null, aberto: false, rodada: null, fora: [], inicio: round.startIndex, votadas: [] };
      const partida = engine.openSession(state.partida, round.names, state.settings.rounds, Date.now());
      if (round.mode !== 'livre' && round.settings.surprise && engine.isSurpriseRound(partida)) [match.surpresa, partida.surpresas] = engine.drawSurprise(partida.surpresas);
      const used = round.theme ? engine.markUsed(state.used, round.theme.id, round.word, map[round.theme.id].words.length) : state.used;
      const dicas = round.hint ? Object.assign({}, state.dicas, { [round.word]: round.hint }) : state.dicas;
      save({ used, dicas, match, partida });
      manterTelaLigada();
      desenhar();
    } catch (e) {
      match = null;
      toast(e.message);
    }
  }
  function ir(stage, extra) {
    Object.assign(match, extra, { stage });
    saveMatch();
    desenhar();
  }
  const nomes = () => (match ? match.names || match.round.names : state.names);
  const nomeDe = (i) => nomes()[i];
  const vivos = () => engine.living(match.round, match.fora);
  const nesta = () => `${match.fora.length + 1}ª votação`;
  const pessoa = (i, selo = '') => `<li class="pessoa${nomeDe(i).split(/\s+/).some((x) => x.length > 9) ? ' longa' : ''}">${art.avatar(i)}<span class="nome">${esc(nomeDe(i))}</span>${selo}</li>`;

  function desenhar() {
    if (match.jogo) return void modulo().telas[match.stage](p);
    ({
      passar: telaEspiar,
      carta: telaEspiar, // só para rever durante a conversa
      roda: telaRoda,
      conversa: telaConversa,
      passarVoto: telaPassarVoto,
      voto: telaVoto,
      aponta: telaAponta,
      apuracao: () => telaMesa('Os votos vão aparecer aqui.', 'verVotos', 'Ver os votos'),
      votos: telaVotos,
      apontar: () => telaApontar(false),
      desempate: () => telaApontar(true),
      mesa: () => telaMesa('Todo mundo de olho na tela.', 'revelar', 'Revelar'),
      acusacao: telaAcusacao,
      quemEra: telaQuemEra,
      chance: telaChance,
      resultado: telaResultado,
      podio: telaPodio,
    }[match.stage])();
  }

  const voltarConversa = '<button type="button" class="botao pequeno largo" data-acao="conversar">Voltar para a conversa</button>';
  const progresso = (tipo, i, total = nomes().length) => {
    return `<div class="progresso" role="img" aria-label="${tipo} ${i + 1} de ${total}">${Array.from({ length: total }, (_, k) => `<i class="${k < i ? 'feito' : k === i ? 'agora' : ''}"></i>`).join('')}</div>`;
  };
  function telaPassarVoto() {
    const i = match.turn;
    const ordem = vivos();
    show('passar', `
      <header class="topo">
        <button type="button" class="botao-icone" data-acao="sair" aria-label="Sair da partida">${ic('voltar')}</button>${progresso('Voto', ordem.indexOf(i), ordem.length)}<span></span>
      </header>
      <div class="conteudo centro">
        <p class="apoio-forte">Voto secreto! Passe o celular para</p>
        <div class="passar-avatar">${art.avatar(i)}</div>
        <h2 class="titulo enorme passar-nome" tabindex="-1">${esc(nomeDe(i))}</h2>
        <p class="apoio-forte">Os outros, olhem para o lado.</p>
      </div>
      <footer class="rodape"><button type="button" class="botao largo" data-acao="souEu">Sou eu</button>${i === ordem[0] ? voltarConversa : ''}</footer>`, { cor: art.cor(i) });
  }

  // ---------- 4 e 5 passar e espiar ----------
  // A tampa cobre a tela. Arrastar para cima levanta a tampa e mostra a palavra; soltar deixa cair.
  const GANHO = 1.6; // a tampa sobe mais que o dedo, para a mão não ficar em cima da palavra
  let carta = null; // { el, dentro, html, timer }
  function telaEspiar() {
    const review = match.review !== null;
    const i = review ? match.review : match.turn;
    const { card } = match.round.players[i];
    abrirTampa({
      i,
      titulo: review ? 'Rever carta' : '',
      leitor: review ? 'Carta de' : 'Passe o celular para',
      rotulo: review ? 'Esta carta é de' : 'Passe o celular para',
      // O cenário é do tema, igual para todos: não entrega a palavra nem o impostor.
      faixa: match.round.theme ? cenas.faixa(match.round.theme.id) : '',
      liberado: review,
      acao: 'data-acao="proximaCarta"',
      botao: review ? 'Voltar para a conversa' : i === match.round.names.length - 1 ? 'Começar as dicas' : 'Próximo',
      html: () => conteudoCarta(card),
    });
  }
  // Serve a todos os jogos. html() só é chamada com a tampa levantada: o segredo não fica na página.
  function abrirTampa({ i, html, rotulo, leitor = rotulo, titulo = '', aviso: lembrete = 'Os outros, olhem para o lado.', faixa = '', liberado = false, acao, botao }) {
    show('espiar', `
      <header class="topo">
        <button type="button" class="botao-icone" data-acao="sair" aria-label="Sair da partida">${ic('voltar')}</button>
        ${titulo ? `<p class="titulo">${esc(titulo)}</p>` : progresso('Carta', i)}<span></span>
      </header>
      <h2 class="titulo so-leitor" tabindex="-1">${esc(leitor)} ${esc(nomeDe(i))}</h2>
      <div class="espiar">
        <div class="segredo"><div class="segredo-texto" aria-live="polite"></div>${faixa}</div>
        <div class="tampa" role="button" tabindex="0" aria-label="Arraste para cima para ver a carta de ${esc(nomeDe(i))}. Ou use o botão Mostrar sem arrastar.">
          <p class="apoio-forte">${esc(rotulo)}</p>
          <div class="passar-avatar">${art.avatar(i)}</div>
          <p class="titulo enorme passar-nome">${esc(nomeDe(i))}</p>
          <p class="apoio-forte tampa-aviso">${esc(lembrete)}</p>
          <p class="puxe"><svg viewBox="0 0 48 30" aria-hidden="true" focusable="false"><path d="M8 16 24 5l16 11M8 26l16-11 16 11"/></svg><span>Arraste para cima</span></p>
        </div>
      </div>
      <footer class="rodape linha-espiar">
        <button type="button" class="botao-icone" data-acao="mostrarCarta" aria-pressed="false" aria-label="Mostrar sem arrastar">${ic('olho')}</button>
        <button type="button" class="botao primario largo" ${acao} ${liberado ? '' : 'disabled'}>${esc(botao)}</button>
      </footer>`, { cor: art.cor(i) });
    carta = { el: $('.espiar'), dentro: $('.segredo-texto'), html, timer: 0 };
    const tampa = $('.tampa');
    let from = null; // onde o dedo começou
    let finger = null;
    tampa.addEventListener('pointerdown', (e) => {
      if (e.button || finger !== null || performance.now() < lockedUntil) return;
      e.preventDefault();
      if (carta.el.classList.contains('aberta')) return void fecharCarta();
      finger = e.pointerId;
      from = e.clientY;
      try { tampa.setPointerCapture(finger); } catch (err) { /* sem captura */ }
    });
    const mover = (e) => {
      if (e.pointerId !== finger || from === null) return;
      if (e.clientY > from) from = e.clientY; // desceu antes de subir: recomeça daí
      const up = from - e.clientY;
      if (up > 6) levantar(up * GANHO, true); else if (carta.el.classList.contains('aberta')) fecharCarta();
    };
    tampa.addEventListener('pointermove', mover);
    const soltar = (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      from = null;
      fecharCarta();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => tampa.addEventListener(t, soltar));
    // O dedo costuma começar lá embaixo, em cima do rodapé: vale também.
    const rodape = $('.linha-espiar');
    rodape.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || finger !== null || performance.now() < lockedUntil || carta.el.classList.contains('aberta')) return;
      finger = e.pointerId;
      from = e.clientY - 8; // um toque tremido no botão não levanta a tampa
    });
    rodape.addEventListener('pointermove', (e) => { if (e.pointerId === finger && from !== null && (from - e.clientY > 0 || carta.el.classList.contains('puxando'))) mover(e); });
    ['pointerup', 'pointercancel'].forEach((t) => rodape.addEventListener(t, soltar));
    carta.largar = () => { from = null; }; // tela perdeu o foco com o dedo ainda em cima
    // Leitor de tela ativa sem ponteiro: mostra ou esconde.
    tampa.addEventListener('click', (e) => { if (!e.detail) $('[data-acao="mostrarCarta"]').click(); });
    tampa.addEventListener('contextmenu', (e) => e.preventDefault());
    tampa.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) levantar(Infinity);
    });
    tampa.addEventListener('keyup', fecharCarta);
    tampa.addEventListener('blur', fecharCarta);
  }
  // Rótulo, palavra e, se houver, dica e apoio. Texto puro: escapa tudo aqui.
  function pecasCarta({ rotulo, palavra, dica = '', apoio = '' }) {
    const longest = Math.max(...palavra.split(/[\s-]+/).map((w) => w.length));
    const size = palavra.length > 60 ? ' texto' : palavra.length > 30 ? ' frase' : longest >= 12 ? ' longa' : longest >= 9 ? ' media' : '';
    return `<p class="carta-rotulo">${esc(rotulo)}</p><p class="carta-palavra${size}">${esc(palavra)}</p>` +
      (dica ? `<p class="carta-dica">${esc(dica)}</p>` : '') + (apoio ? `<p class="apoio">${esc(apoio)}</p>` : '');
  }
  // As cartas têm as mesmas peças para todos: de longe, a forma não entrega o impostor.
  function conteudoCarta(card) {
    const { mode, theme, settings } = match.round;
    const pecas = (rotulo, palavra) => pecasCarta({ rotulo, palavra, dica: selo, apoio: theme ? `Tema: ${theme.nome}` : '' });
    const inocente = card.kind !== 'impostor';
    const selo = mode === 'livre' ? (inocente ? 'Ajude a história' : 'Estrague sem ser pego')
      : !settings.hint ? '' : inocente ? 'Não dê bandeira' : card.hint ? `Dica: ${card.hint}` : 'Sem dica desta vez';
    if (card.kind === 'palavra') return pecas(mode === 'sosia' ? 'Sua palavra é' : 'A palavra secreta é', card.word);
    return inocente ? pecas('Você não é impostor', 'Está por dentro!') : pecas('Você é o impostor', 'Está por fora!');
  }
  function levantar(height, dragging = false) {
    const max = carta.dentro.parentNode.offsetHeight;
    const up = Math.min(max, height);
    if (!carta.el.classList.contains('aberta')) {
      carta.dentro.innerHTML = carta.html();
      carta.el.classList.add('aberta');
      soar('levanta', 15); // igual para todos: o som não pode depender da carta
    }
    carta.el.classList.toggle('puxando', dragging);
    carta.el.style.setProperty('--sobe', `${up}px`);
    // Só conta como vista com a palavra toda descoberta por um instante.
    if (up < max * 0.92) { clearTimeout(carta.timer); carta.timer = 0; } else if (!carta.timer) {
      carta.timer = setTimeout(() => { const btn = $('.linha-espiar .primario'); if (btn) btn.disabled = false; }, 350);
    }
  }
  // mudo === true: a tela está trocando e já tem o som dela.
  function fecharCarta(mudo) {
    if (!carta) return;
    if (carta.largar) carta.largar();
    if (!carta.el.classList.contains('aberta')) return;
    clearTimeout(carta.timer);
    carta.timer = 0;
    if (mudo !== true && !document.hidden) sound.play('baixa');
    carta.el.classList.remove('aberta', 'puxando');
    carta.el.style.removeProperty('--sobe');
    carta.dentro.textContent = '';
    const btn = $('[data-acao="mostrarCarta"]');
    if (btn) { btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Mostrar sem arrastar'); }
  }
  addEventListener('blur', fecharCarta);
  let largura = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; fecharCarta(); } }); // girou o aparelho
  // Enter preso não repete o clique.
  // O teclado do celular cobre a página sem encolhê-la: o app encolhe junto, para o botão de baixo continuar à mão.
  const vista = g.visualViewport;
  if (vista) vista.addEventListener('resize', () => {
    const abriu = vista.scale < 1.05 && document.documentElement.clientHeight - vista.height > 120;
    app.style.height = abriu ? `${vista.height}px` : '';
    if (!abriu) return;
    scrollTo(0, 0);
    const campo = document.activeElement;
    if (campo && campo.matches('.screen .campo')) campo.scrollIntoView({ block: 'center' });
  });
  addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter' && e.target.closest('button')) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) fecharCarta();
    else if (match) manterTelaLigada();
  });

  // ---------- 6 conversa ----------
  // timer: { limit, total, left, endAt } ; sem limite, conta para cima a partir de startAt.
  const relogio = {
    novo(limit) { return { limit, total: limit * 1000, left: limit * 1000, endAt: Date.now() + limit * 1000, startAt: Date.now(), pausedAt: null, rang: false }; },
    resta(t) { return t.endAt ? Math.min(t.total, Math.max(0, t.endAt - Date.now())) : t.left; },
  };
  const mmss = (ms, up) => {
    const s = up ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const relogioHtml = (t, rotulo) => `
        <div class="relogio${t.limit ? '' : ' sem-limite'}" role="timer" aria-label="${esc(rotulo)}">
          <svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">
            <circle class="relogio-sombra" cx="104" cy="115" r="105"/><circle class="relogio-fundo" cx="110" cy="110" r="88"/>
            <circle class="relogio-trilho" cx="110" cy="110" r="88"/><circle class="relogio-tempo" cx="110" cy="110" r="88" pathLength="100"/></svg>
          <div class="relogio-texto"><span class="numero"></span><small></small></div>
        </div>`;
  const relogioBotoes = (t) => (t.limit ? `<div class="linha-botoes">
          <button type="button" class="botao" data-acao="pausar"></button>
          <button type="button" class="botao" data-acao="maisTempo">${ic('tempo')}<span>+30 s</span></button></div>` : '');
  const faixaSurpresa = () => (match.surpresa ? `<div class="surpresa"><p>Rodada surpresa!</p><p class="titulo">${esc(match.surpresa)}</p></div>` : '');
  const botaoRever = () => `<button type="button" class="botao pequeno" data-acao="rever">${ic('olho')}<span>Rever minha carta</span></button>`;
  // Quem saiu: apagado, riscado e de bico calado.
  function faixaFora() {
    const { fora } = match;
    if (!fora.length) return '';
    const mais = fora.length - 3;
    return `<div class="assiste"><div class="degrau-gente varios" aria-hidden="true">${fora.slice(0, 3).map((i) => art.avatar(i)).join('')}</div>
      <div><p><span class="selo">Fora</span> ${fora.slice(0, 3).map((i) => `<s>${esc(nomeDe(i))}</s>`).join(', ')}${mais > 0 ? ` e mais\u00a0${mais}` : ''}</p><p>Quem saiu só assiste: bico calado!</p></div></div>`;
  }
  // Primeiro as dicas, com o relógio parado. match.timer só nasce na conversa.
  function telaRoda() {
    const { round } = match;
    const livre = round.mode === 'livre';
    show('roda', `${topoPartida(match.fora.length ? livre ? 'Continuem a história' : 'Mais uma dica!' : livre ? 'Hora da história' : 'Hora das dicas')}
      <div class="conteudo centro">
        ${faixaSurpresa()}
        <div class="passar-avatar">${art.avatar(match.inicio)}</div>
        <p class="titulo enorme passar-nome">${esc(nomeDe(match.inicio))} começa.</p>
        <p class="apoio-forte">${livre ? 'Uma frase por pessoa, em roda.' : match.fora.length ? 'Mesma palavra, dica nova!' : 'Uma dica curta por pessoa, em roda!'}</p>
        ${faixaFora()}
        ${botaoRever()}
      </div>
      <footer class="rodape"><p class="rodape-nota">O relógio ainda está parado.</p>
        <button type="button" class="botao primario largo" data-acao="fimDaRoda">${livre ? 'Fim da história' : 'Todos deram a dica'}</button></footer>`);
  }
  function telaConversa() {
    const { round } = match;
    if (!match.timer) { match.timer = relogio.novo(round.settings.time); saveMatch(); }
    const t = match.timer;
    const nota = { classico: 'Conversem: quem deu dica suspeita?', sosia: 'Alguém aqui recebeu outra palavra.', caos: round.names.length > 3 ? 'Ninguém sabe quantos estão por fora.' : '', livre: 'Quem tentou estragar a história?' }[round.mode];
    show('conversa', `${topoPartida('Agora desconfiem!')}
      <div class="conteudo centro">
        ${faixaSurpresa()}
        ${faixaFora() || (nota ? `<p class="apoio-forte">${nota}</p>` : '')}
        ${relogioHtml(t, 'Tempo de conversa')}
        ${relogioBotoes(t)}
        ${botaoRever()}
      </div>
      <footer class="rodape"><button type="button" class="botao primario largo" data-acao="votacao">Ir para a votação</button></footer>`);
    correr(t, 'de conversa');
  }
  // Põe o relógio da tela para andar. aoFim roda uma vez, quando o tempo acaba.
  let bater = () => {}; // redesenha já o relógio, depois de pausar ou somar tempo
  function correr(t, semLimite, aoFim) {
    botaoPausa();
    let last = -1;
    const tick = () => {
      const el = $('.relogio');
      if (!el) return;
      const set = (num, small) => { $('.numero', el).textContent = num; $('small', el).textContent = small; };
      if (!t.limit) return set(mmss((t.pausedAt || Date.now()) - t.startAt, true), t.pausedAt ? 'em pausa' : semLimite);
      const left = relogio.resta(t);
      const sec = Math.ceil(left / 1000);
      const paused = !t.endAt;
      set(mmss(left), left <= 0 ? 'Acabou!' : paused ? 'em pausa' : 'restantes');
      $('.relogio-tempo', el).style.setProperty('--gasto', String(100 - (left / t.total) * 100));
      el.classList.toggle('pausado', paused && left > 0);
      el.classList.toggle('esgotado', left <= 0);
      el.classList.toggle('acabando', !paused && left > 0 && sec <= 10);
      if (left <= 0 && !t.rang) {
        t.rang = true;
        saveMatch();
        botaoPausa();
        // Venceu com o app fechado: reabrir não toca. Etapa curta só troca de vez.
        if (last !== -1) {
          if (t.limit <= 10) soar('troca', 40); else soar('fim', [200, 100, 200]);
        }
        // Fora deste passo: aoFim pode trocar de tela, até com o tempo já vencido ao reabrir.
        if (aoFim) setTimeout(() => { if (ticker === meu) aoFim(); });
      } else if (left > 0 && !paused && sec <= (t.limit > 60 ? 10 : 5) && sec !== last && last !== -1) sound.play('tique');
      last = sec;
    };
    clearInterval(ticker);
    const meu = ticker = setInterval(tick, 200);
    bater = tick;
    tick();
  }
  function botaoPausa() {
    const btn = $('[data-acao="pausar"]');
    if (!btn) return;
    const t = match.timer;
    btn.innerHTML = t.endAt ? `${ic('pausa')}<span>Pausar</span>` : `${ic('tocar')}<span>Seguir</span>`;
    btn.disabled = relogio.resta(t) <= 0;
  }
  function pausar() { // devolve true se o relógio estava andando
    const t = match.timer;
    if (!t) return false; // ainda na roda de dicas
    if (!t.limit) {
      if (t.pausedAt) return false;
      t.pausedAt = Date.now();
      return true;
    }
    if (!t.endAt) return false;
    t.left = relogio.resta(t);
    t.endAt = null;
    return t.left > 0;
  }
  function retomar() {
    const t = match.timer;
    if (!match.resume) return;
    match.resume = false;
    if (!t.limit) { t.startAt += Date.now() - (t.pausedAt || Date.now()); t.pausedAt = null; }
    else if (t.left > 0) t.endAt = Date.now() + t.left;
  }

  // ---------- 7 votação ----------
  const candidato = (type, name, i, fora = false) => `<label class="candidato${fora ? ' saiu' : ''}"><input type="${type}" name="${name}" value="${i}"${fora ? ' disabled' : ''}><span class="candidato-corpo">${art.avatar(i)}<span class="nome">${esc(nomeDe(i))}</span>${fora ? '<span class="selo">Fora</span>' : ''}</span></label>`;

  function telaVoto() {
    const i = match.turn;
    show('votar', `${topoPartida('Voto secreto')}
      <div class="conteudo">
        <div class="vez">${art.avatar(i)}<span>${esc(nomeDe(i))}, em quem você vota?</span></div>
        <div class="candidatos" role="radiogroup" aria-label="Em quem você vota">${vivos().filter((k) => k !== i).map((k) => candidato('radio', 'voto', k)).join('')}${match.fora.map((k) => candidato('radio', 'voto', k, true)).join('')}</div>
      </div>
      <footer class="rodape com-borda"><button type="button" class="botao primario largo" data-acao="confirmarVoto" disabled>Confirmar voto</button></footer>`);
  }
  // 3, 2, 1: todo mundo aponta de uma vez, sem olhar o vizinho. Depois a grade só registra.
  function telaAponta() {
    show('aponta', `${topoPartida('Dedo pronto?')}
      <div class="conteudo centro">
        <p class="apoio-forte">No já, todo mundo aponta a pessoa mais suspeita!</p>
        <div class="conta" role="status"><span class="numero">${ic('olho')}</span></div>
      </div>
      <footer class="rodape"><button type="button" class="botao pequeno largo" data-acao="pularAponta">Pular</button></footer>`);
    const mostra = (text, cls, som, vibra) => {
      $('.conta').innerHTML = `<span class="numero ${cls}">${text}</span>`;
      soar(som, vibra);
    };
    [3, 2, 1].forEach((n, i) => depois(1700 + i * 900, () => mostra(n, 'bate', 'conta', 40)));
    depois(4400, () => {
      $('.rodape .botao').style.visibility = 'hidden'; // quem ia tocar em Pular não acerta a tela seguinte
      mostra('JÁ!', 'bate ja', 'ja', [120, 40, 120]);
    });
    depois(6200, () => ir('apontar'));
  }
  // Uma pessoa sai por votação, em todos os modos.
  function telaApontar(tie) {
    const list = tie ? match.tied : vivos();
    show('votar', `${topoPartida(tie ? 'Deu empate!' : 'Quem está por fora?')}
      <div class="conteudo">
        <p class="apoio-forte">${match.fora.length ? `${nesta()}. ` : ''}${tie ? 'Conversem e escolham quem sai.' : 'Marquem quem foi mais apontado.'}</p>
        <div class="candidatos" role="radiogroup" aria-label="Quem sai">${list.map((i) => candidato('radio', 'acusado', i)).join('')}${tie ? '' : match.fora.map((i) => candidato('radio', 'acusado', i, true)).join('')}</div>
      </div>
      <footer class="rodape com-borda"><p class="rodape-nota">Só uma pessoa sai por votação.</p>
        <button type="button" class="botao primario largo" data-acao="acusar" disabled>Acusar</button>${tie ? '' : voltarConversa}</footer>`);
  }
  // Quem saiu não vota: o lugar fica null e a vez passa adiante.
  function pularFora(votes) {
    while (match.fora.includes(votes.length)) votes.push(null);
    return votes;
  }
  function julgar(i) {
    // Quem veio da contagem dos votos já está com o celular na mesa.
    ir(match.stage === 'votos' ? 'acusacao' : 'mesa', { accused: [i], tied: [], slots: 0, aberto: false });
  }

  // ---------- 7b acusação ----------
  // O resultado só entra na página quando a sua hora chega. Nada aqui pontua: isso é só em encerrar().
  function telaMesa(text, acao, botao) {
    show('mesa', `${topoPartida('')}
      <div class="conteudo centro">
        <div class="mascote-medio">${art.mascote('suspeito')}</div>
        <h2 class="titulo enorme mesa-titulo" tabindex="-1">Celular no meio da mesa!</h2>
        <p class="apoio-forte">${text}</p>
      </div>
      <footer class="rodape"><button type="button" class="botao primario largo" data-acao="${acao}">${botao}</button></footer>`);
  }
  function telaVotos() {
    const { counts } = engine.tallyVotes(match.round, match.votes, match.fora);
    const top = Math.max(...counts);
    const list = counts.map((_, i) => i).filter((i) => counts[i]).sort((a, b) => counts[b] - counts[a] || a - b);
    show('votos', `${topoPartida('Contagem dos votos')}
      <div class="conteudo"><ol class="votos">${list.map((i) => `<li class="cartao">${art.avatar(i)}
        <div><p class="nome"><span class="quem">${esc(nomeDe(i))}</span><span class="so-leitor">: </span><span class="quantos">${plural(counts[i], 'voto', 'votos')}</span></p>
        <span class="barra" aria-hidden="true"><i style="width:${Math.round((counts[i] / top) * 100)}%"></i></span></div></li>`).join('')}</ol></div>
      <footer class="rodape com-borda"><button type="button" class="botao primario largo" data-acao="aposVotos">${match.tied.length ? 'Resolver o empate' : 'Revelar'}</button></footer>`);
  }
  const conta = () => (state.partida ? state.partida.conta : 0); // rodadas já terminadas: não muda ao recarregar
  // O papel de quem saiu, e só. A palavra e os outros papéis ficam de fora enquanto o jogo continua.
  function avisoSaida(i, situacao) {
    const { round } = match;
    const nome = esc(nomeDe(i));
    if (round.players[i].role === 'impostor') return situacao === 'continua' ? `${nome} estava por fora. Ainda tem impostor entre vocês!` : `${nome} estava por fora!`;
    if (situacao !== 'continua') return `${nome} era civil. Acabaram as chances dos civis!`;
    // No Caos, a frase não pode dizer se há um ou mais.
    const frases = round.mode !== 'caos' && round.impostorCount === 1
      ? ['O impostor continua entre vocês!', 'O impostor agradece. O jogo continua!', 'Bola fora! O impostor segue no jogo.']
      : ['Ainda tem impostor entre vocês!', 'Bola fora! O jogo continua.', 'Não foi desta vez. O jogo continua!'];
    return `${nome} era civil. ${variar(frases, match.fora.length + conta())}`;
  }
  function telaAcusacao() {
    const { round, fora, aberto } = match;
    const [i] = match.accused;
    const flagra = round.players[i].role === 'impostor';
    const saiu = [...fora, i];
    const situacao = engine.standing(round, saiu);
    const pegou = saiu.some((k) => round.players[k].role === 'impostor');
    show('acusacao', `${topoPartida(fora.length ? nesta() : '')}
      <div class="conteudo centro">
        <div class="reu${aberto ? '' : ' suspense'}">${art.avatar(i)}${aberto ? `<p class="carimbo ${flagra ? 'fora' : 'limpo'}">${flagra ? 'POR FORA!' : 'ERA CIVIL!'}</p>` : ''}</div>
        <h2 class="titulo pergunta" tabindex="-1">${aberto ? avisoSaida(i, situacao) : `${esc(nomeDe(i))}, você está por fora?`}</h2>
      </div>
      <footer class="rodape">${aberto
    ? `<button type="button" class="botao primario largo" data-acao="seguirAcusacao">${situacao === 'continua' ? 'Continuar o jogo' : situacao === 'grupo' ? 'Continuar' : pegou ? 'E quem escapou?' : 'Então quem era?'}</button>`
    : '<button type="button" class="botao pequeno largo" data-acao="abrirAcusacao">Adiantar</button>'}</footer>`, { cor: art.cor(i), cls: aberto ? 'bateu' : '' });
    if (aberto) return;
    sound.drum(2500);
    depois(2500, abrirAcusacao);
  }
  function abrirAcusacao() {
    if (!match || match.stage !== 'acusacao' || match.aberto) return;
    const flagra = match.round.players[match.accused[0]].role === 'impostor';
    ir('acusacao', { aberto: true });
    travar(1000); // o toque que ia no Adiantar não pula o carimbo
    if (flagra) soar('flagra', [90, 40, 160], BATIDA); else soar('inocente', 70, BATIDA);
  }
  function telaQuemEra() {
    const { missed, caught } = match.verdict;
    const uma = missed.length === 1;
    show('quemEra', `${topoPartida('')}
      <div class="conteudo centro">
        <h2 class="titulo pergunta" tabindex="-1">${uma ? `Era ${esc(nomeDe(missed[0]))}!` : caught.length ? 'Escaparam por pouco!' : 'Estavam por fora!'}</h2>
        ${uma ? `<div class="reu">${art.avatar(missed[0])}<p class="carimbo fora">POR FORA!</p></div>`
    : `<ul class="fila-avatares">${missed.map((i) => pessoa(i, '<span class="selo escapou">Por fora</span>')).join('')}</ul>`}
      </div>
      <footer class="rodape"><button type="button" class="botao primario largo" data-acao="verResultado">Ver o resultado</button></footer>`, { cor: art.cor(missed[0]), cls: uma ? 'bateu' : '' });
  }
  // A pessoa sai de verdade aqui: ou o jogo segue sem ela, com a mesma palavra, ou a rodada acaba.
  function seguirAcusacao() {
    const { round } = match;
    const fora = [...match.fora, match.accused[0]];
    const votadas = match.votes.length ? [...match.votadas, match.votes] : match.votadas;
    const saida = { fora, votadas, votes: [], accused: [], turn: 0, aberto: false };
    if (engine.standing(round, fora) === 'continua') {
      return ir('roda', Object.assign(saida, { timer: null, resume: false, inicio: engine.nextStarter(round, fora, match.inicio) }));
    }
    const verdict = engine.judge(round, fora);
    Object.assign(match, saida, { verdict });
    if (verdict.missed.length) {
      ir('quemEra');
      soar('flagra', [90, 40, 160], verdict.missed.length === 1 ? BATIDA : 0); // com vários não há carimbo
    } else if (round.settings.lastChance && round.word) ir('chance', { shown: false });
    else encerrar(false);
  }
  function encerrar(stolen) {
    const { round, verdict } = match;
    const gains = engine.score(round, verdict, stolen);
    const scores = Object.assign({}, state.scores);
    round.names.forEach((n, i) => { scores[n] = (scores[n] || 0) + gains[i]; });
    const now = Date.now();
    const aberta = state.partida || engine.openSession(null, round.names, state.settings.rounds, now); // rodada salva pela versão anterior
    const partida = engine.closeRound(aberta, round, { verdict, gains, votings: match.votadas, now });
    Object.assign(match, { stolen, gains, stage: 'resultado', rodada: { n: partida.feitas, total: partida.total } });
    save({ scores, match, partida }); // placar, partida e etapa juntos: recarregar não pontua de novo
    desenhar();
    soar(['grupo', 'meia'].includes(engine.outcome(round, verdict, stolen, gains)) ? 'grupo' : 'impostor', 60);
  }

  // ---------- 8 chance ----------
  function telaChance() {
    const { round, verdict, shown } = match;
    const um = verdict.caught.length === 1;
    show('chance', `${topoPartida('Última chance')}
      <div class="conteudo centro">
        <div class="mascote-medio">${art.mascote('pego')}</div>
        ${shown ? `<div class="cartao revelada"><p>A palavra era</p><p class="palavra-revelada">${esc(round.word)}</p></div><p class="apoio-forte">O palpite estava certo?</p>`
    : `<ul class="fila-avatares">${verdict.caught.map((i) => pessoa(i)).join('')}</ul>
           <p class="apoio-forte">${um ? 'A turma achou você! Diga em voz alta qual era a palavra.' : 'A turma achou vocês! Combinem um palpite e digam em voz alta qual era a palavra.'}</p>`}
      </div>
      <footer class="rodape">${shown ? `<div class="linha-botoes">
          <button type="button" class="botao" data-acao="errou">Errou</button>
          <button type="button" class="botao primario" data-acao="acertou">Acertou</button></div>`
    : '<button type="button" class="botao primario largo" data-acao="mostrarPalavra">Mostrar a palavra</button>'}</footer>`);
  }

  // ---------- 9 resultado ----------
  function telaResultado() {
    const { round, verdict, stolen, gains } = match;
    const fim = engine.outcome(round, verdict, stolen, gains);
    const fugas = verdict.missed.length;
    const um = round.impostorCount === 1;
    const impostores = round.players.map((p, i) => i).filter((i) => round.players[i].role === 'impostor');
    const titulo = { roubada: 'Vitória roubada!', grupo: 'Os civis venceram!', meia: 'Meia vitória!', impostor: um ? 'Vitória do impostor!' : 'Vitória dos impostores!' }[fim];
    const frases = {
      roubada: ['O palpite final acertou em cheio.', ...(um ? ['Caiu e ainda levou a taça!'] : []), 'Quem ri por último acerta a palavra.', 'Roubo no apito final!'],
      grupo: ['Ninguém escapou desta vez.', 'Zé Migué viu tudo e aprovou.', 'Faro fino, serviço completo.', 'A lorota não colou.'],
      impostor: um ? ['Enganou todo mundo.', 'Zé Migué ficou com orgulho.', 'Mentiu bonito e saiu de fininho.', 'Cara de paisagem nota dez.']
        : ['Enganaram todo mundo.', 'Zé Migué ficou com orgulho.', 'Mentiram bonito e saíram de fininho.', 'Cara de paisagem nota dez.'],
    };
    const frase = fim === 'roubada' || fim === 'grupo' ? variar(frases[fim], conta())
      : !fugas ? 'Pegaram todos, mas sobrou para civil.' // só em rodada da versão anterior
      : fim === 'meia' ? `${plural(fugas, 'impostor escapou', 'impostores escaparam')}.`
        : verdict.caught.length ? 'Nem todos foram pegos.' : variar(frases.impostor, conta());
    const selo = (i) => (stolen ? '<span class="selo escapou">Acertou</span>' : verdict.caught.includes(i) ? '<span class="selo flagra">No flagra</span>' : '<span class="selo escapou">Escapou</span>');
    const palavra = !round.word ? '' : round.decoy
      ? `<div class="cartao revelada"><div class="par-palavras"><div><p>A palavra</p><p class="palavra-revelada">${esc(round.word)}</p></div><div><p>A sósia</p><p class="palavra-revelada">${esc(round.decoy)}</p></div></div></div>`
      : `<div class="cartao revelada"><p>A palavra era</p><p class="palavra-revelada">${esc(round.word)}</p></div>`;
    const { rodada } = match;
    telaFinal({
      titulo, frase, gains,
      nota: rodada ? `<p class="rodada">Rodada ${rodada.n}${rodada.total ? ` de ${rodada.total}` : ''}</p>` : '',
      botoes: ultimaRodada() ? '<button type="button" class="botao primario largo" data-acao="verPodio">Ver o pódio</button>' : '',
      mascote: { grupo: 'pego', meia: 'suspeito' }[fim] || 'vitoria',
      cls: { roubada: 'roubada', grupo: '', meia: 'meia' }[fim] ?? 'venceu-impostor',
      html: `${palavra}
        <div class="cartao revelada"><h3 class="subtitulo">${um ? 'Estava por fora' : 'Quem estava por fora'}</h3><ul class="fila-avatares">${impostores.map((i) => pessoa(i, selo(i))).join('')}</ul></div>
        ${verdict.innocentsAccused.length ? `<div class="cartao revelada"><h3 class="subtitulo">Saiu sem culpa</h3><ul class="fila-avatares">${verdict.innocentsAccused.map((i) => pessoa(i, '<span class="selo injustica">Civil</span>')).join('')}</ul></div>` : ''}`,
    });
  }
  function telaFinal({ titulo, frase, nota = '', botoes = '', html = '', gains, mascote = 'vitoria', cls = '', outro = 'Mudar ajustes' }) {
    const order = nomes().map((_, i) => i).sort((a, b) => (state.scores[nomeDe(b)] || 0) - (state.scores[nomeDe(a)] || 0) || a - b);
    show('resultado', `
      <div class="confete" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <div class="conteudo centro">
        <div class="mascote-medio">${art.mascote(mascote)}</div>
        ${nota}<div class="faixa"><h2 class="titulo" tabindex="-1">${esc(titulo)}</h2><p>${esc(frase)}</p></div>
        ${html}
        <div class="cartao"><h3 class="subtitulo">Placar</h3><ol class="placar">${order.map((i) => `<li>${art.avatar(i)}<span class="nome">${esc(nomeDe(i))}</span>${gains[i] ? `<span class="ganho">+${gains[i]}</span>` : ''}${pontos(nomeDe(i))}</li>`).join('')}</ol></div>
      </div>
      <footer class="rodape com-borda">
        ${botoes || `<button type="button" class="botao primario largo" data-acao="deNovo">Jogar de novo</button>
        <button type="button" class="botao pequeno largo" data-acao="mudarAjustes">${outro}</button>`}
      </footer>`, { cls });
    contarPontos(order, gains);
  }
  // Os pontos novos entram um a um, quando a linha aparece. O número certo já está na tela se nada puder se mexer.
  function contarPontos(order, gains) {
    if (tela.dataset.entra !== 'avanca' || calmo() || !g.IntersectionObserver) return;
    const linhas = $$('.conteudo > .cartao:last-child .placar li');
    const olho = new IntersectionObserver((list) => list.filter((x) => x.isIntersecting).forEach(({ target }) => {
      olho.unobserve(target);
      const { el, num, fim, ganho } = target.conta;
      for (let k = 1; k <= ganho; k++) depois(320 + k * 110, () => { num.data = fim - ganho + k; });
      depois(320 + ganho * 110, () => el.classList.add('subiu'));
    }), { root: $('.conteudo'), threshold: 0.6 });
    order.forEach((i, k) => {
      const el = linhas[k] && $('.pontos', linhas[k]);
      const ganho = Math.min(6, gains[i]);
      const num = el && [...el.childNodes].find((x) => x.nodeType === 3);
      if (!num || !(ganho > 0)) return;
      const fim = Number(num.data);
      el.style.minWidth = `${el.offsetWidth}px`; // de 9 para 10, a linha não anda
      linhas[k].conta = { el, num, fim, ganho };
      num.data = fim - ganho;
      olho.observe(linhas[k]);
    });
  }

  // ---------- 10 pódio ----------
  const ultimaRodada = () => Boolean(match.rodada && match.rodada.total && match.rodada.n >= match.rodada.total && engine.sessionOver(state.partida));
  const juntar = (list) => { // índices -> 'Ana, Bia e Caio'
    const names = list.map(nomeDe);
    return names.length > 3 ? `empate de ${names.length} pessoas` : names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : names[0];
  };
  function telaPodio() {
    const { ranking, steps, extra } = engine.podium(state.partida, nomes());
    const degrau = ({ pontos: pts, pessoas }, k) => `<li class="degrau d${k + 1}">
        <div class="degrau-gente${pessoas.length > 1 ? ' varios' : ''}">${pessoas.slice(0, 3).map((i) => art.avatar(i)).join('')}</div>
        <p class="nome">${pessoas.length > 2 ? `${pessoas.length} pessoas` : pessoas.map((i) => esc(nomeDe(i))).join(' e ')}</p>
        <div class="degrau-base"><span class="numero">${k + 1}º</span><span>${plural(pts, 'ponto', 'pontos')}</span></div></li>`;
    show('podio', `
      <div class="confete" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <div class="conteudo centro">
        <div class="faixa"><h2 class="titulo" tabindex="-1">${steps.length ? `Troféu malandragem: ${esc(juntar(steps[0].pessoas))}` : 'Ninguém levou o troféu!'}</h2>
          <p>${steps.length ? `Fim da partida, em ${plural(state.partida.feitas, 'rodada', 'rodadas')}.` : 'Partida inteira sem um ponto.'}</p></div>
        ${steps.length ? `<ol class="podio">${steps.map(degrau).join('')}</ol>` : `<div class="mascote-medio">${art.mascote('suspeito')}</div>`}
        ${extra ? `<div class="cartao trofeu"><div class="degrau-gente${extra.pessoas.length > 1 ? ' varios' : ''}">${extra.pessoas.slice(0, 3).map((i) => art.avatar(i)).join('')}</div>
          <div><h3 class="subtitulo">${extra.nome}: ${esc(juntar(extra.pessoas))}</h3><p>${extra.texto}${extra.pessoas.length > 1 ? ' cada' : ''}</p></div></div>` : ''}
        <div class="cartao"><h3 class="subtitulo">Pontos da partida</h3><ol class="placar">${ranking.map(({ i, pontos: pts }) => `<li>${art.avatar(i)}<span class="nome">${esc(nomeDe(i))}</span><span class="pontos">${pts}<span class="so-leitor"> ${pts === 1 ? 'ponto' : 'pontos'}</span></span></li>`).join('')}</ol></div>
      </div>
      <footer class="rodape com-borda">
        <button type="button" class="botao primario largo" data-acao="deNovo">Revanche</button>
        <div class="linha-botoes">${podeChamar() ? '<button type="button" class="botao pequeno" data-acao="chamar">Chamar amigos</button>' : ''}
        <button type="button" class="botao pequeno" data-acao="mudarAjustes">Mudar ajustes</button></div>
      </footer>`);
  }
  let chamarFalhou = false; // tentou de tudo e nada funcionou: o botão some
  const podeCopiar = () => Boolean(navigator.clipboard && navigator.clipboard.writeText);
  const podeChamar = () => !chamarFalhou && (typeof navigator.share === 'function' || podeCopiar());
  async function chamar() {
    const { steps, extra } = engine.podium(state.partida, nomes());
    const text = `${[steps.length && `Troféu malandragem: ${juntar(steps[0].pessoas)}.`, extra && `${extra.nome}: ${juntar(extra.pessoas)}.`].filter(Boolean).join(' ')} Quem encara a próxima no Por Fora?`;
    // Dentro de um quadro, o endereço não é o do jogo.
    const url = g.top === g && /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title: 'Por Fora', text, url } : { title: 'Por Fora', text });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; } // desistiu; outro erro: tenta copiar
    }
    try {
      await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
      toast('Texto copiado! Cole na conversa.');
    } catch (e) {
      chamarFalhou = true;
      const btn = $('[data-acao="chamar"]');
      if (btn) btn.remove();
      toast('Este aparelho não deixou compartilhar.');
    }
  }

  // ---------- outros jogos ----------
  // Cada módulo se registra em PF.jogos[id] antes deste arquivo. O contrato está em CONTRATO.md.
  function jogos() { return PF.jogos || {}; }
  function modulo() { return jogos()[jogo]; }
  const dadosDe = (id) => (state.jogos && Object.hasOwn(state.jogos, id) ? state.jogos[id] : {});
  const guardarDados = (id, partial) => save({ jogos: Object.assign({}, state.jogos, { [id]: Object.assign({}, dadosDe(id), partial) }) });
  function botaoRegras() { return jogo ? `<button type="button" class="botao-icone" data-acao="regras" aria-label="Como jogar">${ic('ajuda')}</button>` : '<span></span>'; }
  function regras() {
    const id = jogo;
    const m = modulo();
    return dialog({
      title: m.nome, close: true,
      body: `<ol class="passos">${m.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`,
      buttons: [{ text: 'Entendi', value: 'ok', cls: 'primario' }],
    }).then((v) => { guardarDados(id, { visto: true }); return v; });
  }
  function iniciarJogo() {
    try {
      const check = engine.validatePlayers(state.names);
      if (!check.ok) return toast(check.error);
      match = null; // nova(p) enxerga os nomes de agora
      const nova = Object.assign({ timer: null }, modulo().nova(p), { jogo, names: check.names });
      if (!engine.isValidGame(nova, jogos())) throw new Error(`${jogo}: nova() devolveu uma partida que valida() recusa`);
      match = nova;
      saveMatch();
      manterTelaLigada();
      desenhar();
    } catch (e) {
      match = null;
      console.error(e);
      toast('Este jogo não abriu. Tente outra vez.');
    }
  }
  function comecar() {
    if (jogo) return iniciarJogo();
    if (!match && state.settings.mode !== 'livre' && !escolhidos().length) { // dá para chegar aqui sem passar pelos ajustes
      config();
      return toast('Escolha pelo menos 1 tema.');
    }
    novaPartida();
  }
  const naPartida = (from, to) => (state.partida ? { partida: engine.renameInSession(state.partida, from, to) } : {});

  // Tudo o que um módulo pode usar do app. Depois de um await, a partida pode ter acabado:
  // aí ir, salvar, tela, tampa e pontuar não fazem nada.
  const emPartida = () => Boolean(match && match.jogo);
  const p = Object.freeze({
    get partida() { return emPartida() ? match : null; },
    nomes: () => nomes().slice(),
    nome: nomeDe,
    pessoa, candidato: (type, name, i) => candidato(type, name, i), segmentos, interruptor, plural, variar,
    $, $$, esc, ic, dialog, confirmar, toast, travar,
    art, cenas,
    som: soar,
    temas: () => Object.values(themes()).filter((t) => t.words.length && (!t.adult || state.settings.adult)),
    embaralhar: (list) => engine.shuffle(list),
    inteiro: (n) => engine.randomInt(n),
    sortear(baralho, itens) {
      const { usados } = dadosDe(jogo);
      const { word } = engine.pickWord({ mode: '', themes: [baralho] }, { [baralho]: { words: itens } }, usados);
      guardarDados(jogo, { usados: engine.markUsed(usados, baralho, word, itens.length) });
      return itens.find((item) => item.w.trim() === word);
    },
    ajustes: () => Object.assign({}, dadosDe(jogo).ajustes),
    guardar(partial) { guardarDados(jogo, { ajustes: Object.assign({}, dadosDe(jogo).ajustes, partial) }); },
    comecar: () => { if (jogo && !match) iniciarJogo(); },
    topo: (title) => (match ? topoPartida(title) : topo(title, { extra: botaoRegras() })),
    tela(name, html, options) { if (jogo) show(`${jogo}-${name}`, html, options); },
    ir(stage, extra) {
      if (!emPartida()) return;
      if (!Object.hasOwn(modulo().telas, stage)) throw new Error(`${jogo}: não existe telas.${stage}`);
      ir(stage, extra);
    },
    salvar() { if (emPartida()) saveMatch(); },
    carta: pecasCarta,
    tampa({ jogada, faixa = '', ...rest }) {
      if (!emPartida()) return;
      abrirTampa({ ...rest, faixa: !faixa || /^\s*</.test(faixa) ? faixa : cenas.faixa(faixa), acao: `data-jogada="${esc(jogada)}"` });
    },
    fecharCarta,
    relogio(seconds, { rotulo = 'Tempo', botoes = false } = {}) {
      if (!match.timer) { match.timer = relogio.novo(seconds); saveMatch(); }
      return relogioHtml(match.timer, rotulo) + (botoes ? relogioBotoes(match.timer) : '');
    },
    correr(aoFim) { correr(match.timer, 'de jogo', aoFim); },
    resta: () => (match && match.timer ? relogio.resta(match.timer) : 0),
    pontuar(gains, som = 'grupo', vibra = 60) {
      if (!emPartida()) return;
      const end = engine.closeGame(match, state.scores, gains);
      if (!end) return;
      match = end.match;
      save(end); // placar e etapa juntos: recarregar não pontua de novo
      desenhar();
      soar(som, vibra);
    },
    resultado({ titulo, frase = '', html, cls, mascote }) {
      telaFinal({ titulo, frase, html, cls, mascote, gains: match.gains, outro: modulo().ajustes ? 'Mudar ajustes' : 'Mudar jogadores' });
    },
  });

  function largarPartida() {
    match = null;
    save({ match: null });
    if (wake) { wake.release().catch(() => {}); wake = null; }
  }

  // ---------- ações ----------
  const acoes = {
    som(el) {
      save({ sound: !state.sound });
      sound.set(state.sound);
      el.setAttribute('aria-pressed', String(state.sound));
      el.innerHTML = ic(state.sound ? 'som' : 'mudo');
      sound.play('toque');
    },
    ajuda,
    async jogar() {
      if (state.seenHelp || (await primeiraVez()) === 'ok') jogadores();
    },
    async instalar() {
      const ev = installEvent;
      installEvent = null;
      if (!ev) return void ensinarInstalar();
      ev.prompt(); // cada convite vale uma vez; se a pessoa recusar, o próximo toque mostra os passos
      const r = await ev.userChoice.catch(() => null);
      if (r && r.outcome === 'accepted') instalou();
    },
    async escolher(el) {
      jogo = el.dataset.id;
      if (dadosDe(jogo).visto || (await regras()) === 'ok') jogadores();
      else jogo = null;
    },
    regras,
    voltar() { if (screen === 'config' || (jogo && screen.startsWith(`${jogo}-`))) jogadores(); else inicio(); },
    async renomear(el) {
      const i = +el.dataset.i;
      const old = state.names[i];
      let name = '';
      const check = (d) => {
        const input = $('#nome-editado', d);
        name = engine.cleanName(input.value);
        const err = erroNome(name, i);
        mostrarErro(input, $('#erro-editado', d), err);
        if (err) input.focus();
        return !err;
      };
      const ok = await dialog({
        title: 'Mudar nome',
        body: `<label class="rotulo" for="nome-editado">Nome da pessoa</label><input class="campo" id="nome-editado" value="${esc(old)}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-describedby="erro-editado"><p class="erro" id="erro-editado" role="alert" hidden></p>`,
        buttons: [{ text: 'Cancelar', value: 'nao' }, { text: 'Salvar', value: 'sim', cls: 'primario', check }],
        setup(d) { d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'nome-editado') { e.preventDefault(); $('[data-valor="sim"]', d).click(); } }); },
      });
      if (ok !== 'sim' || name === old) return;
      const scores = Object.assign({}, state.scores);
      if (old in scores) { scores[name] = scores[old]; delete scores[old]; }
      save({ names: state.names.map((n, k) => (k === i ? name : n)), scores, ...naPartida(old, name) });
      listaJogadores();
    },
    async tirar(el) {
      const i = +el.dataset.i;
      const name = state.names[i];
      if (state.scores[name] > 0 && !(await confirmar(`Tirar ${name}?`, 'Os pontos dessa pessoa serão apagados.', 'Tirar'))) return;
      const scores = Object.assign({}, state.scores);
      delete scores[name];
      save({ names: state.names.filter((n) => n !== name), scores, ...naPartida(name, null) });
      listaJogadores();
      travar(550); // o próximo nome sobe para debaixo do dedo
      const near = $$('.jogador-nome')[Math.min(i, state.names.length - 1)];
      (near || $('#novo-nome')).focus({ preventScroll: true });
      toast(`${name} saiu do jogo.`);
    },
    async zerar() {
      if (await confirmar('Zerar o placar?', 'Todo mundo volta a zero.', 'Zerar')) {
        const { partida } = state; // zera junto a partida em andamento
        save({ scores: {}, ...(partida ? { partida: Object.assign({}, partida, { quando: 0 }) } : {}) });
        listaJogadores();
      }
    },
    config() {
      if (!jogo) config();
      else if (modulo().ajustes) modulo().ajustes(p);
      else iniciarJogo();
    },
    tema(el) {
      const { id } = el.dataset;
      const has = state.settings.themes.includes(id);
      save({ settings: Object.assign({}, state.settings, { themes: has ? state.settings.themes.filter((t) => t !== id) : [...state.settings.themes, id] }) });
      // Troca só o que mudou: refazer a tela toda pesa em celular fraco.
      el.setAttribute('aria-pressed', String(!has));
      el.classList.toggle('vivo', !has);
      const n = escolhidos().length;
      $('#n-temas').textContent = contagem(n);
      $('[data-acao="comecar"]').disabled = !n;
    },
    criarTema: () => editarTema(null),
    editarTema: (el) => editarTema(el.dataset.tema),
    comecar,
    async sair() {
      if (!match) return inicio();
      if (['resultado', 'podio'].includes(match.stage)) { largarPartida(); return jogadores(); }
      if (await confirmar('Sair da partida?', jogo ? 'Esta partida será perdida. O placar geral continua salvo.' : 'A rodada atual será perdida. O placar continua salvo.', 'Sair', 'Ficar')) { largarPartida(); inicio(); }
    },
    souEu() { ir('voto'); },
    mostrarCarta(el) {
      if (carta.el.classList.contains('aberta')) return fecharCarta();
      levantar(Infinity);
      el.setAttribute('aria-pressed', 'true');
      el.setAttribute('aria-label', 'Esconder');
    },
    proximaCarta() {
      if (match.review !== null) { rumo = 'volta'; retomar(); return ir(match.timer ? 'conversa' : 'roda', { review: null }); }
      sound.play('passa');
      if (match.turn + 1 < match.round.names.length) ir('passar', { turn: match.turn + 1 });
      else {
        ir('roda');
        if (match.surpresa) soar('surpresa', 40);
      }
    },
    fimDaRoda() { ir('conversa', { timer: null }); },
    pausar() {
      const t = match.timer;
      if (!pausar()) t.endAt = Date.now() + t.left;
      saveMatch();
      botaoPausa();
      bater();
    },
    maisTempo() {
      const t = match.timer;
      const left = relogio.resta(t);
      const run = t.endAt || left <= 0;
      t.left = left + 30000;
      t.total = Math.max(t.total, t.left);
      t.endAt = run ? Date.now() + t.left : null;
      t.rang = false;
      saveMatch();
      botaoPausa();
      bater();
    },
    async rever() {
      match.resume = pausar();
      saveMatch();
      botaoPausa();
      const who = await dialog({
        title: 'De quem é a carta?', close: true, grade: true, body: `<p>${match.timer ? 'O relógio está em pausa. ' : ''}Os outros, olhem para o lado.</p>`,
        buttons: vivos().map((i) => ({ text: nomeDe(i), value: String(i) })),
      });
      if (who !== null) return ir('carta', { review: +who });
      retomar();
      saveMatch();
      botaoPausa();
    },
    conversar() { retomar(); ir('conversa', { turn: 0, votes: [] }); },
    votacao() {
      match.resume = pausar();
      if (match.round.settings.voting === 'secreta') {
        const votes = pularFora([]);
        ir('passarVoto', { turn: votes.length, votes });
      }
      else ir('aponta');
    },
    pularAponta() { ir('apontar'); },
    confirmarVoto() {
      const input = $('input[name="voto"]:checked');
      if (!input) return;
      const votes = pularFora([...match.votes, +input.value]);
      sound.play('passa');
      if (votes.length < match.round.names.length) return ir('passarVoto', { votes, turn: votes.length });
      const r = engine.tallyVotes(match.round, votes, match.fora);
      ir('apuracao', { votes, accused: r.accused, tied: r.tied, slots: r.slots });
    },
    verVotos() { ir('votos'); },
    aposVotos() {
      if (match.tied.length) ir('desempate');
      else julgar(match.accused[0]);
    },
    acusar() {
      const input = $('input[name="acusado"]:checked');
      if (input) julgar(+input.value);
    },
    revelar() { ir('acusacao', { aberto: false }); },
    abrirAcusacao,
    seguirAcusacao,
    verResultado() { encerrar(false); },
    verPodio() { ir('podio'); soar('podio', [60, 40, 60, 40, 160]); },
    chamar,
    mostrarPalavra() { ir('chance', { shown: true }); soar('revela', 20); },
    errou() { encerrar(false); },
    acertou() { encerrar(true); },
    deNovo: comecar,
    mudarAjustes() {
      largarPartida();
      if (!jogo) config();
      else if (modulo().ajustes) modulo().ajustes(p);
      else jogadores();
    },
  };

  tela.addEventListener('click', (e) => {
    const el = e.target.closest('[data-acao],[data-jogada]');
    if (!el || el.disabled || performance.now() < lockedUntil) return;
    rumo = ['voltar', 'sair', 'conversar', 'mudarAjustes'].includes(el.dataset.acao) || /^(voltar|corrigir)/.test(el.dataset.jogada) || 'volta' in el.dataset ? 'volta' : '';
    if (el.dataset.jogada) { // botão de um módulo
      if (!jogo) return;
      sound.play(el.closest('.linha-espiar') ? 'passa' : 'toque');
      return void modulo().acoes[el.dataset.jogada](p, el);
    }
    if (!['som', 'mostrarCarta', 'proximaCarta', 'confirmarVoto', 'abrirAcusacao', 'verPodio'].includes(el.dataset.acao)) sound.play('toque');
    acoes[el.dataset.acao](el);
  });
  // Cutucou o Zé Migué no início: ele bate palma.
  tela.addEventListener('click', (e) => { // no click, e não no pointerdown: é ele que libera o áudio
    const ze = e.target.closest('.inicio-mascote');
    if (!ze || ze.classList.contains('palma') || calmo()) return;
    ze.classList.add('palma');
    sound.play('confete');
    depois(720, () => ze.classList.remove('palma'));
  });
  tela.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#novo-nome');
    if (!input) return;
    const name = engine.cleanName(input.value);
    const err = state.names.length >= engine.MAX_PLAYERS ? 'O máximo é de 20 jogadores.' : erroNome(name, -1);
    mostrarErro(input, $('#erro-nome'), err);
    input.focus();
    if (err) return soar('erro', 30);
    save({ names: [...state.names, name] });
    input.value = '';
    sound.play('toque');
    listaJogadores();
    const box = $('.conteudo');
    box.scrollTop = box.scrollHeight;
  });
  tela.addEventListener('input', (e) => {
    if (e.target.id === 'novo-nome') mostrarErro(e.target, $('#erro-nome'), '');
  });
  tela.addEventListener('change', async (e) => {
    const { name, value, checked } = e.target;
    if (jogo) { // campo de um módulo: não pode mexer nos ajustes do impostor
      if (screen !== 'jogadores' && modulo().mudou) modulo().mudou(p, e.target);
      return;
    }
    if (screen === 'config') {
      if (name === 'adult') {
        const list = state.settings.themes.filter((t) => t !== 'festa18');
        if (!checked) return ajustar({ adult: false, themes: list });
        const ok = await confirmar('Todo mundo tem 18 anos?', 'Este pacote fala de balada, bebida e paquera. Só para maiores.', 'Sim, todos', 'Ainda não', false);
        return ajustar(ok ? { adult: true, themes: [...list, 'festa18'] } : { adult: false });
      }
      if (['hint', 'lastChance', 'surprise'].includes(name)) return ajustar({ [name]: checked });
      if (name === 'time' || name === 'rounds') return ajustar({ [name]: +value });
      if (name === 'impostors') return ajustar({ impostors: value === 'auto' ? 'auto' : +value });
      if (['mode', 'voting', 'hintLevel'].includes(name)) return ajustar({ [name]: value });
    }
    if (name === 'voto') $('[data-acao="confirmarVoto"]').disabled = false;
    if (name === 'acusado') $('[data-acao="acusar"]').disabled = false;
  });

  // ---------- aparelho ----------
  let wake = null; // uma trava só; o aparelho a solta sozinho quando o app sai da frente
  let pedindo = false;
  function manterTelaLigada() {
    if (pedindo || document.hidden || !navigator.wakeLock || (wake && !wake.released)) return;
    pedindo = true;
    try {
      navigator.wakeLock.request('screen').then((w) => {
        pedindo = false;
        if (match) wake = w; else w.release().catch(() => {}); // saiu da partida antes da resposta
      }, () => { pedindo = false; });
    } catch (e) { pedindo = false; }
  }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
  });
  function instalou() {
    instalado = true;
    installEvent = null;
    const b = screen === 'inicio' && $('[data-acao="instalar"]');
    if (b) b.remove();
  }
  addEventListener('appinstalled', instalou);
  // No computador de desenvolvimento, só com ?sw, para não testar versão velha.
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || local) && (!local || location.search === '?sw')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Outra aba mexeu no jogo: recarrega para não gravar dados velhos por cima.
  addEventListener('storage', (e) => { 
    if (e.key !== store.KEY && e.key !== null) return;
    const typing = $('dialog[open]', app) || ($('#novo-nome') && $('#novo-nome').value);
    if (typing && !match) state = store.load(); // sem apagar o que está sendo escrito
    else location.reload();
  });

  // ---------- começo ----------
  const STAGES = ['passar', 'carta', 'roda', 'conversa', 'passarVoto', 'voto', 'aponta', 'apontar', 'apuracao', 'votos', 'desempate', 'mesa', 'acusacao', 'quemEra', 'chance', 'resultado', 'podio'];
  // Rodada de uma versão em que a votação encerrava tudo: ninguém saiu ainda, e o empate valia várias vagas.
  function atualizar(m) {
    if (!m || m.jogo || !m.round) return;
    if (m.fora === undefined) m.fora = [];
    if (m.inicio === undefined) m.inicio = m.round.startIndex;
    if (!Array.isArray(m.votadas)) m.votadas = [];
    if (m.stage === 'desempate' && m.accused.length && m.votes.length === m.round.names.length) {
      Object.assign(m, engine.tallyVotes(m.round, m.votes, m.fora));
      delete m.counts;
      m.stage = m.tied.length ? 'desempate' : 'votos';
    }
    if (m.stage === 'desempate') m.slots = 1;
  }
  function partidaInteira(m) {
    if (!m || !m.round || !STAGES.includes(m.stage)) return false;
    const n = m.round.names.length;
    const isIndex = (i) => Number.isInteger(i) && i >= 0 && i < n;
    const list = (v) => Array.isArray(v) && v.every(isIndex);
    if (!isIndex(m.turn) || !(m.review === null || isIndex(m.review)) || ![m.accused, m.tied, m.fora].every(list)) return false;
    const fim = ['quemEra', 'chance', 'resultado', 'podio'].includes(m.stage);
    if (!Array.isArray(m.votes) || (!fim && !engine.validOut(m.round, m.fora))) return false;
    if (!m.votes.every((v, i) => (m.fora.includes(i) ? v === null : isIndex(v)))) return false;
    const joga = (i) => fim || !m.fora.includes(i);
    if (!isIndex(m.inicio) || ![m.inicio, ...m.accused, ...m.tied, ...(m.review === null ? [] : [m.review])].every(joga)) return false;
    const num = Number.isFinite;
    if (!engine.isValidTimer(m.timer)) return false;
    if (!m.timer && !['passar', 'carta', 'roda', 'conversa'].includes(m.stage)) return false;
    if (['passarVoto', 'voto'].includes(m.stage) && m.votes.length !== m.turn) return false;
    if (['apuracao', 'votos'].includes(m.stage) && m.votes.length !== n) return false;
    if ((m.stage === 'desempate' || (['apuracao', 'votos'].includes(m.stage) && m.tied.length)) && !(m.slots > 0 && m.tied.length > m.slots)) return false;
    if (['mesa', 'acusacao'].includes(m.stage) && m.accused.length !== 1) return false;
    if (['passarVoto', 'voto'].includes(m.stage) && !joga(m.turn)) return false;
    const v = m.verdict;
    if (m.stage === 'quemEra' && !(v && Array.isArray(v.missed) && v.missed.length)) return false;
    if (fim && !(v && [v.caught, v.missed, v.innocentsAccused].every(list))) return false;
    const r = m.rodada; // rodada salva pela versão anterior não tem
    if (r && !(typeof r === 'object' && Number.isInteger(r.n) && Number.isInteger(r.total))) return false;
    return !['resultado', 'podio'].includes(m.stage) || (Array.isArray(m.gains) && m.gains.length === n && m.gains.every(num));
  }
  try {
    atualizar(match);
    if (match && match.jogo) {
      if (engine.isValidGame(match, jogos())) {
        jogo = match.jogo;
        if (modulo().aoRetomar) { modulo().aoRetomar(match); saveMatch(); }
        desenhar();
        manterTelaLigada();
      } else { largarPartida(); inicio(); } // módulo ausente ou dados que ele não aceita: placar e nomes ficam
    } else if (partidaInteira(match)) {
      if (match.stage === 'carta' && match.review === null) match.stage = 'passar'; // quem recarregou pode ser outra pessoa
      if (match.stage === 'voto') match.stage = 'passarVoto';
      if (match.stage === 'podio' && !ultimaRodada()) match.stage = 'resultado'; // sem as contas da partida
      if (!engine.SURPRISES.includes(match.surpresa)) match.surpresa = null;
      if (match.stage === 'conversa' && match.resume) { retomar(); saveMatch(); }
      desenhar();
      manterTelaLigada();
    } else { if (match) largarPartida(); inicio(); }
  } catch (e) { // partida salva estragada
    largarPartida();
    inicio();
  }
})(globalThis);
