// Módulo Proveedores: el avance de una línea. El equipo completo para la gerencia; Mi avance, Condiciones y Mis clientes para el asesor.
window.Proveedores = (() => {
  const { esc, num, soles, pct, fecha } = window.Formato;
  const { barra, estado, premio, card, tabla, chips, nada } = window.UI;
  const E = window.Estado;
  let pestana = "avance", clientes = {};

  const actual = () => window.App.sub() || "";
  const proyeccion = (v) => (E.datos.ctx.dia ? (v / E.datos.ctx.dia) * E.datos.ctx.diasMes : 0);
  const redondear = (n) => (n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n));

  // Las condiciones en palabras, desde las reglas del mes.
  function condiciones(l) {
    const u = l.unidad;
    const apoyo = (r) => (r.minimo ? `Mínimo ${num(r.minimo)} ${u}` : "Por mayor venta") + (r.base && r.minimo_base ? ` y ${num(r.minimo_base)} de ${r.nombreBase}` : "");
    return l.reglas.map((r) => {
      if (r.tipo === "INDIVIDUAL") return ["Meta individual", "Llegar a su meta", r.premio];
      if (r.tipo === "GRUPAL") return ["Meta grupal", l.equipo.meta ? `${num(l.equipo.meta)} ${u}, para todos` : "Para todos", r.premio];
      if (r.tipo === "RANKING") return [r.hasta && r.hasta !== r.desde ? `Ranking, puestos ${r.desde} a ${r.hasta}` : `Ranking, puesto ${r.desde}`, apoyo(r), r.premio];
      if (r.tipo === "CADA") return [r.desde === 1 ? "Por cada unidad" : `Por cada ${num(r.desde)} ${u}`, "Acumulado", r.premio];
      if (r.tipo === "BONO") return [r.detalle || "Bono", `Desde ${num(r.desde || 1)}`, r.premio];
      return [r.tipo, "", r.premio];
    });
  }
  const listaCondiciones = (l) => condiciones(l).map((c) => `<div class="item"><div><b>${esc(c[0])}</b><small>${esc(c[1])}</small></div>${premio(c[2], "ritmo")}</div>`).join("") || nada("Este mes no tiene premios publicados.");
  const productos = (l) => l.productos.map((p) => `<span title="${esc(p[1])}">${esc(p[0])}</span>`).join(", ");

  function vistaEquipo(c, l) {
    const { ctx } = E.datos, e = l.equipo, filas = E.filtrar(l.filas);
    const cols = [{ id: "nombre", titulo: "Asesor", clase: "crece", valor: (f) => f.nombre, html: (f) => `<a href="#proveedores/${l.id}/${encodeURIComponent(f.asesor)}">${esc(f.nombre)}</a>` },
      { id: "venta", titulo: "Venta", clase: "num", valor: (f) => f.venta, html: (f) => num(f.venta) }];
    if (l.conRanking) cols.unshift({ id: "puesto", titulo: "Puesto", clase: "n", valor: (f) => f.puesto });
    if (l.conMeta) cols.push(
      { id: "meta", titulo: "Meta", clase: "num", valor: (f) => f.meta, html: (f) => num(f.meta) },
      { id: "dif", titulo: "Diferencia", clase: "num", valor: (f) => (f.meta ? f.venta - f.meta : null), html: (f) => (f.meta ? num(f.venta - f.meta) : "") },
      { id: "avance", titulo: "Avance", valor: (f) => f.avance, html: (f) => (f.meta ? `<span class="celda-avance">${barra(f.avance, ctx.ritmo)}<span>${pct(f.avance)}</span></span>` : "") },
      { id: "estado", titulo: "Estado", valor: (f) => f.estado, html: (f) => estado(f.estado) });
    else cols.push({ id: "cierre", titulo: "A este ritmo cierra en", clase: "num", valor: (f) => redondear(proyeccion(f.venta)), html: (f) => num(redondear(proyeccion(f.venta))) });
    if (l.conRanking) cols.push({ id: "premio", titulo: "Premio ranking", clase: "num", valor: (f) => f.premioRanking, html: (f) => (f.premioRanking ? soles(f.premioRanking) : "") });
    c.innerHTML = window.App.cabecera(l.nombre, { filtros: "periodo local", exportar: true, presentar: true }) + selector(l) +
      `<div class="cards">${card("Venta del mes", num(e.venta, 0), l.unidad)}${e.meta ? card("Meta grupal", num(e.meta, 0), e.venta < e.meta ? "Faltan " + num(e.meta - e.venta, 0) : "Meta superada") + card("Avance", pct(e.avance), "Ritmo esperado " + pct(ctx.ritmo)) : ""}${ctx.cerrado ? "" : card("A este ritmo cierra en", num(redondear(proyeccion(e.venta)), 0), l.unidad)}</div>
      <div class="dos-columnas"><section>${tabla({ id: "prov", columnas: cols, filas, numerar: !l.conRanking })}</section>
      <aside><div class="titulo-lista"><h2>Condiciones de ${ctx.nombreMes.toLowerCase()}</h2></div>${listaCondiciones(l)}<h2 class="separado">Productos que suman</h2><p class="codigos">${productos(l)}</p></aside></div>`;
  }

  // En celular no hay barra lateral: la línea se elige con chips.
  const selector = (l) => `<div class="solo-celular">${chips("ir", E.datos.lineas.map((x) => ["proveedores/" + x.id, x.nombre]), "proveedores/" + l.id)}</div>`;

  function vistaAsesor(c, l, asesor) {
    const d = E.datos, f = l.filas.find((x) => x.asesor === asesor), ajeno = asesor !== d.usuario.asesor;
    if (!f) { c.innerHTML = nada("No hay datos de este asesor."); return; }
    const quedan = d.ctx.diasMes - d.ctx.dia;
    const mis = (d.incentivos[asesor] || []).filter((i) => i.linea === l.id);
    const vistas = {
      avance: () => `<p class="gris sin-margen">${esc(l.nombre)}, ${d.ctx.nombreMes.toLowerCase()}</p>
        <p class="cifra">${num(f.venta)} <small>${f.meta ? "de " + num(f.meta) + " " : ""}${esc(l.unidad)}</small></p>
        ${f.meta ? barra(f.avance, d.ctx.ritmo) + `<div class="fila-doble gris"><span>${pct(f.avance)} de la meta</span><span>Ritmo esperado ${pct(d.ctx.ritmo)}</span></div>` : ""}
        ${d.ctx.cerrado ? "" : `<div class="cards cards-dos">${f.meta && quedan ? card("Necesitas por día", num(Math.ceil(f.falta / quedan)), f.falta ? `Quedan ${quedan} días` : "Ya llegaste") : ""}${card("A este ritmo cierras en", num(redondear(proyeccion(f.venta))), l.unidad)}</div>`}
        <h2>Qué puedes ganar</h2>${mis.map(window.Incentivos.item).join("") || nada("Este mes no tiene premios publicados.")}`,
      condiciones: () => `<h2>Condiciones de ${d.ctx.nombreMes.toLowerCase()}</h2>${listaCondiciones(l)}<h2>Productos que suman</h2>${l.productos.map((p) => `<div class="item"><div><b>${esc(p[1] || "Código " + p[0])}</b><small>${esc(p[0])}</small></div></div>`).join("")}`,
      clientes: () => listaClientes(l, asesor)
    };
    c.innerHTML = `<div class="angosto"><header class="cabecera"><a class="boton-icono" href="#${ajeno ? "proveedores/" + l.id : "proveedores"}" aria-label="Volver">${window.Icono("atras")}</a><h1>${esc(l.nombre)}</h1><span class="empuja"></span>${estado(f.estado)}</header>
      ${ajeno ? `<p class="gris sin-margen">${esc(f.nombre)}</p>` : ""}
      ${chips("prov-pestana", [["avance", ajeno ? "Avance" : "Mi avance"], ["condiciones", "Condiciones"], ["clientes", ajeno ? "Clientes" : "Mis clientes"]], pestana)}${vistas[pestana]()}</div>`;
  }

  function listaClientes(l, asesor) {
    const k = [E.anio, E.mes, l.id, asesor].join("/");
    if (!clientes[k]) {
      clientes[k] = "cargando";
      window.Api.pedir("clientes", { anio: E.anio, mes: E.mes, linea: l.id, asesor }).then((r) => { clientes[k] = r.clientes; }, (e) => { delete clientes[k]; pestana = "avance"; window.UI.toast(e.message, true); }).finally(() => window.App.pintar());
    }
    if (clientes[k] === "cargando") return nada("Cargando clientes…");
    return clientes[k].map((x) => `<div class="item"><div><b>${esc(x.nombre)}</b><small>Última compra: ${fecha(x.fecha)}</small></div><span class="cantidad">${num(x.venta)} ${esc(l.unidad)}</span></div>`).join("") || nada("Todavía no hay ventas de esta línea este mes.");
  }

  function listaLineas(c) {
    const asesor = E.datos.usuario.asesor;
    c.innerHTML = `<div class="angosto"><header class="cabecera"><h1>Proveedores</h1><span class="al-dia">${E.datos.ctx.nombreMes} ${E.anio}</span></header>
      ${E.datos.lineas.map((l) => { const f = l.filas.find((x) => x.asesor === asesor); return `<a class="meta" href="#proveedores/${l.id}"><div class="fila-doble"><b>${esc(l.nombre)}</b>${f ? estado(f.estado) : ""}</div><div class="fila-doble gris"><span>${num(f?.venta || 0)} ${f?.meta ? "de " + num(f.meta) + " " : ""}${esc(l.unidad)}</span><span>${f?.puesto && l.conRanking ? "Puesto " + f.puesto : ""}</span></div></a>`; }).join("")}</div>`;
  }

  function pintar(c) {
    const equipo = E.puede("ver_equipo");
    const [id, otro] = [actual(), window.App.sub(2)];
    const l = E.linea(id);
    if (!equipo) return l ? vistaAsesor(c, l, E.datos.usuario.asesor) : listaLineas(c);
    const linea = l || E.datos.lineas[0];
    return otro ? vistaAsesor(c, linea, otro) : vistaEquipo(c, linea);
  }

  function exportar() {
    const l = E.linea(actual()) || E.datos.lineas[0];
    return { nombre: l.nombre, hojas: [{ nombre: l.nombre, filas: [["Puesto", "Asesor", "Local", "Venta (" + l.unidad + ")", "Meta", "Diferencia", "Avance", "Estado", "Premio ranking S/"],
      ...E.filtrar(l.filas).map((f) => [f.puesto, f.nombre, f.local, f.venta, f.meta, f.meta ? f.venta - f.meta : "", { pct: f.avance }, f.estado, f.premioRanking || ""])] }] };
  }
  return {
    id: "proveedores", titulo: "Proveedores", icono: "proveedores", visible: () => true, pintar, exportar,
    olvidar: () => { clientes = {}; },
    acciones: { "prov-pestana": (v) => { pestana = v; window.App.pintar(); } }
  };
})();
