// Bitacora 24RU1 para celular (version 4.25.2). La aplicacion se sirve desde la copia guardada en el telefono.
const CACHE = "b24-4.25.2-202611290359";
const ESENCIAL = ["./", "css/app.css?v=202611290359", "js/bitacora.js?v=202611290359", "fonts/montserrat-latin-400-normal.woff2", "fonts/montserrat-latin-500-normal.woff2", "fonts/montserrat-latin-600-normal.woff2", "fonts/montserrat-latin-700-normal.woff2", "img/bitacora.ico", "img/icono-192.png", "img/logo.png", "img/membrete.png", "img/membrete_normal.png", "img/membrete_oficial.png", "manifest.webmanifest"];
const RESTO = ["ayuda/Guia_Rapida_Tecnicos.pdf", "img/catalogo/cnlv_azul.png", "img/catalogo/cnlv_azul_linea.png", "img/catalogo/cnlv_dorado.png", "img/catalogo/cnlv_dorado_linea.png", "img/catalogo/cnlv_gris.png", "img/catalogo/cnlv_guinda.png", "img/catalogo/cnlv_guinda_linea.png", "img/catalogo/cnlv_naranja.png", "img/catalogo/cnlv_naranja_linea.png", "img/catalogo/cnlv_verde.png", "img/catalogo/u1u2.png", "img/catalogo/unidad1.png", "img/catalogo/unidad2.png", "img/e1_interior.jpg", "img/e1_portada.jpg", "img/hojaCfe.png", "img/hojaEscudo.png", "img/hojaPlanta.png", "img/ico1.png", "img/ico2.png", "img/ico3.png", "img/icono-512.png", "img/icono-adaptable-512.png", "img/icono-apple-180.png", "img/icono_cnlv.png", "img/ofDer.png", "img/ofIzq.png", "img/ofPie.png", "img/pie.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ESENCIAL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
    .then(() => { caches.open(CACHE).then(c => Promise.all(RESTO.map(u => c.add(u).catch(() => { })))); })));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const clave = r.mode === "navigate" ? "./" : r;
  e.respondWith(caches.open(CACHE).then(c => c.match(clave, { ignoreSearch: r.mode !== "navigate" && !/[?&]v=/.test(r.url) }).then(x => x || fetch(r).then(resp => {
    if (resp && resp.ok && resp.type === "basic") c.put(clave, resp.clone());
    return resp;
  }).catch(() => c.match("./")))));
});

const B24DB = () => new Promise((ok, mal) => { const r = indexedDB.open("bitacora24ru1_movil", 1); r.onupgradeneeded = () => r.result.createObjectStore("fs"); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const b24Get = (db, k) => new Promise((ok, mal) => { const q = db.transaction("fs").objectStore("fs").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => mal(q.error); });
const b24Put = (db, k, v) => new Promise((ok, mal) => { const t = db.transaction("fs", "readwrite"); t.objectStore("fs").put(v, k); t.oncomplete = () => ok(); t.onerror = () => mal(t.error); });
const b24Leer = async (db, n) => { const t = await b24Get(db, "datos/" + n + ".json"); return t ? JSON.parse(t) : null; };
const b24Sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const b24B64 = u => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
async function b24EnviarFondo() {
  const db = await B24DB(), cfg = (await b24Leer(db, "config")) || {}, n = cfg.nube;
  if (!n || !n.url || !n.clave) return;
  const env = new Set((await b24Leer(db, "enviadosNube")) || []), ops = ((await b24Leer(db, "pendientes")) || []).filter(o => o && o.uid && !env.has(o.uid));
  if (!ops.length) return;
  const ahora = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), ini = String(ops[ops.length - 1].ini || "").toUpperCase();
  let u = new TextEncoder().encode(JSON.stringify({ tipo: "b24-capturas", version: "sw", generado: ahora, ini, nombre: "", ops, auto: true, fondo: true }));
  const z = typeof CompressionStream === "function";
  if (z) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const iv = crypto.getRandomValues(new Uint8Array(12)), llave = await crypto.subtle.importKey("raw", await b24Sha("b24-cifra|" + n.clave), "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, u)), todo = new Uint8Array(13 + ct.length);
  todo[0] = z ? 1 : 0; todo.set(iv, 1); todo.set(ct, 13);
  const tok = [...await b24Sha("b24-token|" + n.clave)].map(b => b.toString(16).padStart(2, "0")).join(""), id = "env-" + ini.replace(/[^A-Z0-9]/g, "") + "-" + Date.now().toString(36);
  await fetch(n.url, { method: "POST", mode: "no-cors", body: JSON.stringify({ t: tok, id, n: ops.length, d: "B24X1:" + b24B64(todo) }) });
  const v = await (await fetch(n.url + "?" + new URLSearchParams({ t: tok, accion: "ver", id }), { cache: "no-store" })).json();
  if (!v || !v.existe) throw new Error("no se confirmo el envio");
  const e2 = new Set((await b24Leer(db, "enviadosNube")) || []); ops.forEach(o => e2.add(o.uid));
  await b24Put(db, "datos/enviadosNube.json", JSON.stringify([...e2].slice(-3000)));
}
self.addEventListener("sync", e => { if (e.tag === "b24-capturas") e.waitUntil(b24EnviarFondo()); });
