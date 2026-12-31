// Guarda o jogo no aparelho para funcionar sem internet.
// Ao publicar uma mudança, troque o número da versão.
const CACHE = 'porfora-v13';
const THEMES = ['futebol', 'games', 'esportes', 'musica', 'lugares', 'paises', 'profissoes', 'filmes', 'comida', 'animais', 'desenhos', 'casa', 'brasil', 'festa18'];
// Outros jogos: ponha aqui o id de cada um que tiver js/jogos/ID.js e css/jogos/ID.css.
// Um arquivo que não existe derruba a instalação inteira.
const JOGOS = ['camelos', 'bico', 'contrabando', 'varal'];
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'css/arte.css', 'css/cenas.css', 'css/arte-jogos.css',
  'js/art.js', 'js/cenas.js', 'js/arte-jogos.js', 'js/jogos/conteudo.js', 'js/engine.js', 'js/store.js', 'js/sound.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-180.png',
  ...THEMES.map((t) => `js/words/${t}.js`),
  ...JOGOS.flatMap((id) => [`js/jogos/${id}.js`, `css/jogos/${id}.css`])];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;800&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// 'reload' ignora a cópia do navegador: a versão nova nunca guarda arquivo velho.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))).then(() => fonts(c))).then(() => self.skipWaiting()));
});
// Fontes são opcionais: se falharem, o jogo usa as do sistema.
async function fonts(cache) {
  try {
    const signal = AbortSignal.timeout(5000); // não segura a instalação em rede ruim
    const res = await fetch(FONT_CSS, { signal });
    if (!res.ok) return;
    const css = await res.clone().text();
    await cache.put(FONT_CSS, res);
    const latin = css.split('/* ').filter((part) => part.startsWith('latin */')).join('');
    const urls = [...new Set([...latin.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
    await Promise.all(urls.map(async (u) => cache.put(u, await fetch(u, { signal }))));
  } catch (e) { /* sem rede para as fontes */ }
}
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('porfora-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const own = url.origin === location.origin;
  if (e.request.method !== 'GET' || (!own && !FONT_HOSTS.includes(url.hostname))) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: own });
    if (hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') c.put(e.request, res.clone());
      return res;
    } catch (err) {
      if (e.request.mode === 'navigate') return (await c.match('index.html')) || Response.error();
      return Response.error();
    }
  }));
});
