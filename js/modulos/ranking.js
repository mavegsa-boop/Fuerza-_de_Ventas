// Módulo Ranking: puestos y premios de las líneas con ranking (Gyplac, Multiplaca + Superboard, Klar y Volcán).
window.Ranking = (() => {
  const { esc, num, soles, fecha } = window.Formato;
  const { chips, premio, nada } = window.UI;
  const E = window.Estado;
  let linea = "";

  function pintar(c) {
    const lineas = E.datos.lineas.filter((l) => l.conRanking);
    const l = lineas.find((x) => x.id === linea) || lineas[0];
    if (!l) { c.innerHTML = nada("No hay productos con ranking."); return; }
    const equipo = E.puede("ver_equipo"), yo = E.datos.usuario.asesor;
    const todos = l.filas.filter((f) => f.puesto), filas = equipo ? E.filtrar(todos) : todos;
    const mio = todos.find((f) => f.asesor && f.asesor === yo);
    const primero = todos[0], detras = mio && todos.find((f) => f.puesto === mio.puesto + 1);
    const minimo = l.reglas.find((r) => r.tipo === "RANKING" && r.minimo);
    c.innerHTML = (equipo ? window.App.cabecera("Ranking", { filtros: "periodo local", exportar: true, presentar: true }) : "") + `<div class="angosto">
      ${equipo ? "" : `<header class="cabecera"><h1>Ranking</h1><span class="al-dia">Al ${fecha(E.datos.ctx.fechaDatos)}</span></header>`}
      ${chips("ranking-linea", lineas.map((x) => [x.id, x.nombre.split(" +")[0]]), l.id)}
      ${mio ? `<section class="destacado destacado-puesto"><div><span>Tu puesto</span><strong>${mio.puesto}.º</strong></div><p>${mio.puesto > 1 ? `A <b>${num(primero.venta - mio.venta)}</b> ${esc(l.unidad)} del 1.º<br>` : "Vas primero<br>"}${detras ? `Llevas <b>${num(mio.venta - detras.venta)}</b> al ${detras.puesto}.º` : ""}</p></section>` : ""}
      ${minimo ? `<p class="consejo">Para cobrar el premio: mínimo ${num(minimo.minimo)} ${esc(l.unidad)}${minimo.minimo_base ? ` y ${num(minimo.minimo_base)} de ${esc(minimo.nombreBase)}` : ""}.</p>` : ""}
      <ol class="puestos">${filas.map((f) => `<li class="${f === mio ? "yo" : ""}"><span class="puesto">${f.puesto}</span><span class="crece">${esc(f.nombre)}</span><span class="cantidad">${num(f.venta)}</span><span class="puesto-premio">${f.premioRanking ? premio(f.premioRanking, "gana") : ""}</span></li>`).join("")}</ol></div>`;
  }
  function exportar() {
    return { nombre: "Ranking", hojas: E.datos.lineas.filter((l) => l.conRanking).map((l) => ({ nombre: l.nombre, filas: [["Puesto", "Asesor", "Venta (" + l.unidad + ")", "Premio S/"], ...l.filas.filter((f) => f.puesto).map((f) => [f.puesto, f.nombre, f.venta, f.premioRanking || ""])] })) };
  }
  return { id: "ranking", titulo: "Ranking", icono: "ranking", visible: () => true, pintar, exportar, acciones: { "ranking-linea": (v) => { linea = v; window.App.pintar(); } } };
})();
