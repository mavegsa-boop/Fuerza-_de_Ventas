// Módulo App: menú, rutas y eventos. Cada módulo pinta su pantalla; aquí se decide cuál toca.
window.App = (() => {
  const { $, esperar, toast, filtro, filtrosPeriodo } = window.UI;
  const { esc, fecha } = window.Formato;
  const E = window.Estado;
  const MODULOS = [window.Inicio, window.Tablero, window.Proveedores, window.Ranking, window.Incentivos, window.Metas, window.Ferreteria, window.SocioEtex, window.Alertas, window.Asesores];
  let actual = null, ruta = [];

  // Si el SuperAdmin asignó módulos a la persona (columna modulos de USUARIOS), solo esos. Sin asignación, los de su rol.
  const visibles = () => MODULOS.filter((m) => m.visible(E.datos.usuario) && (!E.datos.usuario.modulos || E.datos.usuario.modulos.includes(m.id)));
  const sub = (n = 1) => ruta[n] || "";
  // Admin y SuperAdmin empiezan en el tablero; el asesor, en su inicio. Si no tienen ese módulo, en el primero de su menú.
  function portada() {
    const equipo = E.puede("ver_equipo"), lista = visibles().filter((m) => !(equipo && m.id === "inicio"));
    return ((equipo && lista.find((m) => m.id === "tablero")) || lista[0])?.id;
  }

  function menu() {
    const u = E.datos.usuario, pend = E.datos.alertas.filter((a) => a.estado !== "ATENDIDA").length;
    const equipo = E.puede("ver_equipo");
    const lista = visibles().filter((m) => !(equipo && m.id === "inicio"));
    const enlace = (m) => `<a href="#${m.id}"${m === actual ? ' aria-current="page"' : ""} title="${esc(m.titulo)}">${window.Icono(m.icono)}<span>${esc(m.titulo)}</span>${m.id === "alertas" && pend ? `<b class="globo">${pend}</b>` : ""}</a>`;
    $("#lateral").innerHTML = `<div class="marca"><img src="img/logo.svg" alt="" width="34" height="30"><b>Fuerza de Ventas</b><button type="button" class="boton-icono" data-accion="contraer" aria-label="Contraer menú">${window.Icono("menu")}</button></div>
      <nav aria-label="Principal">${lista.map((m) => enlace(m) + (m.id === "proveedores" && m === actual ? `<div class="submenu">${window.Proveedores.menu().map((l) => `<a href="#proveedores/${l.id}"${(sub() || (equipo ? E.datos.lineas[0].id : "")) === l.id ? ' aria-current="page"' : ""}>${esc(l.nombre)}</a>`).join("")}</div>` : "")).join("")}</nav>
      <div class="persona"><div><b>${esc(u.nombre)}</b><small>${{ USUARIO: "Asesor", ADMIN: "Admin", SUPERADMIN: "SuperAdmin" }[u.rol]}</small></div><button type="button" class="boton-icono" data-accion="salir" aria-label="Cerrar sesión" title="Cerrar sesión">${window.Icono("salir")}</button></div>`;
    const orden = equipo ? (E.puede("metas") ? ["tablero", "proveedores", "metas", "alertas"] : ["tablero", "proveedores", "ranking", "alertas"]) : ["inicio", "proveedores", "ranking", "incentivos"];
    $("#inferior").innerHTML = orden.map((id) => lista.find((m) => m.id === id)).filter(Boolean).map(enlace).join("") + `<button type="button" data-accion="mas">${window.Icono("menu")}<span>Más</span></button>`;
  }

  function mas() {
    const enBarra = [...document.querySelectorAll("#inferior a")].map((a) => a.hash.slice(1));
    window.UI.dialogo({
      titulo: E.datos.usuario.nombre, ancho: "hoja",
      cuerpo: `<nav class="mas">${visibles().filter((m) => !enBarra.includes(m.id) && !(m.id === "inicio" && E.puede("ver_equipo"))).map((m) => `<a href="#${m.id}">${window.Icono(m.icono)}${esc(m.titulo)}</a>`).join("")}<button type="button" data-accion="salir">${window.Icono("salir")}Cerrar sesión</button></nav>`,
      alAbrir: (d) => d.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => d.close()))
    });
  }

  // Título, botones y filtros iguales en todas las pantallas de escritorio.
  function cabecera(titulo, { filtros = "", exportar = false, presentar = false, botones = "" } = {}) {
    const b = botones + (exportar && E.puede("exportar") ? `<button type="button" class="boton" data-accion="exportar">Exportar Excel</button>` : "") + (presentar ? `<button type="button" class="boton boton-azul" data-accion="presentar">Presentar</button>` : "");
    const locales = [...new Set(E.datos.asesores.map((a) => a.local).filter(Boolean))].sort();
    const f = (filtros.includes("periodo") ? filtrosPeriodo(E.anio, E.mes) : "")
      + (filtros.includes("local") ? filtro("local", "Local", E.local, [["", "Todos"], ...locales.map((x) => [x, x])]) : "")
      + (filtros.includes("asesor") ? filtro("asesor", "Asesor", E.asesor, [["", "Todos"], ...E.datos.asesores.map((a) => [a.asesor, a.nombre]).sort((x, y) => x[1].localeCompare(y[1], "es"))]) : "");
    return `<header class="cabecera cabecera-ancha"><h1>${esc(titulo)}</h1><span class="empuja"></span><div class="botonera">${b}</div></header>
      ${f ? `<div class="filtros">${f}<button type="button" class="enlace" data-accion="limpiar">Limpiar filtros</button><span class="empuja"></span><span class="al-dia">${E.datos.ctx.fechaDatos ? "Datos al " + fecha(E.datos.ctx.fechaDatos) : "Sin ventas cargadas"}</span></div>` : ""}`;
  }

  function pintar() {
    if (!E.datos) return;
    ruta = location.hash.slice(1).split("/").map(decodeURIComponent);
    const m = visibles().find((x) => x.id === ruta[0]);
    if (!m) {
      const id = portada();
      if (id) { history.replaceState(null, "", "#" + id); return pintar(); }
      actual = null;
      $("#contenido").innerHTML = window.UI.nada("Tu usuario no tiene módulos asignados. Avisa a tu administrador.");
      return menu();
    }
    const cambio = actual !== m;
    actual = m;
    document.title = m.titulo + " | Fuerza de Ventas";
    const c = $("#contenido");
    delete c.dataset.borradores;
    m.pintar(c);
    menu();
    if (cambio) scrollTo(0, 0);
  }

  async function cambiarMes(anio, mes) {
    await esperar("Cargando…", () => E.cargar(Number(anio), window.UI.mesValido(anio, mes)));
    pintar();
    E.adelantar();
  }

  // Al ingresar, los datos llegan junto con la sesión; con la sesión ya abierta se piden aquí.
  async function entrar(datos) {
    if (datos) E.poner(datos); else await E.cargar();
    $("#ingreso").innerHTML = "";
    document.body.className = localStorage.getItem("ffvv_menu") === "contraido" ? "contraido" : "";
    pintar();
    if (E.puede("ver_equipo")) E.adelantar();
  }

  function salir() {
    window.Api.salir();
    E.vaciar();
    MODULOS.forEach((m) => m.olvidar?.());
    actual = null;
    if ($("#dialogo").open) $("#dialogo").close();
    history.replaceState(null, "", location.pathname);
    $("#contenido").innerHTML = "";
  }

  const ACCIONES = {
    ir: (v) => { location.hash = v; },
    mas,
    salir: () => { if (window.Metas.hayCambios() && !confirm("Hay metas sin guardar. ¿Salir igual?")) return; salir(); window.Ingreso.pintar(entrar); },
    contraer: () => { const c = document.body.classList.toggle("contraido"); localStorage.setItem("ffvv_menu", c ? "contraido" : ""); },
    limpiar: () => { E.local = E.asesor = ""; pintar(); },
    recargar: async () => { MODULOS.forEach((m) => m !== window.Metas && m.olvidar?.()); await esperar("Actualizando…", () => E.cargar(E.anio, E.mes, true)); pintar(); },
    pdf: () => { const x = actual.exportar(); window.Pdf.abrir({ titulo: x.nombre, periodo: E.datos.ctx.nombreMes + " " + E.anio, hojas: x.hojas }).then((ok) => { if (!ok) toast("Permite las ventanas emergentes para abrir el PDF.", true); }); },
    exportar: () => { const x = actual.exportar(); window.Excel.descargar(`${x.nombre} ${E.datos.ctx.nombreMes} ${E.anio}`, x.hojas); toast("Excel descargado."); },
    presentar: () => document.documentElement.requestFullscreen?.().then(() => document.body.classList.add("presentando"), () => toast("Tu navegador no permite pantalla completa.", true))
  };
  const FILTROS = {
    anio: (v) => cambiarMes(v, E.mes), mes: (v) => cambiarMes(E.anio, v),
    local: (v) => { E.local = v; pintar(); }, asesor: (v) => { E.asesor = v; pintar(); }
  };

  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-orden]");
    if (o) { window.UI.ordenar(o.dataset.orden, e.ctrlKey || e.metaKey); return pintar(); }
    const b = e.target.closest("[data-accion]");
    if (!b || (e.target.closest("a") && b.tagName === "TR")) return;
    (actual?.acciones?.[b.dataset.accion] || ACCIONES[b.dataset.accion] || window.Alertas.acciones[b.dataset.accion])?.(b.dataset.valor);
  });
  document.addEventListener("change", (e) => {
    const f = e.target.dataset.filtro;
    if (f) (actual.filtros?.[f] || FILTROS[f])?.(e.target.value);
    if (e.target.dataset.interruptor) window.Alertas.interruptor(e.target);
  });
  document.addEventListener("pointerdown", (e) => { if (e.target.dataset?.tirador) window.UI.tirar(e); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) document.body.classList.remove("presentando"); });
  addEventListener("hashchange", () => {
    // Al dejar Metas con cambios se pregunta; si dice que no, se queda.
    if (actual === window.Metas && !location.hash.startsWith("#metas") && !window.Metas.salir()) { history.replaceState(null, "", "#metas"); return; }
    pintar();
  });
  addEventListener("beforeunload", (e) => { if (window.Metas.hayCambios()) e.preventDefault(); });
  addEventListener("sesion-vencida", (e) => { salir(); window.Ingreso.pintar(entrar, e.detail); });
  let celular = window.UI.esCelular();
  addEventListener("resize", () => { if (window.UI.esCelular() !== celular) { celular = !celular; if (actual !== window.Metas) pintar(); } });

  async function iniciar() {
    if (!window.Api.conSesion()) return window.Ingreso.pintar(entrar);
    document.body.className = "";
    const ok = await esperar("Cargando tus datos…", async () => { await entrar(); return true; });
    if (!ok && window.Api.conSesion()) $("#contenido").innerHTML = `<div class="nada">No se pudieron cargar los datos. <button type="button" class="enlace" onclick="location.reload()">Reintentar</button></div>`;
  }
  setTimeout(iniciar);
  return { pintar, sub, cabecera, cambiarMes };
})();
