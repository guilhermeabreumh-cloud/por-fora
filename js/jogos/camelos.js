// Camelôs: dois vendem produtos quase iguais e a mesa grita o nome do que está comprando.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});
  const TEMPO = 40; // segundos de cada pregão
  const VEZ = 4000; // milissegundos de cada vez
  const TRAVA = 1200; // quem bate várias vezes em VENDIDO! não acerta os botões da tela seguinte
  const BATIDA = 130; // a palavra VENDIDO! bate no alto da tela: animação camelos-bate, no CSS
  const RODA = 8; // até aqui, a roda é em círculo e cada um vende em dois duelos

  // ---------- regras ----------
  // Duplas da partida e, com 9 ou mais em número ímpar, quem repete (sem pontuar) no último duelo.
  function montar(p, n) {
    if (n <= RODA) {
      // i e i+1, de dois em dois: a mesma pessoa só emenda dois duelos se não houver outro jeito.
      const saidas = Array.from({ length: n }, (_, k) => (n % 2 ? (2 * k) % n : k < n / 2 ? 2 * k : 2 * k - n + 1));
      return { duplas: saidas.map((i) => [i, (i + 1) % n]), repete: null };
    }
    const fila = p.embaralhar(Array.from({ length: n }, (_, i) => i));
    const repete = n % 2 ? fila[0] : null;
    if (repete !== null) fila.push(repete);
    return { duplas: Array.from({ length: fila.length / 2 }, (_, k) => [fila[2 * k], fila[2 * k + 1]]), repete };
  }
  const quantosDuelos = (n) => (n <= RODA ? n : Math.ceil(n / 2));

  // 18+: a chave geral mora no app; este jogo só usa o pacote se a turma ligar também aqui.
  const tem18 = (p) => p.temas().some((t) => t.id === 'festa18');
  const usa18 = (p) => tem18(p) && p.ajustes().adulto === true;

  // As duas palavras do par, já na ordem da dupla.
  function produtos(p) {
    const { pares } = PF.conteudo.camelos;
    const livres = new Set(p.temas().map((t) => t.id));
    if (!usa18(p)) livres.delete('festa18');
    let lista = pares.filter((x) => livres.has(x.tema));
    if (!lista.length) lista = pares.filter((x) => x.tema !== 'festa18');
    const par = p.sortear('camelos', lista.map((x) => ({ a: x.a, b: x.b, w: `${x.a} × ${x.b}` })));
    return p.embaralhar([par.a, par.b]);
  }

  const freguesia = (m) => m.names.map((_, i) => i).filter((i) => !m.duplas[m.turn].includes(i));
  // Com três pessoas só existe uma para gritar: já vem marcada.
  const vendaNova = (m) => ({ lado: null, quem: m.names.length === 3 ? freguesia(m) : [], timer: null });

  // O relógio parado durante a venda: dá para voltar ao pregão de onde ele estava.
  const parado = (p) => {
    const t = p.partida.timer;
    const left = p.resta();
    return t && left > 0 ? { ...t, left, endAt: null } : null;
  };
  const podeVoltar = (m) => !m.esgotou && Boolean(m.timer) && m.timer.left > 0;

  // Soma 1 para cada pessoa e segue: segundo produto, placar parcial ou fim.
  // m.volta guarda a venda como estava antes de fechar: corrigir é voltar a ela.
  function fechar(p, ganham) {
    const m = p.partida;
    const semPonto = m.turn === m.duplas.length - 1 ? m.repete : null;
    const ganhos = m.ganhos.map((v, i) => v + (ganham.includes(i) && i !== semPonto ? 1 : 0));
    const volta = { par: m.par, palavras: m.palavras, ganhos: m.ganhos, lado: m.lado, quem: m.quem, esgotou: m.esgotou, timer: m.timer };
    if (m.par + 1 === m.porDuelo && m.turn + 1 === m.duplas.length) return encerrar(p, ganhos);
    if (m.par + 1 < m.porDuelo) p.ir('espiar', { ganhos, volta, par: m.par + 1, palavras: produtos(p), timer: null });
    else p.ir('placar', { ganhos, volta, timer: null });
    if (ganham.length) p.som('caixa', 20);
    return undefined;
  }
  // Depois de pontuar não há volta: a última venda pede um sim.
  async function encerrar(p, ganhos) {
    const { stage, ganhos: antes } = p.partida;
    const quem = ganhos.map((v, i) => (v > antes[i] ? p.nome(i) : '')).filter(Boolean);
    const frase = !quem.length ? 'Nesta venda, ninguém ganha ponto.' : `${juntar(quem)} ${quem.length > 1 ? 'ganham 1 ponto cada' : 'ganha 1 ponto'}.`;
    const sim = await p.dialog({
      title: 'Valeu a última venda?', body: `<p>${p.esc(frase)}</p>`,
      buttons: [{ text: 'Corrigir', value: 'nao' }, { text: 'Ver o resultado', value: 'sim', cls: 'primario' }],
    });
    if (sim === 'sim' && p.partida && p.partida.stage === stage) p.pontuar(ganhos, Math.max(...ganhos) ? 'podio' : 'errado', [60, 40, 160]);
  }

  function valida(m) {
    const n = m.names.length;
    const pessoa = (i) => Number.isInteger(i) && i >= 0 && i < n;
    const pontos = (v) => Array.isArray(v) && v.length === n && v.every((x) => Number.isInteger(x) && x >= 0);
    if (!Array.isArray(m.duplas) || m.duplas.length !== quantosDuelos(n)) return false;
    if (!m.duplas.every((d) => Array.isArray(d) && d.length === 2 && d.every(pessoa) && d[0] !== d[1])) return false;
    if (!Number.isInteger(m.turn) || m.turn < 0 || m.turn >= m.duplas.length) return false;
    if (![1, 2].includes(m.porDuelo) || !Number.isInteger(m.par) || m.par < 0 || m.par >= m.porDuelo) return false;
    if (n > RODA && n % 2 ? !m.duplas[m.duplas.length - 1].includes(m.repete) : m.repete !== null) return false;
    const duasPalavras = (l) => Array.isArray(l) && l.length === 2 && l[0] !== l[1] && l.every((w) => typeof w === 'string' && w.trim());
    if (!duasPalavras(m.palavras)) return false;
    if (!pontos(m.ganhos) || !pontos(m.antes) || typeof m.esgotou !== 'boolean') return false;
    if (![null, 0, 1].includes(m.lado) || !Array.isArray(m.quem) || new Set(m.quem).size !== m.quem.length) return false;
    if (!m.quem.every((i) => pessoa(i) && (m.stage !== 'venda' || !m.duplas[m.turn].includes(i)))) return false;
    const relogio = (t) => !t || (PF.engine.isValidTimer(t) && t.limit === TEMPO);
    if (['pregao', 'venda', 'falou'].includes(m.stage) && !relogio(m.timer)) return false;
    const v = m.volta; // só existe logo depois de uma venda; partidas antigas não têm
    return !v || (Number.isInteger(v.par) && v.par >= 0 && v.par < m.porDuelo && duasPalavras(v.palavras) && pontos(v.ganhos)
      && typeof v.esgotou === 'boolean' && relogio(v.timer) && [null, 0, 1].includes(v.lado)
      && Array.isArray(v.quem) && new Set(v.quem).size === v.quem.length && v.quem.every((i) => pessoa(i) && !m.duplas[m.turn].includes(i)));
  }

  // ---------- textos e peças ----------
  const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
  const gritos = (n) => (n <= 4 ? 'Dois gritos por pessoa' : 'Um grito por pessoa');
  const selo18 = (ligado) => `<p class="selo camelos-selo18" ${ligado ? '' : 'hidden'}>Pacote 18+ ligado</p>`;
  // Largura da maior palavra, em letras médias: o CSS diminui a letra para ela caber inteira na linha.
  const largura = (texto) => Math.max(1, ...texto.trim().split(/[\s-]+/).map((w) => Array.from(w)
    .reduce((s, c) => s + (/[mw@]/i.test(c) ? 1.75 : /[iljtfr.']/.test(c) ? 0.7 : /[A-ZÀ-Þ]/.test(c) ? 1.2 : 1), 0)));
  const caber = (p) => p.$$('.camelos-nome, .camelos-palavra, .camelos-dono .nome, .camelos-compradores .nome').forEach((el) => {
    const n = largura(el.textContent);
    el.style.setProperty('--camelos-letras', n.toFixed(2));
    el.parentNode.classList.toggle('camelos-longo', n >= 11);
  });
  const dupla = (m) => m.duplas[m.turn];
  const duelo = (m) => `Duelo ${m.turn + 1} de ${m.duplas.length}`;
  const vendedor = (p, i, extra = '') => `<div class="camelos-vendedor" style="--camelos-cor:${p.art.cor(i)}">
    <div class="camelos-avatar">${p.art.avatar(i)}</div><p class="camelos-nome">${p.esc(p.nome(i))}</p>${extra}</div>`;

  function resumo(p, porDuelo) {
    const n = p.nomes().length;
    const duelos = quantosDuelos(n);
    return `${p.plural(duelos, 'duelo', 'duelos')} com ${p.plural(porDuelo, 'par', 'pares')} de produtos cada. Uns ${Math.ceil(duelos * porDuelo * 1.1)} minutos.`;
  }
  const paresPorDuelo = (p) => (p.ajustes().duracao === 'rapido' ? 1 : 2);

  // ---------- a vez no pregão ----------
  // Um setTimeout por troca, marcado pelo que resta no relógio. Morre se a tela sai ou se o relógio para.
  let proxima = 0;
  function trocarVez(p, palco) {
    clearTimeout(proxima);
    const m = p.partida;
    if (!m || m.stage !== 'pregao' || !palco || !palco.isConnected) return;
    const passou = Math.min(TEMPO * 1000 - 1, Math.max(0, TEMPO * 1000 - p.resta()));
    const troca = Math.floor(passou / VEZ);
    const naVez = (m.par + troca) % 2;
    const andando = Boolean(m.timer && m.timer.endAt) && p.resta() > 0;
    palco.classList.toggle('camelos-parado', !andando);
    const anterior = palco.dataset.troca;
    if (String(troca) !== anterior) {
      palco.dataset.troca = troca;
      Array.from(palco.querySelectorAll('.camelos-vendedor')).forEach((el, k) => {
        el.classList.toggle('camelos-vez', k === naVez);
        el.querySelector('.camelos-fala').textContent = k === naVez ? 'Vende aí!' : 'Espera…';
        el.querySelector('.camelos-fita').style.animationDelay = `-${passou % VEZ}ms`;
      });
      palco.querySelector('.camelos-leitor').textContent = `Vez de ${p.nome(dupla(m)[naVez])}`;
      if (anterior !== undefined) { palco.classList.add('camelos-trocou'); p.som('troca', 30); }
    }
    if (andando) proxima = setTimeout(() => trocarVez(p, palco), VEZ - (passou % VEZ) + 15);
  }

  function marcas(p) { // o botão de fechar a venda só liga com produto e comprador
    const m = p.partida;
    const btn = p.$('[data-jogada="fechar"]');
    if (btn) btn.disabled = m.lado === null || !m.quem.length;
  }

  // ---------- módulo ----------
  (PF.jogos = PF.jogos || {}).camelos = {
    id: 'camelos',
    nome: 'Camelôs',
    frase: 'Grite o que comprou!',
    regras: [
      'Duas pessoas por vez viram camelôs, com produtos quase iguais. Só a dupla espia as palavras.',
      'O pregão dura 40 segundos e a vez troca a cada 4. Descreva o seu produto em até 3 palavras, sem falar o nome dele nem um pedaço.',
      'O resto é freguesia e grita o nome do produto. Em cada pregão, um grito por pessoa, ou dois com 3 ou 4 jogadores. Errou, calou!',
      'Acertaram? Toque em VENDIDO! Quem vendeu ganha 1 ponto e quem gritou também.',
      'Falou a própria palavra? O ponto vai para a outra pessoa da dupla.',
    ],
    arte: () => PF.arteJogos.cartaz('camelos'),

    nova(p) {
      const n = p.nomes().length;
      const zeros = () => Array(n).fill(0);
      return {
        stage: 'dupla', turn: 0, par: 0, porDuelo: paresPorDuelo(p), ...montar(p, n), palavras: produtos(p),
        ganhos: zeros(), antes: zeros(), lado: null, quem: [], esgotou: false,
      };
    },
    valida,

    ajustes(p) {
      const porDuelo = paresPorDuelo(p);
      p.tela('ajustes', `${p.topo('Camelôs')}
        <div class="conteudo centro">
          <div class="camelos-cena">${PF.arteJogos.cena('camelos')}</div>
          <div class="cartao">
            <h3 class="subtitulo" id="camelos-duracao">Duração da feira</h3>
            ${p.segmentos('duracao', [['rapido', 'Rápida'], ['completo', 'Completa']], porDuelo === 1 ? 'rapido' : 'completo', 'camelos-duracao')}
            <p class="apoio camelos-resumo" role="status">${resumo(p, porDuelo)}</p>
          </div>
          ${tem18(p) ? `<div class="cartao">${p.interruptor('adulto', 'Usar o pacote 18+', 'Mistura pares de balada e ressaca. Só vale neste jogo.', usa18(p))}</div>${selo18(usa18(p))}` : ''}
        </div>
        <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="comecar">Abrir a feira</button></footer>`,
      { cor: PF.arteJogos.cor('camelos') });
    },
    mudou(p, campo) {
      if (campo.name === 'duracao') {
        p.guardar({ duracao: campo.value });
        p.$('.camelos-resumo').textContent = resumo(p, paresPorDuelo(p));
        return;
      }
      if (campo.name === 'adulto') {
        p.guardar({ adulto: campo.checked });
        const selo = p.$('.camelos-selo18');
        if (selo) selo.hidden = !campo.checked;
        return;
      }
      const m = p.partida;
      if (!m || m.stage !== 'venda') return;
      if (campo.name === 'produto') m.lado = Number(campo.value);
      if (campo.name === 'quem') m.quem = p.$$('input[name="quem"]:checked').map((el) => Number(el.value));
      p.salvar();
      marcas(p);
    },

    telas: {
      dupla(p) {
        const m = p.partida;
        const [a, b] = dupla(m);
        const repete = m.repete !== null && m.turn === m.duplas.length - 1;
        p.tela('dupla', `${p.topo(duelo(m))}
          <div class="conteudo centro">
            <div class="camelos-duelo">${vendedor(p, a)}<div class="camelos-contra" aria-hidden="true"><span>×</span></div><span class="so-leitor">contra</span>${vendedor(p, b)}</div>
            <p class="titulo camelos-chamada">Fiquem lado a lado. O resto é freguesia!</p>
            ${repete ? `<p class="cartao camelos-aviso">${p.esc(p.nome(m.repete))} volta para completar a dupla e desta vez não ganha ponto.</p>` : ''}
            <div class="camelos-cena">${PF.arteJogos.cena('camelos')}</div>
          </div>
          <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="espiar">Ver os produtos</button></footer>`);
        caber(p);
      },

      espiar(p) {
        const m = p.partida;
        const d = dupla(m);
        const par = `${p.nome(d[0])} e ${p.nome(d[1])}`;
        const comeca = p.nome(d[m.par % 2]);
        p.tampa({
          i: d[m.par % 2],
          titulo: m.porDuelo > 1 ? `Par ${m.par + 1} de 2` : duelo(m),
          rotulo: `Só ${par} olham`,
          aviso: 'Freguesia, olhe para lá!',
          botao: 'Começar o pregão', jogada: 'gritar',
          faixa: PF.arteJogos.cena('camelos'),
          // deitado, o título do topo fica por cima da carta: desce as palavras
          html: () => `<div class="par-palavras" style="width:100%${g.innerHeight < 480 ? ';margin-top:42px' : ''}">${d.map((i, k) => `<div>
              <p class="carta-rotulo">${p.esc(p.nome(i))} vende</p><p class="palavra-revelada">${p.esc(m.palavras[k])}</p></div>`).join('')}</div>
            <p class="carta-dica">${p.esc(comeca)} começa</p>`,
        });
        // Deitado, o rótulo encosta no título e o aviso some: o CSS do módulo troca um pelo outro.
        const aviso = p.$('.tampa-aviso');
        const rotulo = p.$('.tampa > .apoio-forte');
        if (aviso && rotulo && aviso !== rotulo) { rotulo.classList.add('camelos-rotulo'); aviso.classList.add('camelos-freguesia'); }
        // A tampa só tem o botão de seguir: corrigir a venda anterior vai no canto do topo.
        const topo = p.$('.topo');
        if (m.volta && topo && topo.lastElementChild) {
          topo.classList.add('camelos-topo');
          topo.lastElementChild.outerHTML = '<button type="button" class="botao pequeno camelos-corrigir" data-jogada="corrigir" aria-label="Corrigir a venda anterior">Corrigir</button>';
        }
        // A tampa da base mostra uma pessoa só; aqui são duas. Sem essas peças, o rótulo já basta.
        const nome = p.$('.passar-nome');
        const rosto = p.$('.passar-avatar');
        if (!nome || !rosto) return;
        nome.textContent = par;
        nome.style.fontSize = 'clamp(22px, 7.5vw, 32px)';
        rosto.style.aspectRatio = '2 / 1';
        rosto.style.display = 'flex';
        rosto.innerHTML = d.map((i) => `<div style="flex:1 1 0;min-width:0;height:100%">${p.art.avatar(i)}</div>`).join('');
      },

      pregao(p) {
        const m = p.partida;
        const fala = '<p class="camelos-fala"></p><i class="camelos-fita" aria-hidden="true"></i>';
        p.tela('pregao', `${p.topo('Olha o pregão!')}
          <div class="camelos-palco">
            <div class="camelos-metades">${dupla(m).map((i) => vendedor(p, i, fala)).join('')}</div>
            <p class="so-leitor camelos-leitor" aria-live="polite"></p>
            <div class="camelos-tempo">${p.relogio(TEMPO, { rotulo: 'Tempo do pregão', botoes: true })}</div>
            <p class="apoio-forte camelos-lembrete">${gritos(m.names.length)}. Acertaram? A dupla toca em VENDIDO!</p>
          </div>
          <footer class="rodape"><button type="button" class="botao primario largo gigante" data-jogada="vendido">VENDIDO!</button></footer>`);
        p.correr(() => {
          const agora = p.partida;
          if (agora && agora.stage === 'pregao') p.ir('venda', { ...vendaNova(agora), esgotou: true });
        });
        const palco = p.$('.camelos-palco');
        if (!palco) return;
        caber(p);
        trocarVez(p, palco);
        // O app cuida de pausar e seguir; logo depois do toque dele, a troca para ou volta a andar.
        const pausa = p.$('[data-acao="pausar"]');
        if (pausa) pausa.addEventListener('click', () => setTimeout(() => trocarVez(p, palco)));
      },

      venda(p) {
        const m = p.partida;
        const d = dupla(m);
        p.tela('venda', `${p.topo(m.esgotou ? 'Acabou o tempo!' : 'Vendido!')}
          <div class="conteudo">
            <h3 class="subtitulo" id="camelos-qual">O que gritaram?</h3>
            <div class="candidatos camelos-produtos" role="radiogroup" aria-labelledby="camelos-qual">${d.map((i, k) => `<label class="candidato">
              <input type="radio" name="produto" value="${k}"><span class="candidato-corpo"><span class="camelos-palavra">${p.esc(m.palavras[k])}</span>
              <span class="camelos-dono">${p.art.avatar(i)}<span class="nome">${p.esc(p.nome(i))}</span></span></span></label>`).join('')}</div>
            <h3 class="subtitulo" id="camelos-quem">Quem gritou?</h3>
            <div class="candidatos camelos-compradores" role="group" aria-labelledby="camelos-quem">${freguesia(m).map((i) => p.candidato('checkbox', 'quem', i)).join('')}</div>
          </div>
          <footer class="rodape com-borda">
            <button type="button" class="botao primario largo" data-jogada="fechar" disabled>Fechar a venda</button>
            <div class="linha-botoes">
              <button type="button" class="botao pequeno" data-jogada="ninguem">Ninguém acertou</button>
              <button type="button" class="botao pequeno" data-jogada="falou">Falou a própria palavra</button>
              ${podeVoltar(m) ? '<button type="button" class="botao pequeno camelos-volta" data-jogada="pregao" data-volta>Voltar ao pregão</button>' : ''}
            </div>
          </footer>`, { cls: m.esgotou ? '' : 'camelos-vendido' });
        p.$$('input').forEach((el) => {
          el.checked = el.name === 'produto' ? Number(el.value) === m.lado : m.quem.includes(Number(el.value));
        });
        marcas(p);
        caber(p);
      },

      falou(p) {
        const m = p.partida;
        p.tela('falou', `${p.topo('Escapou a palavra!')}
          <div class="conteudo centro">
            <div class="camelos-peca">${PF.arteJogos.peca('megafone')}</div>
            <p class="titulo">Quem falou a própria palavra?</p>
            <p class="apoio-forte">O ponto vai para a outra pessoa.</p>
            <div class="camelos-culpa">${dupla(m).map((i, k) => `<button type="button" class="botao" data-jogada="culpa" data-lado="${k}">
              <span class="camelos-avatar">${p.art.avatar(i)}</span><span class="camelos-nome">${p.esc(p.nome(i))}</span></button>`).join('')}</div>
          </div>
          <footer class="rodape"><button type="button" class="botao pequeno largo" data-jogada="voltar">Voltar para a venda</button></footer>`);
        caber(p);
      },

      placar(p) {
        const m = p.partida;
        const ordem = m.names.map((_, i) => i).sort((a, b) => m.ganhos[b] - m.ganhos[a] || a - b);
        const cabem = ordem.length <= 6 ? 6 : 5; // até 6 pessoas, todo mundo aparece
        const resto = ordem.length - cabem;
        const vem = m.duplas[m.turn + 1];
        p.tela('placar', `${p.topo('Parcial da feira')}
          <div class="conteudo centro">
            <p class="selo">${duelo(m)} encerrado</p>
            <div class="cartao"><ol class="placar">${ordem.slice(0, cabem).map((i) => {
              const veio = m.ganhos[i] - m.antes[i];
              return `<li>${p.art.avatar(i)}<span class="nome">${p.esc(p.nome(i))}</span>${veio ? `<span class="ganho">+${veio}</span>` : ''}<span class="pontos${m.ganhos[i] && m.ganhos[i] === m.ganhos[ordem[0]] ? ' lider' : ''}">${m.ganhos[i]}</span></li>`;
            }).join('')}</ol>${resto > 0 ? `<p class="apoio">E mais ${p.plural(resto, 'pessoa', 'pessoas')} na disputa.</p>` : ''}</div>
            ${vem ? `<p class="apoio-forte">Agora: ${p.esc(p.nome(vem[0]))} contra ${p.esc(p.nome(vem[1]))}</p>` : ''}
          </div>
          <footer class="rodape"><button type="button" class="botao primario largo" data-jogada="proximo">Próximo duelo</button>
            ${m.volta ? '<button type="button" class="botao pequeno largo" data-jogada="corrigir">Corrigir a venda</button>' : ''}</footer>`);
      },

      resultado(p) {
        const { gains, palavras } = p.partida;
        const maior = Math.max(...gains);
        const n = palavras.join('').length + maior; // dado salvo: a frase não muda ao recarregar
        if (!maior) return p.resultado({ titulo: 'Ninguém vendeu nada!', frase: p.variar(['A feira fechou e a coroa encalhou.', 'Choveu na feira e ninguém comprou.', 'Liquidação total, e nada!'], n), mascote: 'normal' });
        const topo = gains.map((_, i) => i).filter((i) => gains[i] === maior);
        const pts = p.plural(maior, 'ponto', 'pontos');
        p.resultado({
          titulo: p.variar(['Coroa do camelódromo', ...(topo.length === 1 ? ['Vendeu até a barraca!'] : []), 'Banca campeã da feira'], n),
          frase: topo.length === 1 ? `${p.nome(topo[0])}, com ${pts}!`
            : topo.length <= 3 ? `${juntar(topo.map((i) => p.nome(i)))} dividem o título, com ${pts} cada!`
              : `${topo.length} pessoas dividem o título, com ${pts} cada!`,
          html: `<ul class="fila-avatares">${topo.map((i) => p.pessoa(i)).join('')}</ul>`,
        });
      },
    },

    acoes: {
      comecar: (p) => p.comecar(),
      espiar: (p) => p.ir('espiar'),
      gritar(p) {
        p.ir('pregao', { timer: null, volta: null });
        p.som('pregao', 40);
      },
      vendido(p) {
        p.ir('venda', { ...vendaNova(p.partida), esgotou: false, timer: parado(p) });
        p.travar(TRAVA);
        p.som('vendido', [60, 40, 120], BATIDA);
      },
      pregao(p) {
        const m = p.partida;
        if (m.stage === 'venda' && podeVoltar(m)) p.ir('pregao', { timer: { ...m.timer, endAt: Date.now() + m.timer.left } });
      },
      corrigir(p) {
        const m = p.partida;
        if (m.volta && ['espiar', 'placar'].includes(m.stage)) p.ir('venda', { ...m.volta, volta: null });
      },
      fechar(p) {
        const m = p.partida;
        if (m.lado === null || !m.quem.length) return undefined;
        return fechar(p, [dupla(m)[m.lado], ...m.quem]);
      },
      ninguem: (p) => fechar(p, []),
      falou(p) {
        p.ir('falou');
        p.som('errado', 60);
      },
      voltar: (p) => p.ir('venda'),
      culpa(p, el) { return fechar(p, [dupla(p.partida)[1 - Number(el.dataset.lado)]]); },
      proximo(p) {
        const m = p.partida;
        p.ir('dupla', { turn: m.turn + 1, par: 0, palavras: produtos(p), antes: m.ganhos.slice(), volta: null, lado: null, quem: [], timer: null });
      },
    },
  };
})(globalThis);
