// Contrabando: responda à pergunta e encaixe a palavra secreta sem ninguém notar.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});
  const PREPARO = 10;
  const FALA = 25;
  const RESPOSTA = 10;
  const FISCALIZA = 20;
  const MAX_MALAS = 5; // com mais gente, há rodízio
  const BATIDA = 260; // o carimbo encosta na mala: animação contrabando-bate, no CSS
  const TIPOS = ['passou', 'pego', 'calou'];
  const ETAPAS = ['mala', 'alfandega', 'preparo', 'rever', 'falando', 'mesa', 'resposta', 'carimbos', 'revelada', 'parcial', 'resultado'];

  // ---------- regras, sem tela ----------
  const lista = () => PF.conteudo.contrabando;
  const dono = (m) => m.equipe[m.turn];
  const palavraDe = (m, k) => m.opcoes[k][m.escolhas[k]];
  const carimbos = (m) => (m.names.length === 3 ? 2 : 3) + (m.cheia ? 2 : 0);
  const maxAcertos = (m) => Math.min(carimbos(m), m.names.length - 1);
  // Os pontos saem sempre dos resultados: corrigir é só apagar o último.
  function pontos(m) {
    const total = m.names.map(() => 0);
    m.resultados.forEach((r, k) => {
      if (r.tipo === 'passou') total[m.equipe[k]] += 2;
      if (r.tipo === 'pego') r.quem.forEach((i) => { total[i] += 1; });
    });
    return total;
  }

  // Rodízio em fila: [[nome, ficha], ...]. Quem levou mala volta ao fim da fila, na mesma ordem em que estava.
  const natural = (x) => Number.isInteger(x) && x >= 0;
  function historico(p) {
    const { idas } = p.ajustes();
    return Array.isArray(idas) ? idas.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && natural(x[1])) : [];
  }
  function sortearEquipe(p, idas) {
    const nomes = p.nomes();
    const ultima = new Map(idas);
    const quando = (i) => ultima.get(nomes[i]) || 0;
    const fila = p.embaralhar(nomes.map((_, i) => i)).sort((a, b) => quando(a) - quando(b)).slice(0, MAX_MALAS);
    const roda = fila.slice().sort((a, b) => a - b);
    const inicio = p.inteiro(roda.length); // segue a roda, começando de alguém ao acaso
    const equipe = [...roda.slice(inicio), ...roda.slice(0, inicio)];
    const ultimaFicha = idas.reduce((s, x) => Math.max(s, x[1]), 0);
    return { equipe, fichas: equipe.map((i) => ultimaFicha + 1 + fila.indexOf(i)) };
  }
  function anotarIda(p) {
    const m = p.partida;
    const nome = p.nome(dono(m));
    const idas = [...historico(p).filter((x) => x[0] !== nome), [nome, m.fichas[m.turn]]];
    p.guardar({ idas: idas.slice(-80) });
  }

  // Três palavras de temas diferentes por pessoa, sem repetir na partida.
  function sortearOpcoes(p, quantas) {
    const palavras = lista().palavras.filter((x) => x.w !== 'Carimbo'); // está escrita na tela da alfândega
    const saiu = new Set();
    return Array.from({ length: quantas }, () => {
      const temas = [];
      return [0, 1, 2].map(() => {
        const livres = palavras.filter((x) => !temas.includes(x.tema));
        const { tema } = livres[p.inteiro(livres.length)]; // tema maior sai mais: todas as palavras rodam por igual
        temas.push(tema);
        const doTema = palavras.filter((x) => x.tema === tema);
        let w;
        do { w = p.sortear(tema, doTema).w; } while (saiu.has(w));
        saiu.add(w);
        return w;
      });
    });
  }
  // Sem acento, maiúscula nem plural simples: "Elefantes" e "elefante" dão na mesma.
  const singular = (t) => t.replace(/oes$/, 'ao').replace(/([aeou])is$/, '$1l').replace(/ns$/, 'm').replace(/([rz])es?$/, '$1').replace(/s$/, '');
  const simples = (s, forma = singular) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(forma).join(' ');
  const crua = (t) => t; // "heróis" não vem de "herol": compara também sem mexer no plural
  const entrega = (pergunta, palavras) => palavras.some((w) => [singular, crua].some((f) => simples(pergunta, f).includes(simples(w, f))));
  // A pergunta não pode entregar a palavra de ninguém que ainda vai jogar, nem de quem responde.
  function novaPergunta(p, m, turn) {
    const itens = lista().perguntas.map((w) => ({ w }));
    const palavras = m.equipe.map((_, k) => k).filter((k) => k >= turn).map((k) => palavraDe(m, k));
    const inedita = (w) => !m.feitas.includes(w);
    const limpa = (w) => inedita(w) && !entrega(w, palavras);
    const serve = itens.some((x) => limpa(x.w)) ? limpa : inedita;
    let w;
    do { w = p.sortear('perguntas', itens).w; } while (!serve(w));
    return w;
  }

  function abrirVez(p, turn, extra) {
    const m = { ...p.partida, ...extra };
    const { feitas } = m;
    const pergunta = novaPergunta(p, m, turn);
    p.ir('alfandega', { turn, pergunta, feitas: [...feitas, pergunta], trocou: false, cheia: false, batidos: [], marcados: [], aberta: false, timer: null, ...extra });
  }
  function fechar(p, tipo, quem) {
    const m = p.partida;
    if (m.stage !== 'revelada') return;
    p.ir('parcial', { resultados: [...m.resultados, { tipo, quem }] });
    if (tipo === 'passou') p.som('passou', 60);
    else if (tipo === 'pego') p.som('flagra', [90, 40, 160], BATIDA);
    else p.som('errado', 60);
  }

  function valida(m) {
    const n = m.names.length;
    const total = Math.min(n, MAX_MALAS);
    const pessoa = (i) => natural(i) && i < n;
    const distintos = (v, ok) => Array.isArray(v) && v.every(ok) && new Set(v).size === v.length;
    const texto = (t) => typeof t === 'string' && t.trim() !== '';
    if (!ETAPAS.includes(m.stage) || !natural(m.turn) || m.turn >= total) return false;
    if (!distintos(m.equipe, pessoa) || m.equipe.length !== total) return false;
    if (!distintos(m.fichas, natural) || m.fichas.length !== total) return false;
    if (!Array.isArray(m.opcoes) || m.opcoes.length !== total || !m.opcoes.every((o) => distintos(o, texto) && o.length === 3)) return false;
    if (!Array.isArray(m.escolhas) || !m.escolhas.every((e) => natural(e) && e < 3)) return false;
    if (!distintos(m.feitas, texto) || !Array.isArray(m.resultados)) return false;
    if (![m.trocou, m.cheia, m.aberta].every((b) => typeof b === 'boolean')) return false;
    if (![undefined, null, 'preparo', 'mesa'].includes(m.voltaPara)) return false; // só existe depois de "Rever palavra"
    if (m.stage === 'mala') return m.escolhas.length === m.turn && !m.resultados.length;
    if (m.escolhas.length !== total || !texto(m.pergunta)) return false;
    const fiscal = (i) => pessoa(i) && i !== dono(m);
    if (!distintos(m.batidos, (k) => natural(k) && k < carimbos(m))) return false;
    if (!distintos(m.marcados, fiscal) || m.marcados.length > maxAcertos(m)) return false;
    if (m.resultados.length !== m.turn + (['parcial', 'resultado'].includes(m.stage) ? 1 : 0)) return false;
    if (m.stage === 'resultado' && m.turn !== total - 1) return false;
    return m.resultados.every((r, k) => r && TIPOS.includes(r.tipo)
      && distintos(r.quem, (i) => pessoa(i) && i !== m.equipe[k]) && (r.tipo === 'pego') === (r.quem.length > 0));
  }

  // ---------- telas ----------
  const tela = (p, nome, html) => p.tela(nome, html, { cor: PF.arteJogos.cor('contrabando') });
  const cena = () => `<div class="contrabando-cena" aria-hidden="true">${PF.arteJogos.cena('contrabando')}</div>`;
  const botao = (jogada, texto, cls = 'primario largo') => `<button type="button" class="botao ${cls}" data-jogada="${jogada}">${texto}</button>`;
  const botaoRever = (p) => botao('rever', `${p.ic('olho')}<span>Rever palavra</span>`, 'pequeno');
  const rodape = (html) => `<footer class="rodape">${html}</footer>`;
  const nomeVez = (p) => p.nome(dono(p.partida));
  const juntar = (nomes) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`);

  // O CSS do módulo não alcança a tela da tampa: aqui o estilo vai junto.
  const linhaOpcao = (p) => (w, k) => `<li style="display:flex;align-items:center;gap:12px;text-align:left">
    <b style="flex:none;display:grid;place-items:center;width:34px;height:34px;border:3px solid var(--tinta);border-radius:10px;background:var(--rosa);font:900 20px/1 var(--f-titulo);font-synthesis:none">${k + 1}</b>
    <span style="font:900 clamp(24px,8vw,32px)/1.1 var(--f-titulo);font-synthesis:none">${p.esc(w)}</span></li>`;

  // O título fica por cima da tampa. Com a classe das bolinhas de progresso, some enquanto ela está no alto.
  function esmaecerTitulo(p) {
    const t = p.$('.topo .titulo');
    if (t) t.classList.add('progresso');
  }

  const telas = {
    mala(p) {
      const m = p.partida;
      p.tampa({
        i: dono(m), rotulo: 'Passe o celular para', titulo: `Mala ${m.turn + 1} de ${m.equipe.length}`,
        botao: '1', jogada: 'escolher', faixa: PF.arteJogos.cena('contrabando'),
        html: () => `<p class="carta-rotulo">Qual vai na mala? Toque no número.</p><ul style="display:grid;gap:8px">${m.opcoes[m.turn].map(linhaOpcao(p)).join('')}</ul>`,
      });
      esmaecerTitulo(p);
      // A tampa só tem um botão, que o app liga depois da espiada. Os outros dois o acompanham.
      const um = p.$('.linha-espiar .primario');
      if (!um) return;
      um.parentNode.setAttribute('role', 'group');
      um.parentNode.setAttribute('aria-label', 'Escolha a palavra pelo número');
      const todos = [um, um.cloneNode(true), um.cloneNode(true)];
      todos.forEach((b, k) => {
        b.dataset.n = String(k);
        b.textContent = String(k + 1);
        b.setAttribute('aria-label', `Levar a palavra ${k + 1}`);
        if (k) todos[k - 1].after(b);
      });
      new MutationObserver(() => todos.forEach((b) => { b.disabled = um.disabled; })).observe(um, { attributes: true, attributeFilter: ['disabled'] });
    },
    // O celular muda de mão: a pergunta só aparece para quem vai responder.
    alfandega(p) {
      const m = p.partida;
      const letras = Math.max(...nomeVez(p).split(/[\s-]+/).map((w) => w.length));
      tela(p, 'alfandega', `${p.topo(`Alfândega ${m.turn + 1} de ${m.equipe.length}`)}
        <div class="conteudo centro">
          <p class="titulo">Passe o celular para</p>
          <div class="contrabando-passe-avatar">${p.art.avatar(dono(m))}</div>
          <p class="titulo enorme contrabando-passe" style="--contrabando-letras:${letras}">${p.esc(nomeVez(p))}</p>
        </div>${rodape(botao('souEu', 'Sou eu, ver a pergunta'))}`);
    },
    preparo(p) {
      const m = p.partida;
      tela(p, 'preparo', `${p.topo(`Sua vez, ${nomeVez(p)}!`)}
        <div class="conteudo centro">
          <div class="cartao contrabando-pergunta"><p>${p.esc(m.pergunta)}</p></div>
          <p class="apoio-forte">Leia a pergunta em voz alta. Depois, responda e encaixe a sua palavra.</p>
          ${p.relogio(PREPARO, { rotulo: 'Tempo de preparo' })}
          <div class="linha-botoes">${botaoRever(p)}${m.trocou ? '' : botao('trocar', 'Trocar pergunta', 'pequeno')}</div>
        </div>${rodape(botao('falar', 'Já posso falar'))}`);
      p.correr(() => p.ir('falando', { timer: null }));
    },
    rever(p) {
      const m = p.partida;
      p.tampa({
        i: dono(m), rotulo: 'Esta mala é de', titulo: 'Rever palavra', liberado: true,
        botao: 'Voltar', jogada: 'voltarPergunta', faixa: PF.arteJogos.cena('contrabando'),
        html: () => p.carta({ rotulo: 'Na sua mala', palavra: palavraDe(m, m.turn), apoio: 'Plural e diminutivo valem.' }),
      });
      esmaecerTitulo(p);
    },
    falando(p) {
      tela(p, 'falando', `${p.topo(`Fala, ${nomeVez(p)}!`)}
        <div class="conteudo centro contrabando-lado">
          ${p.relogio(FALA, { rotulo: 'Tempo para falar' })}
          <div class="cartao contrabando-pergunta menor"><p>${p.esc(p.partida.pergunta)}</p></div>
        </div>${rodape(botao('mesa', 'Já falei'))}`);
      p.correr(() => p.ir('mesa', { timer: null }));
    },
    mesa(p) {
      tela(p, 'mesa', `${p.topo('Vez dos fiscais')}
        <div class="conteudo centro">
          <div class="cartao contrabando-pergunta"><p>Façam uma pergunta qualquer para ${p.esc(nomeVez(p))}.</p></div>
          <p class="apoio-forte">Só uma! A resposta tem ${RESPOSTA} segundos.</p>
          ${botaoRever(p)}
          ${cena()}
        </div>${rodape(botao('responder', 'Começar a responder'))}`);
    },
    resposta(p) {
      tela(p, 'resposta', `${p.topo(`Responde, ${nomeVez(p)}!`)}
        <div class="conteudo centro contrabando-lado">
          ${p.relogio(RESPOSTA, { rotulo: 'Tempo para responder' })}
          <p class="apoio-forte">Fiscais, orelha em pé!</p>
        </div>${rodape(botao('fiscalizar', 'Já respondi'))}`);
      p.correr(() => p.ir('carimbos', { timer: null }));
    },
    carimbos(p) {
      const m = p.partida;
      const n = carimbos(m);
      const repete = n > m.names.length - 1;
      tela(p, 'carimbos', `${p.topo('Carimbem!')}
        <div class="conteudo centro contrabando-lado">
          ${p.relogio(FISCALIZA, { rotulo: 'Tempo para carimbar' })}
          <div class="contrabando-balcao">
            <div class="cartao contrabando-regra"><p><strong>Qual palavra estava na mala?</strong></p>
              <p>Palpitou? Toque em um carimbo.</p>
              <p>${repete ? 'Mala cheia: pode usar mais de um.' : 'Um carimbo por pessoa.'}</p></div>
            <div class="contrabando-carimbos" role="group" aria-label="${n} carimbos. Toque nos que já foram usados.">${Array.from({ length: n }, (_, k) => `
              <button type="button" data-jogada="bater" data-n="${k}" aria-pressed="${m.batidos.includes(k)}" aria-label="Carimbo ${k + 1} usado">${PF.arteJogos.peca('carimbo')}</button>`).join('')}</div>
            <button type="button" class="contrabando-cheia" data-jogada="cheia" aria-pressed="${m.cheia}">${m.cheia ? 'Mala cheia: +2 carimbos. Desfazer' : 'Despejou uma lista? <u>Mala cheia</u>'}</button>
          </div>
        </div>${rodape(botao('revelar', 'Abrir a mala'))}`);
      p.correr(() => p.toast('Acabou o tempo! Abram a mala.'));
    },
    revelada(p) {
      const m = p.partida;
      const calma = m.aberta || (g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches);
      tela(p, 'revelada', `${p.topo(`A mala de ${nomeVez(p)}`)}
        <div class="conteudo${calma ? '' : ' contrabando-abrindo'}">
          <div class="cartao contrabando-segredo">
            ${calma ? '' : '<p class="contrabando-suspense" aria-hidden="true">Abrindo a mala…</p>'}
            <div class="contrabando-palavra"><p>A palavra era</p><p class="palavra-revelada">${p.esc(palavraDe(m, m.turn))}</p></div>
          </div>
          <h3 class="subtitulo contrabando-depois" id="contrabando-quem">Quem acertou a palavra?</h3>
          <div class="candidatos contrabando-depois" role="group" aria-labelledby="contrabando-quem">${m.names.map((_, i) => (i === dono(m) ? '' : p.candidato('checkbox', 'fiscal', i))).join('')}</div>
        </div>
        <footer class="rodape com-borda contrabando-depois">${botao('marcar', '')}${botao('calou', 'Não falou a palavra', 'pequeno largo')}</footer>`);
      p.$$('input[name="fiscal"]').forEach((el) => { el.checked = m.marcados.includes(+el.value); });
      rotuloMarcar(p);
      if (calma) return;
      p.travar(900);
      const el = p.$('.contrabando-palavra');
      if (el) el.addEventListener('animationstart', () => p.som('revela', 20), { once: true });
    },
    parcial(p) {
      const m = p.partida;
      const { tipo, quem } = m.resultados[m.turn];
      const nome = p.esc(nomeVez(p));
      const total = pontos(m);
      const ordem = total.map((_, i) => i).sort((a, b) => total[b] - total[a] || a - b).slice(0, 5);
      const gira = (...frases) => p.variar(frases, m.fichas[0] + m.turn);
      const [titulo, frase] = tipo === 'passou' ? [gira('Passou!', 'Passou batido!', 'Mala liberada!', 'Ninguém viu nada!'), `${nome} ganha 2 pontos.`]
        : tipo === 'pego' ? [gira('Carimbado!', 'Flagrante!', 'Faro de fiscal!', 'A mala caiu!'), `${p.esc(juntar(quem.map((i) => p.nome(i))))}: ${quem.length > 1 ? '1 ponto para cada.' : '1 ponto.'}`]
          : [gira('Ficou na mala!', 'Cadê a palavra?', 'Nada na mala!', 'Travou na alfândega!'), `${nome} não falou a palavra. Ninguém pontua.`];
      const seguinte = m.turn + 1 < m.equipe.length ? `Próxima mala: ${p.esc(p.nome(m.equipe[m.turn + 1]))}` : 'Ver o resultado';
      tela(p, 'parcial', `${p.topo(titulo)}
        <div class="conteudo centro contrabando-lado">
          <div class="contrabando-impacto contrabando-${tipo}" aria-hidden="true">${tipo === 'calou' ? p.art.mascote('suspeito') : PF.arteJogos.peca(tipo === 'passou' ? 'passou' : 'carimbo')}</div>
          <div class="contrabando-balcao">
            <p class="apoio-forte">${frase}</p>
            <div class="cartao"><ol class="placar">${ordem.map((i) => `<li>${p.art.avatar(i)}<span class="nome">${p.esc(p.nome(i))}</span><span class="pontos${total[i] && total[i] === total[ordem[0]] ? ' lider' : ''}">${total[i]}</span></li>`).join('')}</ol></div>
          </div>
        </div>${rodape(botao('proxima', `<span>${seguinte}</span>`) + botao('corrigir', 'Corrigir marcação', 'pequeno largo'))}`);
    },
    resultado(p) {
      const m = p.partida;
      const melhor = Math.max(...m.gains);
      const reis = m.gains.map((_, i) => i).filter((i) => melhor > 0 && m.gains[i] === melhor);
      const selo = { passou: ['escapou', 'Passou'], pego: ['flagra', 'Carimbado'], calou: ['injustica', 'Não falou'] };
      p.resultado({
        titulo: reis.length ? p.variar(['Coroa da muamba', 'Realeza da muamba', ...(reis.length === 1 ? ['Lenda da muamba'] : [])], m.fichas[0]) : 'Ninguém pontuou!',
        frase: !reis.length ? p.variar(['Nenhuma palavra saiu da mala.', 'Viagem à toa: ninguém falou a sua.', 'O cão fiscal até cochilou.'], m.fichas[0]) : reis.length === 1 ? `A coroa vai para ${p.nome(reis[0])}!` : `Empate! A coroa é de ${reis.length} pessoas.`,
        mascote: reis.length ? 'vitoria' : 'suspeito',
        cls: 'venceu-impostor',
        html: `${reis.length ? `<div class="cartao revelada"><h3 class="subtitulo">${reis.length > 1 ? 'Coroa dividida' : 'Com a coroa'}</h3><ul class="fila-avatares">${reis.map((i) => p.pessoa(i, `<span class="selo injustica">${p.plural(melhor, 'ponto', 'pontos')}</span>`)).join('')}</ul></div>` : ''}
          <div class="cartao"><h3 class="subtitulo">O que ia nas malas</h3><ul class="placar">${m.equipe.map((i, k) => `<li>${p.art.avatar(i)}<span class="nome">${p.esc(p.nome(i))}<br>${p.esc(palavraDe(m, k))}</span><span class="selo ${selo[m.resultados[k].tipo][0]}">${selo[m.resultados[k].tipo][1]}</span></li>`).join('')}</ul></div>`,
      });
    },
  };
  function rotuloMarcar(p) {
    const b = p.$('[data-jogada="marcar"]');
    const n = p.partida.marcados.length;
    if (b) b.textContent = n ? `Carimbado! ${p.plural(n, 'acerto', 'acertos')}` : 'Passou! Ninguém acertou';
  }

  // Cada ação confere a etapa: toque atrasado não pula nada.
  const na = (etapa, faz) => (p, el) => { if (p.partida && p.partida.stage === etapa) faz(p, el, p.partida); };
  const acoes = {
    escolher: na('mala', (p, el, m) => {
      const n = Number(el.dataset.n);
      if (![0, 1, 2].includes(n)) return;
      const escolhas = [...m.escolhas, n];
      if (escolhas.length < m.equipe.length) p.ir('mala', { escolhas, turn: m.turn + 1 });
      else abrirVez(p, 0, { escolhas });
    }),
    souEu: na('alfandega', (p) => p.ir('preparo', { timer: null })),
    trocar: na('preparo', (p, el, m) => {
      if (m.trocou) return;
      const pergunta = novaPergunta(p, m, m.turn);
      p.ir('preparo', { pergunta, feitas: [...m.feitas, pergunta], trocou: true, timer: null }); // pergunta nova, preparo novo
    }),
    // Rever para o relógio do preparo; voltar segue de onde ele estava, na mesma etapa.
    rever(p) {
      const { stage, timer } = p.partida;
      if (stage !== 'preparo' && stage !== 'mesa') return;
      p.ir('rever', { voltaPara: stage, timer: stage === 'preparo' && timer ? { ...timer, left: p.resta(), endAt: null } : null });
    },
    voltarPergunta: na('rever', (p, el, { voltaPara, timer }) => p.ir(voltaPara || 'preparo', {
      voltaPara: null, timer: timer ? { ...timer, endAt: Date.now() + timer.left } : null,
    })),
    falar: na('preparo', (p) => p.ir('falando', { timer: null })),
    mesa: na('falando', (p) => p.ir('mesa', { timer: null })),
    responder: na('mesa', (p) => p.ir('resposta', { timer: null })),
    fiscalizar: na('resposta', (p) => p.ir('carimbos', { timer: null })),
    bater: na('carimbos', (p, el, m) => {
      const k = Number(el.dataset.n);
      if (!natural(k) || k >= carimbos(m)) return;
      m.batidos = m.batidos.includes(k) ? m.batidos.filter((x) => x !== k) : [...m.batidos, k];
      p.salvar();
      const bateu = m.batidos.includes(k);
      if (el.setAttribute) el.setAttribute('aria-pressed', String(bateu));
      if (el.classList) el.classList.toggle('contrabando-bateu', bateu);
      if (bateu) p.som('carimbo', 30); // não diz se o palpite está certo
    }),
    cheia: na('carimbos', (p, el, m) => {
      const cheia = !m.cheia;
      p.ir('carimbos', { cheia, batidos: m.batidos.filter((k) => k < carimbos({ ...m, cheia })) });
    }),
    revelar: na('carimbos', (p) => {
      p.ir('revelada', { timer: null, marcados: [], aberta: false });
      p.som('mala', 40);
    }),
    marcar: na('revelada', (p, el, m) => fechar(p, m.marcados.length ? 'pego' : 'passou', m.marcados.slice())),
    calou: na('revelada', (p) => fechar(p, 'calou', [])),
    corrigir: na('parcial', (p, el, m) => p.ir('revelada', { resultados: m.resultados.slice(0, -1), aberta: true })),
    proxima: na('parcial', (p, el, m) => {
      anotarIda(p);
      if (m.turn + 1 < m.equipe.length) abrirVez(p, m.turn + 1);
      else {
        const total = pontos(m);
        p.pontuar(total, Math.max(...total) ? 'podio' : 'errado', [60, 40, 160]);
      }
    }),
  };

  (PF.jogos = PF.jogos || {}).contrabando = {
    id: 'contrabando',
    nome: 'Contrabando',
    frase: 'Esconda a palavra.',
    regras: [
      'Passe o celular. Cada pessoa espia 3 palavras e toca no número da que vai levar na mala.',
      'Na sua vez, leia a pergunta em voz alta. Você tem 10 segundos para se preparar e 25 para responder e encaixar a palavra sem dar bandeira.',
      'O resto da turma é fiscal e faz mais uma pergunta. Você tem 10 segundos. A palavra vale em qualquer das duas respostas, até no plural ou no diminutivo.',
      'Os fiscais têm 20 segundos e 3 carimbos (2 com 3 jogadores), um por pessoa. Cada carimbo vale um palpite sobre a palavra.',
      'Despejou uma lista de coisas para disfarçar? Mala cheia: os fiscais ganham 2 carimbos a mais.',
      'Ninguém acertou? 2 pontos para quem levou a mala. Acertaram? 1 ponto para cada fiscal que acertou. Não falou a palavra? Ninguém pontua.',
      'Com 6 ou mais pessoas, 5 levam mala em cada partida, em rodízio. As outras só fiscalizam.',
    ],
    arte: () => PF.arteJogos.cartaz('contrabando'),
    nova(p) {
      const { equipe, fichas } = sortearEquipe(p, historico(p));
      return {
        stage: 'mala', turn: 0, equipe, fichas,
        opcoes: sortearOpcoes(p, equipe.length), escolhas: [], resultados: [],
        pergunta: '', feitas: [], trocou: false, cheia: false, batidos: [], marcados: [], aberta: false,
      };
    },
    valida,
    telas,
    acoes,
    mudou(p, campo) {
      const m = p.partida;
      if (!m || m.stage !== 'revelada' || campo.name !== 'fiscal') return;
      const i = Number(campo.value);
      const outros = m.marcados.filter((x) => x !== i);
      if (campo.checked && outros.length >= maxAcertos(m)) {
        campo.checked = false;
        p.som('erro', 30);
        return p.toast(`Eram só ${carimbos(m)} carimbos.`);
      }
      m.marcados = campo.checked ? [...outros, i] : outros;
      p.salvar();
      rotuloMarcar(p);
    },
    aoRetomar(m) {
      m.aberta = m.stage === 'revelada'; // reabriu o app: sem repetir o suspense
      // O preparo venceu com o app fechado: volta a chamar a pessoa, em vez de gastar a fala dela.
      if (m.stage === 'preparo' && m.timer && m.timer.endAt && m.timer.endAt <= Date.now()) Object.assign(m, { stage: 'alfandega', timer: null });
    },
  };
})(globalThis);
