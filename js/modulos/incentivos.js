// Módulo Incentivos: lo que ya ganó y lo que le falta, de más cerca a más lejos.
window.Incentivos = (() => {
  const { esc, soles, num } = window.Formato;
  const { premio, nada } = window.UI;
  const E = window.Estado;

  const item = (i) => `<div class="item"><div><b>${esc(i.nombre)}, ${esc(i.concepto.charAt(0).toLowerCase() + i.concepto.slice(1))}</b><small>${esc(i.detalle)}</small></div>${i.logrado ? premio(i.premio, "lograda") : `<span class="pill pill-atrasado">${soles(i.premio)} por ganar</span>`}</div>`;

  // Líneas que ya no cuentan para incentivos (MPM y Fibatape en diciembre 2026).
  const FUERA = ["MPM", "FIBATAPE"];

  // Lo que falta del ranking se mide contra el premio más alto (puesto 1), no contra el último puesto que paga.
  // Si ya gana un puesto menor, falta la diferencia con ese premio.
  function delAsesor(asesor) {
    return (E.datos.incentivos[asesor] || []).filter((i) => !FUERA.includes(i.linea)).flatMap((i) => {
      // Accesorios y metas ferreteras: falta hasta el rango más alto, no solo hasta el siguiente.
      if (!i.logrado && i.tope > i.premio) return [{ ...i, premio: i.tope, detalle: `${i.detalle}. El máximo es ${soles(i.maximo)}` }];
      if (!/^Ranking/.test(i.concepto)) return [i];
      const l = E.linea(i.linea), mejor = l && l.reglas.filter((r) => r.tipo === "RANKING").sort((a, b) => b.premio - a.premio || a.desde - b.desde)[0];
      if (!mejor) return [i];
      const hasta = mejor.hasta || mejor.desde, puestos = hasta > mejor.desde ? `los puestos ${mejor.desde} a ${hasta}` : `el puesto ${mejor.desde}`;
      if (!i.logrado) return [{ ...i, premio: mejor.premio, detalle: `${puestos.charAt(0).toUpperCase() + puestos.slice(1)} ${hasta > mejor.desde ? "ganan" : "gana"} ${soles(mejor.premio)}. ${i.detalle}` }];
      if (i.premio >= mejor.premio) return [i];
      const yo = l.filas.find((f) => f.asesor === asesor), otro = l.filas.find((f) => f.puesto === hasta);
      const detalle = yo && otro ? `Faltan ${num(Math.floor(otro.venta - yo.venta) + 1)} ${l.unidad} para el puesto ${hasta}, que gana ${soles(mejor.premio)}` : `${puestos} gana ${soles(mejor.premio)}`;
      return [i, { ...i, concepto: "Ranking, subir al puesto " + hasta, detalle, premio: mejor.premio - i.premio, logrado: false, cerca: 0.9 }];
    });
  }

  function pintar(c) {
    const d = E.datos, asesor = d.usuario.asesor;
    const lista = delAsesor(asesor);
    const ya = lista.filter((i) => i.logrado).sort((a, b) => b.premio - a.premio);
    const falta = lista.filter((i) => !i.logrado).sort((a, b) => a.cerca - b.cerca);
    const ganado = ya.reduce((s, i) => s + (i.premio || 0), 0), perdido = falta.reduce((s, i) => s + (i.premio || 0), 0);
    c.innerHTML = `<div class="angosto"><header class="cabecera"><h1>Mis incentivos</h1>
        <span class="total-ref"><small>Incentivo total (referencial)</small><b>${soles(ganado + perdido)}</b></span>
        <span class="al-dia">${d.ctx.nombreMes} ${d.ctx.anio}</span></header>
      <section class="destacado"><div class="dos-campos"><div><span>Mis incentivos</span><strong>${soles(ganado)}</strong></div>
        <div><span>Perdiste en comisión</span><strong class="rojo">${soles(perdido)}</strong></div></div></section>
      <h2>Ya lo tienes</h2>${ya.map(item).join("") || nada("Todavía no hay premios ganados este mes.")}
      <h2>Lo que falta</h2>${falta.map(item).join("") || nada("No queda nada pendiente.")}</div>`;
  }
  return { id: "incentivos", titulo: "Incentivos", icono: "incentivos", visible: (u) => !!u.asesor, pintar, item, delAsesor };
})();
