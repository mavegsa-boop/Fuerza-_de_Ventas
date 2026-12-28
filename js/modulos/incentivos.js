// Módulo Incentivos: lo que ya ganó y lo que le falta, de más cerca a más lejos.
window.Incentivos = (() => {
  const { esc, soles } = window.Formato;
  const { premio, nada } = window.UI;
  const E = window.Estado;

  const item = (i) => `<div class="item"><div><b>${esc(i.nombre)}, ${esc(i.concepto.charAt(0).toLowerCase() + i.concepto.slice(1))}</b><small>${esc(i.detalle)}</small></div>${i.logrado ? premio(i.premio, "lograda") : `<span class="pill pill-atrasado">${soles(i.premio)} por ganar</span>`}</div>`;

  // Líneas que ya no cuentan para incentivos (MPM y Fibatape en diciembre 2026).
  const FUERA = ["MPM", "FIBATAPE"];

  function pintar(c) {
    const d = E.datos, asesor = d.usuario.asesor;
    const lista = (d.incentivos[asesor] || []).filter((i) => !FUERA.includes(i.linea));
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
  return { id: "incentivos", titulo: "Incentivos", icono: "incentivos", visible: (u) => !!u.asesor, pintar, item };
})();
