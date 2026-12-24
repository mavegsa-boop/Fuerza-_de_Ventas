// Módulo Tablero: avance de todo el equipo, para Admin y SuperAdmin.
window.Tablero = (() => {
  const { esc, num, pct } = window.Formato;
  const { barra, estado, card, tabla, chips, esCelular } = window.UI;
  const E = window.Estado;
  let lineaMovil = "";

  const COLUMNAS = 3; // Las primeras líneas con meta, según la columna orden de LINEAS. El resto está en Proveedores y en el Excel.
  const conMeta = () => E.datos.lineas.filter((l) => l.conMeta);

  function filas() {
    const mapa = new Map();
    conMeta().forEach((l) => l.filas.forEach((f) => {
      if (!mapa.has(f.asesor)) mapa.set(f.asesor, { asesor: f.asesor, nombre: f.nombre, local: f.local, l: {} });
      mapa.get(f.asesor).l[l.id] = f;
    }));
    return E.filtrar([...mapa.values()]);
  }

  // Con filtro de local o asesor, las tarjetas suman solo lo visible.
  function equipo(l) {
    if (!E.local && !E.asesor) return l.equipo;
    const f = E.filtrar(l.filas);
    const venta = f.reduce((s, x) => s + x.venta, 0), meta = f.reduce((s, x) => s + (x.meta || 0), 0) || null;
    return { venta, meta, avance: meta ? venta / meta : null };
  }

  function cards() {
    const principal = conMeta()[0];
    const lista = E.datos.lineas.filter((l) => l.conMeta || l.conRanking).slice(0, 5).map((l) => {
      const e = equipo(l);
      return e.meta ? card(l.nombre, pct(e.avance), `${num(e.venta, 0)} de ${num(e.meta, 0)} ${l.unidad}`) : card(l.nombre, `${num(e.venta, 0)} ${esc(l.unidad)}`, l.conMeta ? "Sin meta publicada" : "Sin meta, por ranking");
    });
    if (principal) {
      const v = E.filtrar(principal.filas).filter((f) => f.meta), c = v.filter((f) => f.estado === "CRITICO").length;
      lista.push(card("Asesores críticos en " + principal.nombre, `${c} de ${v.length}`, "Muy por debajo del ritmo", c ? "card-critica" : ""));
    }
    return `<div class="cards">${lista.join("")}</div>`;
  }

  function pintar(c) {
    const d = E.datos, metas = esCelular() ? conMeta() : conMeta().slice(0, COLUMNAS), datos = filas(), l0 = metas[0];
    if (!l0) { c.innerHTML = window.App.cabecera("Tablero") + window.UI.nada("No hay productos con meta en la pestaña LINEAS."); return; }
    const lm = metas.find((l) => l.id === lineaMovil) || l0;
    const base = datos.slice().sort((a, b) => (a.l[l0.id].avance ?? 9) - (b.l[l0.id].avance ?? 9));
    const cuerpo = esCelular()
      ? chips("tablero-linea", metas.map((l) => [l.id, l.nombre]), lm.id) + base.map((r) => r.l[lm.id]).sort((a, b) => (a.avance ?? 9) - (b.avance ?? 9)).map((f) =>
        `<a class="meta" href="#inicio/${encodeURIComponent(f.asesor)}"><div class="fila-doble"><b>${esc(f.nombre)}</b>${estado(f.estado)}</div>${barra(f.avance, d.ctx.ritmo)}<div class="fila-doble gris"><span>${num(f.venta)} de ${num(f.meta) || "sin meta"}</span><span>${pct(f.avance)}</span></div></a>`).join("")
      : tabla({
        id: "tablero", filas: base,
        fila: (r) => `class="clicable" data-accion="ir" data-valor="inicio/${encodeURIComponent(r.asesor)}"`,
        columnas: [
          { id: "nombre", titulo: "Asesor", clase: "crece", valor: (r) => r.nombre, html: (r) => `<a href="#inicio/${encodeURIComponent(r.asesor)}">${esc(r.nombre)}</a>` },
          ...metas.map((l) => ({
            id: l.id, titulo: l.nombre, valor: (r) => r.l[l.id].avance,
            html: (r) => { const f = r.l[l.id]; return f.meta ? `<span class="celda-avance" title="${num(f.venta)} de ${num(f.meta)}">${barra(f.avance, d.ctx.ritmo)}<span>${pct(f.avance)}</span></span>` : `<span class="gris">${num(f.venta)}, sin meta</span>`; }
          })),
          { id: "estado", titulo: "Estado " + l0.nombre, valor: (r) => r.l[l0.id].estado, html: (r) => estado(r.l[l0.id].estado) }
        ]
      });
    c.innerHTML = window.App.cabecera("Tablero de gerencia", { filtros: "periodo local asesor", exportar: true, presentar: true }) + cards() +
      `<div class="dos-columnas"><section><div class="titulo-lista"><h2>Avance por asesor</h2><span class="ritmo">ritmo esperado a la fecha: ${pct(d.ctx.ritmo)}</span></div>${cuerpo}</section>
       <aside><div class="titulo-lista"><h2>Alertas</h2><a class="enlace" href="#alertas">Ver todas</a></div>${window.Alertas.lista(d.alertas.filter((a) => a.estado !== "ATENDIDA").slice(0, 9))}</aside></div>`;
  }

  function exportar() {
    const metas = conMeta();
    return { nombre: "Tablero", hojas: [{ nombre: "Avance por asesor", filas: [["Asesor", "Local", ...metas.flatMap((l) => [l.nombre + " venta", "Meta", "Avance", "Estado"])],
      ...filas().map((r) => [r.nombre, r.local, ...metas.flatMap((l) => { const f = r.l[l.id]; return [f.venta, f.meta, { pct: f.avance }, f.estado]; })])] }] };
  }
  return { id: "tablero", titulo: "Tablero", icono: "inicio", visible: (u) => u.permisos.ver_equipo, pintar, exportar, acciones: { "tablero-linea": (v) => { lineaMovil = v; window.App.pintar(); } } };
})();
