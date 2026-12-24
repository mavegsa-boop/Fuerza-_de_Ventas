// Módulo Incentivos: lo que ya ganó y lo que le falta, de más cerca a más lejos.
window.Incentivos = (() => {
  const { esc, soles } = window.Formato;
  const { premio, nada } = window.UI;
  const E = window.Estado;

  const item = (i) => `<div class="item"><div><b>${esc(i.nombre)}, ${esc(i.concepto.charAt(0).toLowerCase() + i.concepto.slice(1))}</b><small>${esc(i.detalle)}</small></div>${i.logrado ? premio(i.premio, "lograda") : `<span class="pill pill-atrasado">${soles(i.premio)} por ganar</span>`}</div>`;

  function pintar(c) {
    const d = E.datos, asesor = d.usuario.asesor, lista = d.incentivos[asesor] || [];
    const ya = lista.filter((i) => i.logrado).sort((a, b) => b.premio - a.premio);
    const falta = lista.filter((i) => !i.logrado).sort((a, b) => a.cerca - b.cerca);
    c.innerHTML = `<div class="angosto"><header class="cabecera"><h1>Mis incentivos</h1><span class="al-dia">${d.ctx.nombreMes} ${d.ctx.anio}</span></header>
      ${window.Inicio.resumen(asesor, d.ctx.cerrado ? "Ganaste en el mes" : "Si el mes cerrara hoy")}
      <h2>Ya lo tienes</h2>${ya.map(item).join("") || nada("Todavía no hay premios ganados este mes.")}
      <h2>Lo que falta</h2>${falta.map(item).join("") || nada("No queda nada pendiente.")}</div>`;
  }
  return { id: "incentivos", titulo: "Incentivos", icono: "incentivos", visible: (u) => !!u.asesor, pintar, item };
})();
