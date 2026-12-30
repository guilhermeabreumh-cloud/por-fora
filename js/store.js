// Memória do Por Fora no aparelho. Precisa do engine.js carregado antes.
// Se o localStorage faltar ou falhar, tudo segue valendo só até fechar o app.
(function (g) {
  'use strict';
  const PF = (g.PF = g.PF || {});
  const KEY = 'porfora.v1';

  let memory = null; // último estado conhecido
  let unsaved = false; // true quando a memória está à frente do localStorage

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const clip = (v, max) =>
    typeof v === 'string' ? Array.from(v.replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim() : '';

  function defaults() {
    return {
      names: [],
      settings: PF.engine.defaultSettings(),
      used: {},
      scores: {},
      custom: [],
      sound: true,
      match: null,
      seenHelp: false,
    };
  }

  // Remove repetidos sem diferenciar maiúsculas.
  function uniqueBy(list, keyOf) {
    const seen = new Set();
    return list.filter((item) => {
      const key = keyOf(item).toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function cleanWords(words) {
    const list = (Array.isArray(words) ? words : [])
      .filter(isObject)
      .map((item) => ({ w: clip(item.w, 24), h: clip(item.h, 20), s: clip(item.s, 24) }));
    return uniqueBy(list, (item) => item.w);
  }

  // Cada função devolve o valor limpo, ou undefined quando o campo não tem conserto.
  const boolean = (v) => (typeof v === 'boolean' ? v : undefined);
  const cleaners = {
    names(v) {
      if (!Array.isArray(v)) return undefined;
      const names = v.map((name) => clip(PF.engine.cleanName(name), PF.engine.MAX_NAME));
      return uniqueBy(names, (name) => name).slice(0, PF.engine.MAX_PLAYERS);
    },
    settings: (v) => (isObject(v) ? PF.engine.cleanSettings(v) : undefined),
    used(v) {
      if (!isObject(v)) return undefined;
      return Object.fromEntries(
        Object.entries(v)
          .filter(([, list]) => Array.isArray(list))
          .map(([id, list]) => [id, Array.from(new Set(list.filter((w) => typeof w === 'string' && w)))])
      );
    },
    // Última dica que saiu para cada palavra. Como jogos, só existe depois do primeiro uso.
    dicas(v) {
      if (!isObject(v)) return undefined;
      return Object.fromEntries(Object.entries(v).filter(([w, h]) => w && typeof h === 'string' && h));
    },
    scores(v) {
      if (!isObject(v)) return undefined;
      return Object.fromEntries(Object.entries(v).filter(([, p]) => Number.isInteger(p) && p >= 0));
    },
    custom(v) {
      if (!Array.isArray(v)) return undefined;
      const themes = v.filter(isObject).map((theme, i) => ({
        id: typeof theme.id === 'string' && theme.id.trim() ? theme.id.trim() : `custom-${i + 1}`,
        nome: clip(theme.nome, 30) || 'Meu tema',
        words: cleanWords(theme.words),
      }));
      return uniqueBy(themes, (theme) => theme.id);
    },
    // Dados dos outros jogos, por id. Fica fora de defaults(): só existe depois do primeiro uso.
    jogos(v) {
      if (!isObject(v)) return undefined;
      return Object.fromEntries(
        Object.entries(v)
          .filter(([, d]) => isObject(d))
          .map(([id, d]) => [id, { ajustes: isObject(d.ajustes) ? d.ajustes : {}, usados: cleaners.used(d.usados) || {}, visto: d.visto === true }])
      );
    },
    // Partida de várias rodadas do impostor. Também fica fora de defaults().
    partida: (v) => PF.engine.cleanSession(v),
    sound: boolean,
    seenHelp: boolean,
    match(v) {
      if (v === null) return null;
      if (!isObject(v)) return undefined;
      if (typeof v.jogo === 'string') return v; // de outro jogo: quem confere é o módulo
      return v.round && !PF.engine.isValidRound(v.round) ? undefined : v;
    },
  };

  // Aplica sobre base só os campos conhecidos e aproveitáveis de data.
  function merge(base, data) {
    const out = Object.assign({}, base);
    if (!isObject(data)) return out;
    Object.keys(cleaners).forEach((field) => {
      if (data[field] === undefined) return;
      try {
        const value = cleaners[field](clone(data[field]));
        if (value !== undefined) out[field] = value;
      } catch (e) {
        // campo que não vira JSON: fica o valor anterior
      }
    });
    return out;
  }

  function write(state) {
    memory = state;
    try {
      g.localStorage.setItem(KEY, JSON.stringify(state));
      unsaved = false;
    } catch (e) {
      unsaved = true;
    }
  }

  function load() {
    if (unsaved && memory) return clone(memory);
    let raw;
    try {
      raw = g.localStorage.getItem(KEY);
    } catch (e) {
      return clone(memory || defaults());
    }
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      // texto estragado: volta ao padrão
    }
    memory = merge(defaults(), data);
    return clone(memory);
  }

  // Grava só os campos enviados e devolve o estado completo.
  function save(partial) {
    write(merge(load(), partial));
    return clone(memory);
  }

  function reset() {
    memory = defaults();
    try {
      g.localStorage.removeItem(KEY);
      unsaved = false;
    } catch (e) {
      unsaved = true;
    }
    return clone(memory);
  }

  PF.store = { KEY, load, save, reset };
})(globalThis);
