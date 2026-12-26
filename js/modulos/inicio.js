// Módulo Inicio: lo que ve un asesor de sí mismo. La gerencia lo abre desde el tablero para cualquier asesor.
window.Inicio = (() => {
  const { esc, num, soles, pct, fecha } = window.Formato;
  const { barra, estado } = window.UI;
  const E = window.Estado;
  const SIN_META = ["KLAR"]; // Líneas sin meta individual que igual van en el inicio, con el mínimo de su ranking.

  const deAsesor = () => (E.puede("ver_equipo") && window.App.sub()) || E.datos.usuario.asesor;
  const ganado = (asesor) => (E.datos.incentivos[asesor] || []).filter((i) => i.logrado).reduce((s, i) => s + i.premio, 0);

  // Tarjeta celeste con lo ganado. El promedio aparece solo si está en CONFIG.
  function resumen(asesor, titulo) {
    const total = ganado(asesor), prom = E.datos.promedioMensual;
    return `<section class="destacado"><span>${esc(titulo)}</span><strong>${soles(total)}</strong>
      ${prom ? `${barra(total / prom)}<div class="fila-doble"><span>Promedio mensual: ${soles(prom)}</span><b>${total < prom ? "Faltan " + soles(prom - total) : "Lo pasaste"}</b></div>` : ""}</section>`;
  }

  function filaMeta({ l, f }, asesor, propio) {
    const { ctx } = E.datos, minimo = f.meta ? 0 : l.reglas.find((r) => r.tipo === "RANKING" && r.minimo)?.minimo || 0;
    const pastilla = f.meta ? estado(f.estado) : minimo && f.venta >= minimo ? '<span class="pill pill-lograda">✓ Mínimo cumplido</span>' : "";
    const izquierda = `${num(f.venta)}${f.meta ? " de " + num(f.meta) : minimo ? " de " + num(minimo) : ""} ${esc(l.unidad)}${minimo ? " para el premio" : ""}`;
    const derecha = f.meta ? (f.falta ? "Faltan " + num(f.falta) : "Meta lograda") : f.puesto ? "Puesto " + f.puesto : "";
    return `<a class="meta" href="#proveedores/${l.id}${propio ? "" : "/" + encodeURIComponent(asesor)}"><div class="fila-doble"><b>${esc(l.nombre)}</b>${pastilla}</div>
        ${f.meta ? barra(f.avance, ctx.ritmo) : minimo ? barra(f.venta / minimo) : ""}<div class="fila-doble gris"><span>${izquierda}</span><span>${derecha}</span></div></a>`;
  }

  function pintar(c) {
    const d = E.datos, asesor = deAsesor(), propio = asesor === d.usuario.asesor;
    if (!asesor) { location.replace("#tablero"); return; }
    const filas = d.lineas.map((l) => ({ l, f: l.filas.find((x) => x.asesor === asesor) })).filter((x) => x.f && x.l.id !== window.Innovacion.ID && (x.f.meta || SIN_META.includes(x.l.id)));
    const base = window.Innovacion.datos(asesor)?.linea.id;
    const nombre = d.lineas.flatMap((l) => l.filas).find((f) => f.asesor === asesor)?.nombre || d.usuario.nombre;
    const pend = d.alertas.filter((a) => a.estado !== "ATENDIDA").length;
    const cerca = (d.incentivos[asesor] || []).filter((i) => !i.logrado && !/^(Meta grupal|Ranking)/.test(i.concepto) && i.cerca <= 0.5).sort((a, b) => a.cerca - b.cerca)[0];
    c.innerHTML = `<div class="angosto">
      <header class="cabecera"><h1>${propio ? "Hola, " + esc(nombre.split(" ")[0]) : esc(nombre)}</h1>
        ${propio ? `<a class="campana" href="#alertas" aria-label="Alertas: ${pend} pendientes">${window.Icono("alertas")}${pend ? `<b>${pend}</b>` : ""}</a>` : `<a class="enlace" href="#tablero">Volver al tablero</a>`}
        <span class="al-dia">${d.ctx.fechaDatos ? "Al " + fecha(d.ctx.fechaDatos) : "Sin ventas cargadas"}</span></header>
      ${resumen(asesor, d.ctx.cerrado ? "Incentivos de " + d.ctx.nombreMes.toLowerCase() : "Incentivos si el mes cerrara hoy")}
      ${cerca ? `<p class="consejo">Lo más cerca: <b>${esc(cerca.nombre)}</b>, ${esc(cerca.detalle.charAt(0).toLowerCase() + cerca.detalle.slice(1))} por ${soles(cerca.premio)}.</p>` : ""}
      <div class="titulo-lista"><h2>${propio ? "Mis metas" : "Metas"} de ${d.ctx.nombreMes.toLowerCase()}</h2><span class="ritmo">ritmo esperado ${pct(d.ctx.ritmo)}</span></div>
      ${filas.some((x) => x.f.meta) ? "" : window.UI.nada("Todavía no hay metas publicadas para este mes.")}
      ${filas.map((x) => filaMeta(x, asesor, propio) + (x.l.id === base ? window.Innovacion.fila(asesor, propio) : "")).join("")}
      ${filas.some((x) => x.l.id === base) ? "" : window.Innovacion.fila(asesor, propio)}
      ${d.tieneFerreteria && propio ? `<a class="boton boton-ancho" href="#ferreteria">Ver mis metas de ferretería</a>` : ""}</div>`;
  }
  return { id: "inicio", titulo: "Inicio", icono: "inicio", visible: (u) => !!u.asesor || u.permisos.ver_equipo, pintar, resumen, deAsesor };
})();
