// Módulo Api: única puerta de salida hacia el Apps Script.
// Se envía text/plain para evitar la consulta previa CORS que Apps Script no responde.
window.Api = (() => {
  const CLAVE = "ffvv_sesion";
  let token = localStorage.getItem(CLAVE) || "";

  async function pedir(accion, datos = {}) {
    if (!window.CONFIG.urlAppsScript) throw new Error("Falta la dirección del Apps Script en js/config.js.");
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), 60000);
    let r;
    try {
      const resp = await fetch(window.CONFIG.urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...datos, accion, token }),
        signal: corte.signal
      });
      r = await resp.json();
    } catch {
      throw new Error("No pudimos conectarnos. Revisa tu internet y vuelve a intentar.");
    } finally {
      clearTimeout(reloj);
    }
    if (!r.ok) {
      if (r.sesion) {
        salir();
        window.dispatchEvent(new CustomEvent("sesion-vencida", { detail: r.error }));
      }
      throw new Error(r.error || "Algo falló. Vuelve a intentar.");
    }
    return r;
  }

  async function ingresar(correo, clave) {
    const r = await pedir("ingresar", { correo, clave, conDatos: true });
    token = r.token;
    localStorage.setItem(CLAVE, token);
    return r;
  }

  function salir() {
    token = "";
    localStorage.removeItem(CLAVE);
  }

  return { pedir, ingresar, salir, conSesion: () => !!token };
})();
