// Service worker: red primero, copia guardada si no hay conexión.
const PREFIJO = "ventas-";
const CACHE = PREFIJO + "v11"; // Subir el número al cambiar la lista ARCHIVOS.
const ARCHIVOS = [
  "./",
  "css/base.css",
  "css/tablas.css",
  "css/pantallas.css",
  "css/movil.css",
  "css/imprimir.css",
  "js/config.js",
  "js/formato.js",
  "js/iconos.js",
  "js/api.js",
  "js/estado.js",
  "js/ui.js",
  "js/excel.js",
  "js/modulos/ingreso.js",
  "js/modulos/innovacion.js",
  "js/modulos/inicio.js",
  "js/modulos/tablero.js",
  "js/modulos/proveedores.js",
  "js/modulos/ranking.js",
  "js/modulos/incentivos.js",
  "js/modulos/metas.js",
  "js/modulos/ferreteria.js",
  "js/modulos/socioetex.js",
  "js/modulos/alertas.js",
  "js/modulos/asesores.js",
  "js/app.js",
  "js/pwa.js",
  "fuentes/inter-Regular.woff2",
  "fuentes/inter-Medium.woff2",
  "fuentes/inter-SemiBold.woff2",
  "fuentes/inter-Bold.woff2",
  "img/logo.svg",
  "js/pdf.js",
  "plantillas/reporte.html",
  "img/icono-192.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // Borra solo las copias viejas de esta app: otras apps comparten el dominio.
  e.waitUntil(
    caches.keys()
      .then((n) => Promise.all(n.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  // Apps Script no se toca: ventas, metas y sesión van siempre en vivo y no se guardan en el celular.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // GitHub Pages deja guardar cada archivo 10 minutos; así siempre se pregunta si hay uno nuevo.
      const r = await fetch(request, { cache: "no-cache" });
      if (r.ok) e.waitUntil(cache.put(request, r.clone()));
      return r;
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
