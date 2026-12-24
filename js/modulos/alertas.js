// Módulo Alertas: cada persona ve las suyas. El SuperAdmin además crea avisos y ajusta las reglas.
window.Alertas = (() => {
  const { esc, fecha } = window.Formato;
  const { $, toast, esperar, dialogo, chips, nada } = window.UI;
  const E = window.Estado;
  const NIVEL = { CRITICA: ["critico", "!", "Crítica"], AVISO: ["atrasado", "▲", "Aviso"], INFO: ["ritmo", "i", "Informativa"], LOGRO: ["lograda", "✓", "Logro"] };
  let filtro = "Todas";

  function lista(alertas) {
    return alertas.map((a) => {
      const n = NIVEL[a.nivel] || NIVEL.INFO;
      return `<button type="button" class="alerta${a.estado === "ATENDIDA" ? " atendida" : ""}" data-accion="alerta-abrir" data-valor="${esc(a.id)}"><i class="redondo pill-${n[0]}" aria-label="${n[2]}">${n[1]}</i>
        <span><b>${esc(a.titulo)}</b><small>${esc(a.detalle)}</small>${a.estado !== "PENDIENTE" ? `<small class="alerta-estado">${a.estado === "ATENDIDA" ? "Atendida" : "En proceso"}${a.comentario ? ": " + esc(a.comentario) : ""}</small>` : ""}</span></button>`;
    }).join("") || nada("No hay alertas. Todo en orden.");
  }

  function pintar(c) {
    const d = E.datos, editar = E.puede("alertas_editar");
    const categorias = ["Asesores", "Productos", "Datos", "Avisos"].filter((x) => d.alertas.some((a) => a.categoria === x));
    if (filtro !== "Todas" && !categorias.includes(filtro)) filtro = "Todas";
    const criticas = d.alertas.filter((a) => a.nivel === "CRITICA" && a.estado !== "ATENDIDA").length;
    c.innerHTML = `<div class="angosto"><header class="cabecera"><h1>Alertas</h1>${criticas ? `<span class="pill pill-critico">${criticas} ${criticas === 1 ? "crítica" : "críticas"}</span>` : ""}<span class="empuja"></span>
      <button type="button" class="boton-icono" data-accion="recargar" aria-label="Actualizar alertas" title="Actualizar">${window.Icono("recargar")}</button></header>
      ${editar ? `<div class="botonera"><button type="button" class="boton" data-accion="alerta-reglas">Cambiar reglas</button><button type="button" class="boton boton-azul" data-accion="alerta-nueva">Nuevo aviso</button></div>` : ""}
      ${categorias.length > 1 ? chips("alerta-filtro", ["Todas", ...categorias].map((x) => [x, x]), filtro) : ""}
      ${lista(d.alertas.filter((a) => filtro === "Todas" || a.categoria === filtro))}
      <label class="card-interruptor"><span><b>Resumen diario al correo</b><small>${esc(d.usuario.correo)}</small></span><input type="checkbox" class="interruptor" data-interruptor="correo" ${d.usuario.resumenCorreo ? "checked" : ""}></label></div>`;
  }

  function abrir(id) {
    const a = E.datos.alertas.find((x) => x.id === id), manual = a.manual, puede = !manual || E.puede("alertas_editar");
    dialogo({
      titulo: a.titulo,
      cuerpo: `<p>${esc(a.detalle)}</p>${a.vence ? `<p class="gris">Vence el ${fecha(a.vence)}</p>` : ""}${a.asesor && a.linea && E.puede("ver_equipo") ? `<p><a class="enlace" href="#proveedores/${esc(a.linea)}/${encodeURIComponent(a.asesor)}" onclick="document.querySelector('#dialogo').close()">Ver su avance</a></p>` : ""}
        ${puede ? `<label>Estado<select name="estado">${[["PENDIENTE", "Pendiente"], ["EN PROCESO", "En proceso"], ["ATENDIDA", "Atendida"]].map((x) => `<option value="${x[0]}"${a.estado === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></label>
        <label>Comentario<textarea name="comentario" rows="3" maxlength="300">${esc(a.comentario)}</textarea></label>` : ""}${a.actualizadoPor ? `<p class="gris">Última actualización: ${esc(a.actualizadoPor)}</p>` : ""}`,
      extra: manual && puede ? `<button type="button" class="enlace rojo" data-accion="alerta-borrar" data-valor="${esc(a.id)}">Eliminar aviso</button>` : "",
      alGuardar: puede ? (f) => guardar("Guardando…", "alertaEstado", { id: a.id, estado: f.estado.value, comentario: f.comentario.value, anio: E.anio, mes: E.mes }, "Alerta actualizada.") : null
    });
  }

  async function guardar(texto, accion, datos, listo) {
    const ok = await esperar(texto, async () => { await window.Api.pedir(accion, datos); await E.cargar(E.anio, E.mes, true); return true; });
    if (!ok) return false;
    toast(listo);
    window.App.pintar();
    return true;
  }

  function nueva() {
    dialogo({
      titulo: "Nuevo aviso", boton: "Enviar a la app",
      cuerpo: `<label>Título<input name="titulo" maxlength="100" required></label><label>Detalle<textarea name="detalle" rows="3" maxlength="400"></textarea></label>
        <label>Para<select name="para" multiple size="7"><option value="TODOS">Todos</option><option value="ADMIN">Admin</option>${E.datos.asesores.map((a) => `<option value="${esc(a.asesor)}">${esc(a.nombre)}</option>`).join("")}</select><small>Con Ctrl eliges varios.</small></label>
        <div class="par"><label>Nivel<select name="nivel">${Object.entries(NIVEL).map(([k, v]) => `<option value="${k}"${k === "INFO" ? " selected" : ""}>${v[2]}</option>`).join("")}</select></label><label>Vence (opcional)<input name="vence" type="date"></label></div>`,
      alGuardar: (f) => {
        const para = [...f.para.selectedOptions].map((o) => o.value);
        if (!para.length) { toast("Elige para quién es el aviso.", true); return false; }
        return guardar("Guardando aviso…", "alertaCrear", { titulo: f.titulo.value, detalle: f.detalle.value, para: para.join("|"), nivel: f.nivel.value, vence: f.vence.value }, "Aviso creado.");
      }
    });
  }

  async function verReglas() {
    const r = await esperar("Cargando reglas…", () => window.Api.pedir("alertaReglas"));
    if (r) dialogo({
      titulo: "Reglas de alertas", ancho: "ancho",
      cuerpo: r.reglas.map((x) => `<div class="item"><div><b>${esc(x.nombre)}</b><small>${esc(x.para.map((p) => ({ ASESOR: "El asesor", ADMIN: "Admin", SUPERADMIN: "SuperAdmin" }[p] || p)).join(", ") || "Nadie")}${x.umbral !== "" ? ". Límite: " + x.umbral : ""}${x.lineas.length ? ". " + esc(x.lineas.map((l) => E.linea(l)?.nombre || l).join(", ")) : ""}</small></div><span class="pill ${x.activo ? "pill-lograda" : "pill-gris"}">${x.activo ? "Activa" : "Apagada"}</span><button type="button" class="boton boton-chico" data-regla-alerta="${esc(x.id)}">Editar</button></div>`).join(""),
      alAbrir: (g) => g.querySelectorAll("[data-regla-alerta]").forEach((b) => (b.onclick = () => editarRegla(r.reglas.find((x) => x.id === b.dataset.reglaAlerta))))
    });
  }

  function editarRegla(x) {
    const caja = (n, v, t, si) => `<label class="caja"><input type="checkbox" name="${n}" value="${esc(v)}"${si ? " checked" : ""}> ${esc(t)}</label>`;
    dialogo({
      titulo: x.nombre,
      cuerpo: `<label class="caja"><input type="checkbox" name="activo"${x.activo ? " checked" : ""}> Activa</label>
        <fieldset><legend>Quién la ve</legend>${caja("para", "ASESOR", "El asesor de la alerta", x.para.includes("ASESOR"))}${caja("para", "ADMIN", "Admin", x.para.includes("ADMIN"))}${caja("para", "SUPERADMIN", "SuperAdmin", x.para.includes("SUPERADMIN"))}</fieldset>
        <label>Nivel<select name="nivel">${Object.entries(NIVEL).map(([k, v]) => `<option value="${k}"${k === x.nivel ? " selected" : ""}>${v[2]}</option>`).join("")}</select></label>
        ${x.umbral !== "" ? `<label>Límite<input name="umbral" type="number" step="any" min="0" value="${x.umbral}"></label>` : ""}
        ${/^(DATOS|VENDEDOR|FERRETERIA)/.test(x.tipo) ? "" : `<fieldset><legend>Productos (sin marcar: todos)</legend>${E.datos.lineas.map((l) => caja("lineas", l.id, l.nombre, x.lineas.includes(l.id))).join("")}</fieldset>`}`,
      alGuardar: (f) => {
        const marcadas = (n) => [...f.querySelectorAll(`[name=${n}]:checked`)].map((i) => i.value);
        return guardar("Guardando regla…", "alertaReglaGuardar", { id: x.id, activo: f.activo.checked, para: marcadas("para"), nivel: f.nivel.value, umbral: f.umbral ? f.umbral.value : "", lineas: marcadas("lineas") }, "Regla actualizada. Las alertas ya se recalcularon.");
      }
    });
  }

  return {
    id: "alertas", titulo: "Alertas", icono: "alertas", visible: () => true, pintar, lista,
    acciones: {
      "alerta-filtro": (v) => { filtro = v; window.App.pintar(); }, "alerta-abrir": abrir, "alerta-nueva": nueva, "alerta-reglas": verReglas,
      "alerta-borrar": async (id) => { if (confirm("¿Eliminar este aviso?") && (await guardar("Eliminando…", "alertaBorrar", { id }, "Aviso eliminado."))) $("#dialogo").close(); }
    },
    interruptor: async (input) => {
      const r = await esperar("Guardando…", () => window.Api.pedir("resumenCorreo", { activo: input.checked }));
      if (r) { E.datos.usuario.resumenCorreo = r.activo; toast(r.activo ? "Te llegará cada mañana." : "Resumen apagado."); } else input.checked = !input.checked;
    }
  };
})();
