// Módulo Ranking: puestos y premios de las líneas con ranking (Gyplac, Multiplaca + Superboard, Klar y Volcán).
window.Ranking = (() => {
  const { esc, num, soles, fecha } = window.Formato;
  const { chips, premio, nada } = window.UI;
  const E = window.Estado;
  let linea = "";

  // Aviso verde cuando el equipo ya llegó a la meta grupal de la línea.
  function avisoGrupal(l) {
    const e = l.equipo, r = l.reglas.find((x) => x.tipo === "GRUPAL");
    if (!e.meta || e.venta < e.meta) return "";
    return `<p class="logro" role="status"><b>✓ ¡Alcanzaron la meta grupal!</b> El equipo lleva ${num(e.venta)} de ${num(e.meta)} ${esc(l.unidad)}.${r ? ` Son ${soles(r.premio)} para cada uno.` : ""}</p>`;
  }

  // Segunda condición del ranking que va en su propia columna, como la masilla en Volcán.
  function apoyoDe(l) {
    const r = l.reglas.find((x) => x.tipo === "RANKING" && x.base && x.minimo_base), a = r && (l.apoyos || []).find((x) => x.id === r.base);
    return a ? { ...a, minimo: r.minimo_base, titulo: a.id === "VOLCAN_MASILLA" ? "Masillas" : a.nombre } : null;
  }
  const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  function pintar(c) {
    const lineas = E.datos.lineas.filter((l) => l.conRanking);
    const l = lineas.find((x) => x.id === linea) || lineas[0];
    if (!l) { c.innerHTML = nada("No hay productos con ranking."); return; }
    const equipo = E.puede("ver_equipo"), yo = E.datos.usuario.asesor;
    const todos = l.filas.filter((f) => f.puesto), filas = equipo ? E.filtrar(todos) : todos;
    const mio = todos.find((f) => f.asesor && f.asesor === yo);
    const primero = todos[0], detras = mio && todos.find((f) => f.puesto === mio.puesto + 1);
    const minimo = l.reglas.find((r) => r.tipo === "RANKING" && r.minimo);
    // El servidor manda la masilla de todos solo a la gerencia; al asesor, solo la suya.
    const apoyo = apoyoDe(l), celda = (f) => (f.apoyos ? num(f.apoyos[apoyo.id] || 0) : "");
    // Cada asesor ve solo su propio premio; el de los demás, solo quien ve al equipo.
    // Totales de la tabla: venta, segunda condición y premios que se pagan.
    const suma = (x) => filas.reduce((s, f) => s + (x(f) || 0), 0);
    const total = `<li class="total"><span class="puesto"></span><span class="crece">Total (${filas.length} asesores)</span><span class="cantidad">${num(suma((f) => f.venta))}</span>${apoyo ? `<span class="puesto-apoyo">${num(suma((f) => f.apoyos?.[apoyo.id]))}</span>` : ""}<span class="puesto-premio">${soles(suma((f) => f.premioRanking))}</span></li>`;
    c.innerHTML = (equipo ? window.App.cabecera("Ranking", { filtros: "periodo local", exportar: true, presentar: true, botones: `<button type="button" class="boton" data-accion="pdf">Exportar PDF</button>` }) + `<div class="solo-impresion"><h1>Ranking · ${esc(l.nombre)} · ${esc(E.datos.ctx.nombreMes)} ${E.anio}</h1></div>` : "") + `<div class="angosto">
      ${equipo ? "" : `<header class="cabecera"><h1>Ranking</h1><span class="al-dia">${E.datos.ctx.fechaDatos ? "Al " + fecha(E.datos.ctx.fechaDatos) : "Sin ventas cargadas"}</span></header>`}
      ${chips("ranking-linea", lineas.map((x) => [x.id, x.nombre.split(" +")[0]]), l.id)}
      ${avisoGrupal(l)}
      ${mio ? `<section class="destacado destacado-puesto"><div><span>Tu puesto</span><strong>${mio.puesto}.º</strong></div><p>${mio.puesto > 1 ? `A <b>${num(primero.venta - mio.venta)}</b> ${esc(l.unidad)} del 1.º<br>` : "Vas primero<br>"}${detras ? `Llevas <b>${num(mio.venta - detras.venta)}</b> al ${detras.puesto}.º` : ""}${apoyo ? `<br>${esc(apoyo.titulo)}: <b>${celda(mio)}</b> de ${num(apoyo.minimo)}` : ""}</p></section>` : ""}
      ${minimo ? `<p class="consejo">Para cobrar el premio: mínimo ${num(minimo.minimo)} ${esc(l.unidad)}${minimo.minimo_base ? ` y ${num(minimo.minimo_base)} de ${esc(minimo.nombreBase)}` : ""}.</p>` : ""}
      ${apoyo ? `<div class="puestos-titulo"><span class="crece">Asesor</span><span class="cantidad">${esc(mayuscula(l.unidad))}</span><span class="puesto-apoyo">${esc(apoyo.titulo)}</span><span class="puesto-premio">Premio</span></div>` : ""}
      <ol class="puestos">${filas.map((f) => `<li class="${f === mio ? "yo" : ""}"><span class="puesto">${f.puesto}</span><span class="crece">${esc(f.nombre)}</span><span class="cantidad">${num(f.venta)}</span>${apoyo ? `<span class="puesto-apoyo">${celda(f)}</span>` : ""}<span class="puesto-premio">${f.premioRanking && (equipo || f === mio) ? premio(f.premioRanking, "gana") : ""}</span></li>`).join("")}${equipo ? total : ""}</ol></div>`;
  }
  function exportar() {
    return { nombre: "Ranking", hojas: E.datos.lineas.filter((l) => l.conRanking).map((l) => {
      const a = apoyoDe(l);
      const ps = l.filas.filter((f) => f.puesto), suma = (x) => ps.reduce((s, f) => s + (x(f) || 0), 0);
      const total = ["Total", ps.length + " asesores", suma((f) => f.venta), ...(a ? [suma((f) => f.apoyos?.[a.id])] : []), suma((f) => f.premioRanking)];
      return { nombre: l.nombre, filas: [["Puesto", "Asesor", "Venta (" + l.unidad + ")", ...(a ? [a.titulo] : []), "Premio S/"], ...ps.map((f) => [f.puesto, f.nombre, f.venta, ...(a ? [f.apoyos?.[a.id] ?? ""] : []), f.premioRanking || ""]), total] };
    }) };
  }
  return { id: "ranking", titulo: "Ranking", icono: "ranking", visible: () => true, pintar, exportar, acciones: { "ranking-linea": (v) => { linea = v; window.App.pintar(); } } };
})();
