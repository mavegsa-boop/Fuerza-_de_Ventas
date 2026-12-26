/**
 * Pdf: llena la plantilla plantillas/reporte.html con los datos de la pantalla (mismo formato que Excel)
 * y abre la impresión del navegador, que guarda como PDF. Colores y logo de Mavegsa.
 */
window.Pdf = (() => {
  const x = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
  let plantilla = null;
  const cargar = async () => plantilla || (plantilla = await (await fetch("plantillas/reporte.html")).text());

  // Un total es una fila cuya primera celda empieza con "Total".
  const esTotal = (fila) => /^total/i.test(String(fila[0] ?? "").trim());
  const moneda = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", minimumFractionDigits: 2 });
  const celda = (c, esMoneda) => {
    if (c && typeof c === "object" && "pct" in c) return { txt: Math.round(c.pct * 100) + " %", num: true };
    if (typeof c === "number" && esMoneda) return { txt: moneda.format(c), num: true };
    if (typeof c === "number") return { txt: nf.format(c), num: true };
    return { txt: x(c), num: false };
  };

  function seccion(h) {
    const [cab, ...cuerpo] = h.filas;
    // Las columnas de premio (S/) van en formato moneda.
    const esMon = cab.map((c) => /S\/|premio/i.test(String(c)));
    const cabecera = `<tr>${cab.map((c, i) => `<th class="${i > 0 && typeof cuerpo[0]?.[i] !== "string" ? "num" : ""}">${x(c)}</th>`).join("")}</tr>`;
    const filas = cuerpo.map((f) => `<tr class="${esTotal(f) ? "total" : ""}">${f.map((c, i) => { const v = celda(c, esMon[i]); return `<td class="${v.num ? "num" : ""}">${v.txt}</td>`; }).join("")}</tr>`).join("");
    return `<section><h2>${x(h.nombre)}</h2><table><thead>${cabecera}</thead><tbody>${filas}</tbody></table></section>`;
  }

  /** Abre la impresión con las hojas { nombre, filas } ya armadas por cada módulo. */
  async function abrir({ titulo, periodo, hojas }) {
    // La ventana se abre antes de cargar la plantilla: si no, el navegador la bloquea.
    const w = window.open("", "_blank");
    if (!w) return false;
    w.document.write("<p style='font:14px Arial'>Preparando el PDF…</p>");
    const html = (await cargar())
      .replaceAll("{{titulo}}", () => x(titulo))
      .replaceAll("{{periodo}}", () => x(periodo))
      .replaceAll("{{secciones}}", () => hojas.map(seccion).join(""));
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
    return true;
  }

  return { abrir };
})();
