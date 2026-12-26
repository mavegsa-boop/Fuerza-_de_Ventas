// Módulo Ferretería: accesorios (mensual) y metas ferreteras (bimestral) de Johana y Manuel.
window.Ferreteria = (() => {
  const { esc, num, soles, pct, fecha, MESES } = window.Formato;
  const { barra, llegaste, chips, nada, filtro, esperar } = window.UI;
  const E = window.Estado;
  let d = null, clave = "", pestana = "accesorios", quien = "";

  const cargar = async () => { d = await window.Api.pedir("ferreteria", { anio: E.anio, mes: E.mes }); clave = E.anio + "-" + E.mes; };
  const visibles = () => d.responsables.filter((r) => (!quien || r.asesor === quien) && r[pestana].length);
  const total = (lista) => lista.reduce((s, x) => s + x.premio, 0);

  function accesorios(r) {
    const n = Math.max(0, ...r.accesorios.map((f) => f.rangos.length));
    return `<section class="responsable"><div class="titulo-lista"><h2>${esc(r.nombre)}</h2><span>Incentivo de ${d.ctx.nombreMes.toLowerCase()}: <b>${soles(total(r.accesorios))}</b></span></div>
      <div class="tabla-marco"><table class="tabla"><thead><tr><th class="crece">Accesorio</th><th>Medida</th><th class="num">Avance</th>${Array.from({ length: n }, (_, i) => `<th>Rango ${i + 1}</th>`).join("")}<th class="num">Premio</th></tr></thead><tbody>
      ${r.accesorios.map((f) => `<tr><td class="crece">${esc(f.nombre)}</td><td class="gris">${esc(f.unidad)}</td><td class="num"><b>${num(f.valor)}</b></td>
        ${f.cada ? `<td colspan="${n || 1}" class="gris">${soles(f.cada.premio)} por unidad</td>` : f.rangos.map((x) => `<td class="rango"><small>${num(x.desde)} = ${soles(x.premio)}</small>${llegaste(x.texto)}</td>`).join("") + "<td></td>".repeat(n - f.rangos.length)}
        <td class="num"><b>${f.premio ? soles(f.premio) : ""}</b></td></tr>`).join("")}</tbody></table></div></section>`;
  }

  function ferreteras(r) {
    const mes = (m) => (m.meta ? `<td class="num">${num(m.meta)}</td><td class="num"><b>${num(m.venta)}</b></td><td><span class="celda-avance">${barra(m.avance)}<span>${pct(m.avance)}</span></span></td><td class="rango">${m.tramos.map((t) => `<div><small>${Math.round(t.porcentaje * 100)}% = ${soles(t.premio)}</small>${llegaste(t.texto)}</div>`).join("")}</td><td class="num">${m.premio ? soles(m.premio) : ""}</td>`
      : `<td class="gris">Sin meta</td><td class="num">${num(m.venta)}</td><td></td><td></td><td></td>`);
    const [a, b] = r.ferreteras[0].meses;
    return `<section class="responsable"><div class="titulo-lista"><h2>${esc(r.nombre)}</h2><span>Incentivo del bimestre a la fecha: <b>${soles(total(r.ferreteras))}</b></span></div>
      <div class="tabla-marco"><table class="tabla tabla-bimestre"><thead><tr><th rowspan="2" class="crece">Producto</th><th rowspan="2">Medida</th><th colspan="5">${a.nombreMes}</th><th colspan="5">${b.nombreMes}</th><th rowspan="2" class="num">Bimestre</th></tr>
      <tr>${'<th class="num">Meta</th><th class="num">Venta</th><th>Avance</th><th>Tramos</th><th class="num">Premio</th>'.repeat(2)}</tr></thead><tbody>
      ${r.ferreteras.map((f) => `<tr><td class="crece">${esc(f.nombre)}</td><td class="gris">${esc(f.unidad)}</td>${f.meses.map(mes).join("")}<td class="num"><b>${soles(f.premio)}</b></td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Total</td><td></td>${r.ferreteras[0].meses.map((_, i) => `<td colspan="4"></td><td class="num">${soles(r.ferreteras.reduce((s, f) => s + f.meses[i].premio, 0))}</td>`).join("")}<td class="num">${soles(total(r.ferreteras))}</td></tr></tfoot></table></div></section>`;
  }

  // En celular, tarjetas en lugar de tablas anchas.
  function movil(r) {
    const lista = pestana === "accesorios"
      ? r.accesorios.map((f) => `<div class="meta"><div class="fila-doble"><b>${esc(f.nombre)}</b>${f.premio ? window.UI.premio(f.premio, "lograda") : ""}</div><div class="fila-doble gris"><span>${num(f.valor)} ${esc(f.unidad)}</span><span>${f.cada ? soles(f.cada.premio) + " por unidad" : f.siguiente ? `Faltan ${num(f.siguiente.falta)} para ${soles(f.siguiente.premio)}` : "Rango más alto"}</span></div>
          ${f.rangos.length ? `<div class="rangos-movil">${f.rangos.map((x) => `<span class="${x.llego ? "llegaste" : ""}">${num(x.desde)}<br>${soles(x.premio)}</span>`).join("")}</div>` : ""}</div>`)
      : r.ferreteras.flatMap((f) => f.meses.map((m) => `<div class="meta"><div class="fila-doble"><b>${esc(f.nombre)}, ${m.nombreMes.toLowerCase()}</b><span>${pct(m.avance)}</span></div>${barra(m.avance)}<div class="fila-doble gris"><span>${num(m.venta)} de ${num(m.meta) || "sin meta"} ${esc(f.unidad)}</span></div>
          ${m.tramos.filter((t) => t.texto).map((t) => `<div class="fila-doble"><span>${Math.round(t.porcentaje * 100)}% = ${soles(t.premio)}</span>${llegaste(t.texto)}</div>`).join("")}</div>`));
    return `<section class="angosto"><div class="titulo-lista"><h2>${esc(r.nombre)}</h2><b>${soles(total(r[pestana]))}</b></div>${lista.join("")}</section>`;
  }

  function pintar(c) {
    const bim = Math.ceil(E.mes / 2);
    if (!d || clave !== E.anio + "-" + E.mes) {
      c.innerHTML = window.App.cabecera("Ferretería") + nada("Cargando…");
      cargar().then(() => window.App.pintar(), (e) => { c.innerHTML = window.App.cabecera("Ferretería") + nada(e.message); });
      return;
    }
    const equipo = E.puede("ver_equipo"), acc = pestana === "accesorios";
    const bimestres = [...new Set(E.datos.periodos.concat([[E.anio, E.mes]]).filter((p) => p[0] === E.anio).map((p) => Math.ceil(p[1] / 2)))].sort((a, b) => a - b);
    const filtros = (acc ? window.UI.filtrosPeriodo(E.anio, E.mes) : filtro("anio", "Año", E.anio, [...new Set(E.datos.periodos.map((p) => p[0]).concat(E.anio))].map((a) => [a, a])) + filtro("bimestre", "Bimestre", bim, bimestres.map((b) => [b, `${b} (${MESES[b * 2 - 1].slice(0, 3).toLowerCase()}. y ${MESES[b * 2].slice(0, 3).toLowerCase()}.)`])))
      + (equipo ? filtro("ferre-quien", "Asesor", quien, [["", "Todos"], ...d.responsables.map((r) => [r.asesor, r.nombre])]) : "");
    const botones = E.puede("exportar") ? `<button type="button" class="boton" data-accion="exportar">Exportar Excel</button><button type="button" class="boton boton-azul" data-accion="imprimir">Exportar PDF</button>` : "";
    const lista = visibles();
    const encabezado = `<div class="solo-impresion"><h1>Ferretería · ${acc ? "Accesorios" : "Metas ferreteras"} · ${acc ? d.ctx.nombreMes + " " + E.anio : "Bimestre " + d.bimestre + " " + E.anio}</h1></div>`;
    c.innerHTML = window.App.cabecera("Ferretería", { botones }) + encabezado + `<div class="filtros">${filtros}<span class="empuja"></span><span class="al-dia">Datos al ${fecha(d.ctx.fechaDatos)}</span></div>
      ${chips("ferre-pestana", [["accesorios", "Accesorios (mensual)"], ["ferreteras", "Metas ferreteras (bimestral)"]], pestana)}
      ${lista.map((r) => (window.UI.esCelular() ? movil(r) : acc ? accesorios(r) : ferreteras(r))).join("") || nada(acc ? "No hay accesorios asignados." : "No tienes metas ferreteras asignadas.")}`;
  }

  function exportar() {
    const acc = [["Asesor", "Accesorio", "Medida", "Avance", ...[1, 2, 3, 4, 5].flatMap((i) => ["Rango " + i, "S/ " + i, "Estado " + i]), "Premio S/"]];
    const fer = [["Asesor", "Producto", "Medida", "Mes", "Meta", "Venta", "Avance", "Tramo", "Premio del tramo S/", "Estado", "Premio ganado S/"]];
    d.responsables.filter((r) => !quien || r.asesor === quien).forEach((r) => {
      r.accesorios.forEach((f) => acc.push([r.nombre, f.nombre, f.unidad, f.valor, ...[0, 1, 2, 3, 4].flatMap((i) => (f.rangos[i] ? [f.rangos[i].desde, f.rangos[i].premio, f.rangos[i].texto] : ["", "", ""])), f.premio]));
      r.ferreteras.forEach((f) => f.meses.forEach((m) => m.tramos.forEach((t) => fer.push([r.nombre, f.nombre, f.unidad, m.nombreMes, m.meta, m.venta, { pct: m.avance }, { pct: t.porcentaje }, t.premio, t.texto, t.llego && t.premio === m.premio ? m.premio : 0]))));
    });
    return { nombre: "Ferretería", hojas: [{ nombre: "Accesorios " + d.ctx.nombreMes, filas: acc }, { nombre: "Metas ferreteras B" + d.bimestre, filas: fer }] };
  }
  return {
    id: "ferreteria", titulo: "Ferretería", icono: "ferreteria", visible: () => E.datos.tieneFerreteria, pintar, exportar,
    olvidar: () => { d = null; },
    filtros: {
      bimestre: (v) => { const p = E.datos.periodos.filter((x) => x[0] === E.anio && Math.ceil(x[1] / 2) === Number(v)).map((x) => x[1]); return window.App.cambiarMes(E.anio, Math.max(...p, v * 2 - 1)); },
      "ferre-quien": (v) => { quien = v; window.App.pintar(); }
    },
    acciones: { "ferre-pestana": (v) => { pestana = v; window.App.pintar(); }, imprimir: () => window.Pdf.abrir({ titulo: "Ferretería", periodo: d.ctx.nombreMes + " " + E.anio, hojas: exportar().hojas }).then((ok) => { if (!ok) window.UI.toast("Permite las ventanas emergentes para abrir el PDF.", true); }) }
  };
})();
