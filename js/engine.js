// Motor do Por Fora: regras puras, sem DOM e sem estado. Tudo que sai daqui é JSON puro.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});

  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 20;
  const MAX_NAME = 14;
  const MAX_IMPOSTORS = 6;
  const MODES = ['classico', 'sosia', 'caos', 'livre'];
  const TIMES = [0, 60, 120, 180, 300, 480];
  const VOTINGS = ['apontar', 'secreta'];
  // Nível da dica do impostor -> campo da palavra. Fácil é fácil para o impostor.
  const HINT_FIELDS = { facil: 'f', medio: 'h', dificil: 'd' };
  const ROUNDS = [3, 5, 8, 0]; // rodadas de uma partida; 0 é sem fim
  const SURPRISE_EVERY = 3;
  const SURPRISES = [
    'Dica só com gesto', 'Dica cantada', 'Dica com voz de locutor', 'Dica cochichada',
    'Dica de olhos fechados', 'Dica como se fosse fofoca', 'Dica em forma de pergunta',
    'Dica com uma palavra só', 'Dica em câmera lenta', 'Dica com voz de robô',
    'Dica como se fosse propaganda', 'Dica como se fosse previsão do tempo',
  ];
  const SESSION_IDLE = 6 * 60 * 60 * 1000; // partida parada há mais tempo que isso é de outro dia

  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const fold = (v) =>
    text(v).normalize('NFC').toLowerCase().replace(/\s+/g, ' '); // acento conta: avó não é avô

  // ---------- sorteio ----------

  // Inteiro de 0 a n-1. Sem rng, usa crypto com rejeição, para não favorecer os primeiros números.
  function randomInt(n, rng) {
    if (typeof rng === 'function') {
      return Math.min(n - 1, Math.max(0, Math.floor(rng() * n)));
    }
    if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
      const limit = Math.floor(0x100000000 / n) * n;
      const buf = new Uint32Array(1);
      do g.crypto.getRandomValues(buf); while (buf[0] >= limit);
      return buf[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  function shuffle(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = randomInt(i + 1, rng);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // ---------- jogadores e ajustes ----------

  function defaultSettings() {
    return {
      mode: 'classico',
      impostors: 'auto',
      hint: true,
      hintLevel: 'medio',
      time: 180,
      voting: 'apontar',
      lastChance: true,
      themes: ['comida', 'animais', 'casa', 'brasil', 'filmes'],
      adult: false,
      rounds: 5,
      surprise: true,
    };
  }

  function maxImpostors(n) {
    return Math.min(MAX_IMPOSTORS, Math.max(1, Math.floor((n - 1) / 2)));
  }

  function autoImpostors(n) {
    if (n <= 6) return 1;
    return n <= 11 ? 2 : 3;
  }

  function cleanName(name) {
    if (typeof name !== 'string') return '';
    return name
      // controles e letras invisíveis; o \u200d só fica onde une emojis
      .replace(/(?![\s\u200d\ufe0f])[\u0000-\u001f\u007f-\u009f\u2800\p{Bidi_Control}\p{Default_Ignorable_Code_Point}]/gu, '')
      .replace(/(\p{Extended_Pictographic}[\ufe0f\u{1f3fb}-\u{1f3ff}]*\u200d(?=\p{Extended_Pictographic}))|\u200d/gu, '$1')
      .replace(/\s+/g, ' ')
      .replace(/^[\ufe0f\s]+/, '')
      .trim()
      .normalize('NFC');
  }

  const nameKey = (name) => cleanName(name).toLowerCase();

  function validatePlayers(names) {
    const clean = Array.isArray(names) ? names.map(cleanName) : [];
    const fail = (error) => ({ ok: false, names: clean, error });
    if (clean.length < MIN_PLAYERS) return fail('São necessários pelo menos 3 jogadores.');
    if (clean.length > MAX_PLAYERS) return fail('O máximo é de 20 jogadores.');
    if (clean.some((name) => !name)) return fail('Há jogador sem nome.');
    const long = clean.find((name) => Array.from(name).length > MAX_NAME);
    if (long) return fail(`O nome “${long}” passa de 14 caracteres.`);
    const seen = new Set();
    for (const name of clean) {
      if (seen.has(nameKey(name))) return fail(`O nome “${name}” está repetido.`);
      seen.add(nameKey(name));
    }
    return { ok: true, names: clean, error: null };
  }

  // Conserta tipos e valores, sem depender do número de jogadores nem dos temas carregados.
  function cleanSettings(settings) {
    const base = defaultSettings();
    const s = isObject(settings) ? settings : {};
    const bool = (key) => (typeof s[key] === 'boolean' ? s[key] : base[key]);
    return {
      mode: MODES.includes(s.mode) ? s.mode : base.mode,
      impostors: Number.isInteger(s.impostors)
        ? Math.min(MAX_IMPOSTORS, Math.max(1, s.impostors))
        : 'auto',
      hint: bool('hint'),
      hintLevel: has(HINT_FIELDS, s.hintLevel) ? s.hintLevel : base.hintLevel,
      time: TIMES.includes(s.time) ? s.time : base.time,
      voting: VOTINGS.includes(s.voting) ? s.voting : base.voting,
      lastChance: bool('lastChance'),
      themes: Array.isArray(s.themes)
        ? Array.from(new Set(s.themes.filter((id) => typeof id === 'string' && id)))
        : base.themes,
      adult: s.adult === true,
      rounds: ROUNDS.includes(s.rounds) ? s.rounds : base.rounds,
      surprise: bool('surprise'),
    };
  }

  function playableWords(theme) {
    if (!isObject(theme) || !Array.isArray(theme.words)) return [];
    return theme.words.filter((item) => isObject(item) && text(item.w));
  }

  // O 3º argumento é opcional: mapa de temas (inclusive os próprios). Sem ele, vale PF.themes.
  function normalizeSettings(settings, n, themes) {
    const out = cleanSettings(settings);
    const map = isObject(themes) ? themes : PF.themes || {};
    const count = Number.isInteger(n) ? Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, n)) : MAX_PLAYERS;
    const allowed = (id) =>
      has(map, id) &&
      playableWords(map[id]).length > 0 &&
      (out.adult || !(map[id].adult === true || id === 'festa18'));

    if (out.impostors !== 'auto') out.impostors = Math.min(out.impostors, maxImpostors(count));

    // Se nada do que foi escolhido serve, cai nos temas padrão e, por fim, em qualquer tema livre.
    const isFree = (id) => allowed(id) && map[id].adult !== true;
    const options = [
      out.themes.filter(allowed),
      defaultSettings().themes.filter(isFree),
      Object.keys(map).filter(isFree),
    ];
    out.themes = options.find((list) => list.length > 0) || [];
    return out;
  }

  // Junta os temas do app com os criados pelo grupo, no formato que createRound espera.
  function mergeThemes(base, custom) {
    const out = Object.assign({}, isObject(base) ? base : {});
    (Array.isArray(custom) ? custom : []).forEach((theme) => {
      if (!isObject(theme) || !text(theme.id) || has(out, theme.id)) return;
      out[theme.id] = {
        id: theme.id,
        nome: text(theme.nome) || 'Meu tema',
        emoji: text(theme.emoji) || '✏️',
        cor: text(theme.cor) || 'amarelo',
        adult: theme.adult === true,
        custom: true,
        words: playableWords(theme),
      };
    });
    return out;
  }

  // ---------- rodada ----------

  function decoyOptions(entry, words) {
    const own = text(entry.s);
    if (own && fold(own) !== fold(entry.w)) return [own];
    // Tema próprio sem sósia: serve qualquer outra palavra do mesmo tema.
    return words.map((item) => text(item.w)).filter((w) => fold(w) !== fold(entry.w));
  }

  // As dicas de uma palavra no nível pedido: listas nos temas do app. Tema do grupo só tem h, texto único, e vale em todos os níveis.
  function hintsOf(entry, level) {
    const read = (field) => [].concat(entry[field]).map(text).filter(Boolean);
    const list = has(HINT_FIELDS, level) ? read(HINT_FIELDS[level]) : [];
    return list.length ? list : read('h');
  }
  // Sorteia uma dica, sem repetir a última que saiu para a mesma palavra. dicas = { palavra: última dica }.
  function pickHint(entry, level, dicas, rng) {
    const all = hintsOf(entry, level);
    const last = isObject(dicas) && has(dicas, text(entry.w)) ? dicas[text(entry.w)] : null;
    const fresh = all.filter((h) => h !== last);
    const list = fresh.length ? fresh : all;
    return list.length ? list[list.length > 1 ? randomInt(list.length, rng) : 0] : null;
  }

  function pickWord(settings, themes, used, rng, dicas) {
    const sosia = settings.mode === 'sosia';
    const pools = settings.themes
      .map((id) => {
        const all = playableWords(themes[id]);
        const words = sosia ? all.filter((item) => decoyOptions(item, all).length > 0) : all;
        return { id, all, words };
      })
      .filter((pool) => pool.words.length > 0);
    if (!pools.length) throw new Error('Os temas escolhidos não têm palavras para este modo.');

    const pool = pools[randomInt(pools.length, rng)];
    const usedList = isObject(used) && has(used, pool.id) && Array.isArray(used[pool.id]) ? used[pool.id] : [];
    // Evita também o que já saiu em outro tema (São Paulo, Samba...), se sobrar opção.
    const without = (keys) => pool.words.filter((item) => !keys.has(fold(item.w)));
    const everywhere = isObject(used) ? Object.values(used).filter(Array.isArray).flat() : [];
    const options = [without(new Set(everywhere.map(fold))), without(new Set(usedList.map(fold))), pool.words]
      .find((words) => words.length > 0);
    const entry = options[randomInt(options.length, rng)];
    let decoy = null;
    if (sosia) {
      const decoys = decoyOptions(entry, pool.all);
      decoy = decoys[randomInt(decoys.length, rng)];
    }
    const theme = themes[pool.id];
    return {
      theme: { id: pool.id, nome: text(theme.nome) || pool.id, emoji: text(theme.emoji) },
      word: text(entry.w),
      decoy,
      hint: pickHint(entry, settings.hintLevel, dicas, rng),
    };
  }

  function makeCard(role, mode, picked, hint) {
    if (mode === 'livre') return { kind: role };
    if (role === 'inocente') return { kind: 'palavra', word: picked.word };
    if (mode === 'sosia') return { kind: 'palavra', word: picked.decoy };
    return hint ? { kind: 'impostor', hint } : { kind: 'impostor' };
  }

  // Lança Error com mensagem em português se os jogadores ou os temas não servirem.
  function createRound(options) {
    const { names, settings, themes, used, dicas, rng } = options || {};
    const check = validatePlayers(names);
    if (!check.ok) throw new Error(check.error);

    const n = check.names.length;
    const map = isObject(themes) ? themes : PF.themes || {};
    const rules = normalizeSettings(settings, n, map);
    const mode = rules.mode;
    // Ajustes que valem de fato nesta rodada.
    if (mode === 'sosia' || mode === 'livre') rules.hint = false;
    if (mode === 'livre') rules.lastChance = false;

    const picked =
      mode === 'livre'
        ? { theme: null, word: null, decoy: null, hint: null }
        : pickWord(rules, map, used, rng, dicas);
    const hint = rules.hint ? picked.hint : null;

    let impostorCount;
    if (mode === 'caos') impostorCount = 1 + randomInt(Math.floor(n / 2), rng);
    else impostorCount = rules.impostors === 'auto' ? autoImpostors(n) : rules.impostors;

    const order = shuffle(check.names.map((_, i) => i), rng);
    const impostors = new Set(order.slice(0, impostorCount));
    const players = check.names.map((name, i) => {
      const role = impostors.has(i) ? 'impostor' : 'inocente';
      return { name, role, card: makeCard(role, mode, picked, hint) };
    });

    return {
      mode,
      names: check.names,
      players,
      theme: picked.theme,
      word: picked.word,
      decoy: picked.decoy,
      hint,
      impostorCount,
      startIndex: randomInt(n, rng), // sorteio à parte: quem começa não revela papel
      settings: rules,
    };
  }

  function markUsed(used, themeId, word, total) {
    const out = {};
    if (isObject(used)) {
      Object.keys(used).forEach((id) => {
        if (Array.isArray(used[id])) out[id] = used[id].slice();
      });
    }
    if (!themeId || !text(word)) return out;
    const list = has(out, themeId) ? out[themeId] : [];
    if (!list.some((w) => fold(w) === fold(word))) list.push(word);
    // Tema esgotado: recomeça, mas guarda a última para ela não sair duas vezes seguidas.
    out[themeId] = list.length < total ? list : total > 1 ? [word] : [];
    return out;
  }

  // ---------- votação, veredito e pontos ----------

  // Cada votação tira uma pessoa. votes[i] = em quem i votou; null para quem já saiu. fora = índices de quem saiu.
  function tallyVotes(round, votes, fora = []) {
    const n = round.players.length;
    const counts = new Array(n).fill(0);
    const plays = (i) => Number.isInteger(i) && i >= 0 && i < n && !fora.includes(i);
    (Array.isArray(votes) ? votes : []).slice(0, n).forEach((vote, voter) => {
      if (plays(vote) && plays(voter) && vote !== voter) counts[vote]++;
    });
    const top = Math.max(...counts);
    const first = living(round, fora).filter((i) => counts[i] === top);
    return first.length === 1 ? { counts, accused: first, tied: [], slots: 0 } : { counts, accused: [], tied: first, slots: 1 };
  }

  const living = (round, fora = []) => round.players.map((_, i) => i).filter((i) => !fora.includes(i));

  // Só depois de uma expulsão: no Caos, o sorteio já pode começar com impostores demais.
  function standing(round, fora) {
    const alive = living(round, fora);
    const impostors = alive.filter((i) => round.players[i].role === 'impostor').length;
    if (!impostors) return 'grupo';
    return impostors >= alive.length - impostors ? 'impostores' : 'continua';
  }

  // Quem começa a próxima roda: alguém que ficou e não começou a última.
  function nextStarter(round, fora, last, rng) {
    const options = living(round, fora).filter((i) => i !== last);
    return options[randomInt(options.length, rng)];
  }

  // Quem saiu serve para uma rodada ainda aberta?
  const validOut = (round, fora) =>
    Array.isArray(fora) && new Set(fora).size === fora.length &&
    fora.every((i) => Number.isInteger(i) && i >= 0 && i < round.players.length) &&
    (!fora.length || standing(round, fora) === 'continua');

  // accused = todos os que saíram na rodada.
  function judge(round, accused) {
    const marked = new Set(Array.isArray(accused) ? accused : []);
    const result = { groupWins: false, caught: [], missed: [], innocentsAccused: [] };
    round.players.forEach((player, i) => {
      if (player.role === 'impostor') (marked.has(i) ? result.caught : result.missed).push(i);
      else if (marked.has(i)) result.innocentsAccused.push(i);
    });
    result.groupWins = !result.missed.length;
    return result;
  }

  // Civil, mesmo expulso: 1 por impostor pego. Impostor: 2 só se escapou. Roubada: 1 para cada impostor e mais nada.
  function score(round, verdict, stolen) {
    const robbed = verdict.groupWins && stolen === true && round.word !== null;
    return round.players.map((player, i) => {
      const impostor = player.role === 'impostor';
      if (robbed) return impostor ? 1 : 0;
      if (impostor) return verdict.missed.includes(i) ? 2 : 0;
      return verdict.caught.length;
    });
  }

  // O desfecho, para título e som. Olha os pontos dados: rodada salva antes dos pontos parciais não muda de vencedor.
  function outcome(round, verdict, stolen, gains) {
    if (verdict.groupWins) return stolen ? 'roubada' : 'grupo';
    return round.players.some((player, i) => player.role === 'inocente' && gains[i] > 0) ? 'meia' : 'impostor';
  }

  // ---------- partida de várias rodadas ----------
  // session = { feitas, total, conta, quando, surpresas, pontos, injustas, escapes, flagras, certeiros }
  // Os cinco últimos são { nome: número }. conta não zera na revanche: marca a rodada surpresa.
  const TALLIES = ['pontos', 'injustas', 'escapes', 'flagras', 'certeiros'];
  const natural = (v) => Number.isInteger(v) && v >= 0;

  function newSession(total, now, old) {
    const out = { feitas: 0, total, conta: old ? old.conta : 0, quando: now, surpresas: old ? old.surpresas.slice() : [] };
    TALLIES.forEach((key) => { out[key] = {}; });
    return out;
  }

  function cleanSession(v) {
    if (!isObject(v) || ![v.feitas, v.total, v.conta].every(natural) || !Number.isFinite(v.quando)) return undefined;
    const out = { feitas: v.feitas, total: v.total, conta: v.conta, quando: v.quando };
    out.surpresas = (Array.isArray(v.surpresas) ? v.surpresas : []).filter((x) => SURPRISES.includes(x));
    TALLIES.forEach((key) => {
      out[key] = Object.fromEntries(Object.entries(isObject(v[key]) ? v[key] : {}).filter(([, x]) => natural(x)));
    });
    return out;
  }

  const sessionOver = (s) => Boolean(s) && s.total > 0 && s.feitas >= s.total;

  // A partida em que a próxima rodada entra: a que está aberta ou uma nova.
  function openSession(session, names, rounds, now) {
    const s = cleanSession(session);
    if (!s || now - s.quando > SESSION_IDLE || now < s.quando - SESSION_IDLE) return newSession(rounds, now);
    // Acabou, ou ninguém de agora jogou as rodadas de antes: contagem nova.
    if (sessionOver(s) || (s.feitas > 0 && !names.some((n) => has(s.pontos, n)))) return newSession(rounds, now, s);
    // Encurtaram a partida no meio: a próxima rodada é a última.
    return Object.assign(s, { total: rounds ? Math.max(rounds, s.feitas + 1) : 0, quando: now });
  }

  // votings = uma lista de votos secretos por votação da rodada.
  function closeRound(session, round, { verdict, gains, votings, now }) {
    const s = cleanSession(session);
    const add = (key, i, x) => {
      const name = round.names[i];
      s[key][name] = (has(s[key], name) ? s[key][name] : 0) + x;
    };
    s.feitas++;
    s.conta++;
    s.quando = now;
    gains.forEach((x, i) => add('pontos', i, x));
    verdict.innocentsAccused.forEach((i) => add('injustas', i, 1));
    verdict.missed.forEach((i) => add('escapes', i, 1));
    verdict.caught.forEach((i) => add('flagras', i, 1));
    const role = (i) => round.players[i] && round.players[i].role;
    (Array.isArray(votings) ? votings : []).filter(Array.isArray).forEach((votes) => votes.forEach((vote, i) => {
      if (role(i) === 'inocente' && role(vote) === 'impostor') add('certeiros', i, 1);
    }));
    return s;
  }

  // Muda ou apaga (to = null) um nome da partida, junto com o placar geral.
  function renameInSession(session, from, to) {
    const s = cleanSession(session);
    if (!s) return undefined;
    TALLIES.forEach((key) => {
      if (!has(s[key], from)) return;
      if (to !== null) s[key][to] = s[key][from];
      delete s[key][from];
    });
    return s;
  }

  const isSurpriseRound = (session) => (session.conta + 1) % SURPRISE_EVERY === 0;

  // Só repete depois que todas saíram, e nunca em seguida. Devolve [regra, usadas].
  function drawSurprise(used, rng) {
    const last = used[used.length - 1];
    let left = SURPRISES.filter((x) => !used.includes(x));
    const before = left.length ? used : [];
    if (!left.length) left = SURPRISES.filter((x) => x !== last);
    const rule = left[randomInt(left.length, rng)];
    return [rule, before.concat(rule)];
  }

  const AWARDS = [
    ['injustas', 'Troféu injustiça', 'expulsão sem culpa', 'expulsões sem culpa'],
    ['escapes', 'Troféu sabonete', 'fuga', 'fugas'],
    ['certeiros', 'Troféu faro fino', 'voto certeiro', 'votos certeiros'],
    ['flagras', 'Troféu bandeira', 'flagra', 'flagras'],
  ];

  // Só entra quem jogou a última rodada (names). Empate divide o degrau.
  function podium(session, names) {
    const of = (key, i) => (has(session[key], names[i]) ? session[key][names[i]] : 0);
    const indexes = names.map((_, i) => i);
    const ranking = indexes.map((i) => ({ i, pontos: of('pontos', i) })).sort((a, b) => b.pontos - a.pontos || a.i - b.i);
    const values = Array.from(new Set(ranking.map((r) => r.pontos))).filter((x) => x > 0).slice(0, 3);
    const steps = values.map((pontos) => ({ pontos, pessoas: ranking.filter((r) => r.pontos === pontos).map((r) => r.i) }));
    const awards = AWARDS.map(([key, nome, um, varios]) => {
      const vezes = Math.max(0, ...indexes.map((i) => of(key, i)));
      return { nome, vezes, texto: `${vezes} ${vezes === 1 ? um : varios}`, pessoas: indexes.filter((i) => vezes && of(key, i) === vezes) };
    }).filter((a) => a.vezes);
    // Prefere um título com dono certo; empate grande não tem graça.
    const extra = awards.find((a) => a.pessoas.length === 1) || awards.find((a) => a.pessoas.length <= 3) || awards[0] || null;
    return { ranking, steps, extra };
  }

  // Confere se uma rodada salva ainda pode ser retomada sem quebrar o app.
  function isValidRound(round) {
    if (!isObject(round) || !MODES.includes(round.mode) || !isObject(round.settings)) return false;
    if (!Array.isArray(round.players) || !validatePlayers(round.names).ok) return false;
    const n = round.names.length;
    if (round.players.length !== n) return false;
    if (!Number.isInteger(round.startIndex) || round.startIndex < 0 || round.startIndex >= n) return false;
    if (round.mode !== 'livre' && (!text(round.word) || !isObject(round.theme))) return false;
    const playersOk = round.players.every((p, i) => {
      if (!isObject(p) || p.name !== round.names[i] || !isObject(p.card)) return false;
      if (p.role !== 'inocente' && p.role !== 'impostor') return false;
      if (p.card.kind === 'palavra') return Boolean(text(p.card.word));
      return p.card.kind === 'impostor' || p.card.kind === 'inocente';
    });
    if (!playersOk) return false;
    const impostors = round.players.filter((p) => p.role === 'impostor').length;
    return impostors > 0 && impostors === round.impostorCount;
  }

  // ---------- partidas dos outros jogos (PF.jogos) ----------

  // Uma partida salva de módulo ainda serve? O módulo precisa existir e reconhecer os próprios dados.
  function isValidGame(match, games) {
    try {
      if (!isObject(match) || !text(match.jogo) || !isObject(games) || !has(games, match.jogo)) return false;
      const game = games[match.jogo];
      if (!validatePlayers(match.names).ok || !has(game.telas, match.stage)) return false;
      if (!isValidTimer(match.timer)) return false;
      if (match.stage === 'resultado' && !(match.pontuada === true && validGains(match.gains, match.names))) return false;
      return Boolean(game.valida(match));
    } catch (e) {
      return false;
    }
  }

  function isValidTimer(t) {
    const num = Number.isFinite;
    return !t || (num(t.limit) && num(t.total) && num(t.left) && num(t.startAt) && (t.endAt === null || num(t.endAt)));
  }

  const validGains = (gains, names) =>
    Array.isArray(gains) && gains.length === names.length && gains.every((x) => Number.isInteger(x) && x >= 0);

  // Soma os pontos ao placar e fecha a partida. Devolve null se ela já tinha pontuado.
  function closeGame(match, scores, gains) {
    if (match.pontuada) return null;
    if (!validGains(gains, match.names)) throw new Error('Pontos inválidos: um inteiro de 0 para cima por jogador.');
    const total = Object.assign({}, scores);
    match.names.forEach((name, i) => { total[name] = (total[name] || 0) + gains[i]; });
    return { scores: total, match: Object.assign({}, match, { gains: gains.slice(), pontuada: true, stage: 'resultado' }) };
  }

  // Frase que se reveza: n vem de dado salvo na partida, então recarregar mostra a mesma.
  const variar = (lista, n) => lista[Math.abs(Math.trunc(n) || 0) % lista.length];

  PF.engine = {
    variar,
    MODES,
    TIMES,
    ROUNDS,
    SURPRISES,
    MIN_PLAYERS,
    MAX_PLAYERS,
    MAX_NAME,
    defaultSettings,
    maxImpostors,
    autoImpostors,
    cleanName,
    validatePlayers,
    cleanSettings,
    normalizeSettings,
    mergeThemes,
    createRound,
    markUsed,
    tallyVotes,
    living,
    standing,
    nextStarter,
    validOut,
    judge,
    score,
    outcome,
    cleanSession,
    openSession,
    closeRound,
    sessionOver,
    renameInSession,
    isSurpriseRound,
    drawSurprise,
    podium,
    isValidRound,
    isValidTimer,
    isValidGame,
    closeGame,
    hintsOf,
    pickWord,
    shuffle,
    randomInt,
  };
})(globalThis);
