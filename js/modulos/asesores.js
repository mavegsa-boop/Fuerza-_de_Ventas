// Módulo Asesores (solo SuperAdmin): locales, accesos, roles y contraseñas.
window.Asesores = (() => {
  const { esc, fecha } = window.Formato;
  const { tabla, nada, dialogo, esperar, toast } = window.UI;
  const E = window.Estado;
  const ROL = { USUARIO: "Usuario", ADMIN: "Admin", SUPERADMIN: "SuperAdmin" };
  let d = null;

  // Una fila por asesor con su usuario, y al final los usuarios que no venden.
  function filas() {
    const conAsesor = d.asesores.map((a) => ({ a, u: d.usuarios.find((u) => u.asesor === a.asesor) }));
    return conAsesor.concat(d.usuarios.filter((u) => !d.asesores.some((a) => a.asesor === u.asesor)).map((u) => ({ a: null, u })));
  }

  function pintar(c) {
    if (!d) {
      c.innerHTML = window.App.cabecera("Asesores") + nada("Cargando…");
      window.Api.pedir("usuariosLeer").then((r) => { d = r; window.App.pintar(); }, (e) => { c.innerHTML = window.App.cabecera("Asesores") + nada(e.message); });
      return;
    }
    const lista = filas();
    c.innerHTML = window.App.cabecera("Asesores", { botones: `<button type="button" class="boton" data-accion="asesor-nuevo">Nuevo asesor</button><button type="button" class="boton boton-azul" data-accion="usuario-nuevo">Nuevo usuario</button>` }) + tabla({
      id: "asesores", filas: lista,
      columnas: [
        { id: "nombre", titulo: "Nombre", clase: "crece", valor: (f) => f.a?.nombre || f.u.nombre },
        { id: "local", titulo: "Local", valor: (f) => f.a?.local || "" },
        { id: "correo", titulo: "Correo", valor: (f) => f.u?.correo || "", html: (f) => (f.u?.correo ? esc(f.u.correo) : '<span class="pill pill-atrasado">Falta correo</span>') },
        { id: "rol", titulo: "Rol", valor: (f) => ROL[f.u?.rol] || "" },
        { id: "clave", titulo: "Contraseña", valor: (f) => (f.u?.conClave ? "Definida" : "Falta"), html: (f) => (f.u?.conClave ? "Definida" : '<span class="pill pill-atrasado">Falta</span>') },
        { id: "ingreso", titulo: "Último ingreso", valor: (f) => f.u?.ultimoIngreso || "", html: (f) => fecha(f.u?.ultimoIngreso || "") },
        { id: "activo", titulo: "Estado", valor: (f) => ((f.a ? f.a.activo : f.u.activo) ? "Activo" : "Inactivo"), html: (f) => ((f.a ? f.a.activo : f.u.activo) ? '<span class="pill pill-lograda">Activo</span>' : '<span class="pill pill-gris">Inactivo</span>') },
        { id: "editar", titulo: "", html: (f) => `${f.a ? `<button type="button" class="boton boton-chico" data-accion="asesor-editar" data-valor="${esc(f.a.asesor)}">Asesor</button> ` : ""}<button type="button" class="boton boton-chico" data-accion="usuario-editar" data-valor="${f.u ? "f" + f.u.fila : "a" + esc(f.a.asesor)}">Acceso</button>` }
      ]
    });
  }

  async function guardar(accion, datos, listo) {
    const r = await esperar("Guardando…", async () => { const x = await window.Api.pedir(accion, datos); E.olvidar(); await E.cargar(E.anio, E.mes, true); return x; });
    if (!r) return false;
    d = r;
    toast(listo);
    window.App.pintar();
  }

  function usuario(u = {}) {
    dialogo({
      titulo: u.correo ? "Acceso de " + u.nombre : "Nuevo acceso",
      cuerpo: `<label>Nombre<input name="nombre" value="${esc(u.nombre || "")}" required></label><label>Correo<input name="correo" type="email" value="${esc(u.correo || "")}" required></label>
        <label>${u.conClave ? "Contraseña nueva (vacío: no cambia)" : "Contraseña"}<input name="clave" type="text" minlength="6" autocomplete="off" ${u.conClave ? "" : "required"}></label>
        <label>Rol<select name="rol">${Object.entries({ USUARIO: "Usuario: solo ve lo suyo", ADMIN: "Admin: ve a todos los asesores", SUPERADMIN: "SuperAdmin: además edita metas, alertas y accesos" }).map(([k, t]) => `<option value="${k}"${u.rol === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Asesor<select name="asesor"><option value="">No vende</option>${d.asesores.map((a) => `<option value="${esc(a.asesor)}"${u.asesor === a.asesor ? " selected" : ""}>${esc(a.nombre)}</option>`).join("")}</select></label>
        <label class="caja"><input type="checkbox" name="activo"${u.activo === false ? "" : " checked"}> Puede ingresar</label>`,
      alGuardar: (f) => guardar("usuarioGuardar", { original: u.correo || "", fila: u.fila || "", nombre: f.nombre.value, correo: f.correo.value, clave: f.clave.value, rol: f.rol.value, asesor: f.asesor.value, activo: f.activo.checked }, "Acceso guardado.")
    });
  }

  function asesor(a) {
    dialogo({
      titulo: a ? a.nombre : "Nuevo asesor",
      cuerpo: `<label>Nombre en el sistema (VENDEDOR)<input name="asesor" value="${esc(a?.asesor || "")}" ${a ? "readonly" : "required"}></label><label>Nombre para mostrar<input name="nombre" value="${esc(a?.nombre || "")}" required></label>
        <label>Local<input name="local" list="locales" value="${esc(a?.local || "")}"><datalist id="locales">${[...new Set(d.asesores.map((x) => x.local).filter(Boolean))].map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
        <label class="caja"><input type="checkbox" name="activo"${a && !a.activo ? "" : " checked"}> Activo, suma al equipo</label><label class="caja"><input type="checkbox" name="ranking"${a && !a.enRanking ? "" : " checked"}> Participa en los rankings</label>`,
      alGuardar: (f) => guardar("asesorGuardar", { asesor: f.asesor.value, nombre: f.nombre.value, local: f.local.value, activo: f.activo.checked, enRanking: f.ranking.checked }, "Asesor guardado.")
    });
  }

  return {
    id: "asesores", titulo: "Asesores", icono: "asesores", visible: (u) => u.permisos.usuarios, pintar, olvidar: () => { d = null; },
    acciones: {
      "usuario-nuevo": () => usuario(), "asesor-nuevo": () => asesor(), "asesor-editar": (v) => asesor(d.asesores.find((a) => a.asesor === v)),
      "usuario-editar": (v) => { if (v[0] === "f") return usuario(d.usuarios.find((u) => u.fila === Number(v.slice(1)))); const a = d.asesores.find((x) => x.asesor === v.slice(1)); usuario({ nombre: a.nombre, asesor: a.asesor }); }
    }
  };
})();
