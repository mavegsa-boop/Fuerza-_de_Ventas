// Módulo Ingreso: correo y contraseña.
window.Ingreso = (() => {
  const { $, toast } = window.UI;
  function pintar(alEntrar, aviso = "") {
    document.body.className = "en-ingreso";
    $("#ingreso").innerHTML = `<form class="ingreso-caja">
      <img src="img/logo.svg" alt="Mavegsa" width="76" height="68">
      <h1>Fuerza de Ventas</h1><p>Mavegsa</p>
      <label>Correo<input name="correo" type="email" autocomplete="username" inputmode="email" required></label>
      <label>Contraseña<span class="clave"><input name="clave" type="password" autocomplete="current-password" required><button type="button" data-ver>Ver</button></span></label>
      <p class="ingreso-error" role="alert">${window.Formato.esc(aviso)}</p>
      <button class="boton boton-azul boton-grande">Ingresar</button>
      <button type="button" class="enlace" data-olvide>Olvidé mi contraseña</button></form>`;
    const f = $("#ingreso form"), error = $(".ingreso-error"), boton = $(".boton-grande", f);
    $("[data-ver]", f).onclick = (e) => {
      const ver = f.clave.type === "password";
      f.clave.type = ver ? "text" : "password";
      e.target.textContent = ver ? "Ocultar" : "Ver";
    };
    $("[data-olvide]", f).onclick = async () => {
      error.textContent = "";
      try { toast((await window.Api.pedir("olvide", { correo: f.correo.value })).mensaje); } catch (e) { error.textContent = e.message; }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      error.textContent = "";
      boton.disabled = true;
      boton.classList.add("cargando");
      try {
        const r = await window.Api.ingresar(f.correo.value, f.clave.value);
        await alEntrar(r.datos);
      } catch (err) {
        error.textContent = err.message;
      } finally {
        boton.disabled = false;
        boton.classList.remove("cargando");
      }
    };
  }
  return { pintar };
})();
