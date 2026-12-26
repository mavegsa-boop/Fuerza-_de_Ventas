// Módulo Innovación: placas ER y Madera por separado, para la vista del asesor.
// No es una línea con meta: el servidor la manda como apoyo del bono de Multiplaca + Superboard, así que el premio es uno solo.
window.Innovacion = (() => {
  const ID = "INNOVACION", NOMBRE = "Innovación", DETALLE = "Placas ER y Madera";
  const { esc, num, soles } = window.Formato;
  const { premio, nada } = window.UI;
  const E = window.Estado;

  // null si el mes no tiene el bono o si el servidor todavía no manda el detalle.
  function datos(asesor) {
    const linea = E.datos.lineas.find((l) => (l.apoyos || []).some((a) => a.id === ID));
    const f = linea?.filas.find((x) => x.asesor === asesor);
    if (!f) return null;
    const apoyo = linea.apoyos.find((a) => a.id === ID), regla = linea.reglas.find((r) => r.tipo === "BONO" && r.base === ID);
    const venta = f.apoyos?.[ID] || 0, minimo = regla?.desde || 1;
    return { linea, nombre: f.nombre, venta, minimo, premio: regla?.premio || 0, logrado: venta >= minimo, unidad: apoyo.unidad, productos: apoyo.productos };
  }
  const pastilla = (x) => (!x.premio ? "" : x.logrado ? premio(x.premio, "lograda") : `<span class="pill pill-atrasado">${soles(x.premio)} por ganar</span>`);
  const falta = (x) => (!x.premio ? "" : x.logrado ? "Bono logrado" : `Vende ${num(x.minimo - x.venta)} para el bono`);

  // Fila para las listas de Inicio y Proveedores.
  function fila(asesor, propio = true) {
    const x = datos(asesor);
    return x ? `<a class="meta" href="#proveedores/${ID}${propio ? "" : "/" + encodeURIComponent(asesor)}"><div class="fila-doble"><b>${NOMBRE}</b>${pastilla(x)}</div>
      <div class="fila-doble gris"><span>${DETALLE}: ${num(x.venta)} ${esc(x.unidad)}</span><span>${falta(x)}</span></div></a>` : "";
  }

  function pintar(c, asesor) {
    const x = datos(asesor), ajeno = asesor !== E.datos.usuario.asesor;
    c.innerHTML = `<div class="angosto"><header class="cabecera"><a class="boton-icono" href="#${ajeno ? "inicio/" + encodeURIComponent(asesor) : "proveedores"}" aria-label="Volver">${window.Icono("atras")}</a><h1>${NOMBRE}</h1><span class="empuja"></span>${x ? pastilla(x) : ""}</header>
      ${!x ? nada("Este mes no hay datos de Innovación.") : `${ajeno ? `<p class="gris sin-margen">${esc(x.nombre)}</p>` : ""}
      <p class="gris sin-margen">${DETALLE}, ${E.datos.ctx.nombreMes.toLowerCase()}</p>
      <p class="cifra">${num(x.venta)} <small>${esc(x.unidad)}</small></p>
      ${x.premio ? `<p class="consejo">${x.logrado ? `<b>Ya ganaste ${soles(x.premio)}.</b>` : `<b>${falta(x)}</b> de ${soles(x.premio)}.`} Es el mismo bono que ves en ${esc(x.linea.nombre)} y se paga una sola vez.</p>` : ""}
      <h2>Productos que suman</h2>${x.productos.map((p) => `<div class="item"><div><b>${esc(p[1] || "Código " + p[0])}</b><small>${esc(p[0])}</small></div></div>`).join("")}`}</div>`;
  }
  return { ID, NOMBRE, datos, fila, pintar };
})();
