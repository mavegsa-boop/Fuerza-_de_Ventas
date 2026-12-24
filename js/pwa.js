// Registra el service worker. Si falla, la página sigue funcionando igual.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("PWA no disponible:", e));
}
