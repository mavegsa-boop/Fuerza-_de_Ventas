// Módulo Formato: números, fechas y textos seguros para HTML.
window.Formato = (() => {
  const MESES = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Setiembre", "Octubre", "Noviembre", "Diciembre"];
  const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ENTIDADES[c]);
  const num = (n, d = 1) => (n === null || n === undefined || n === "" ? "" : Number(n).toLocaleString("en-US", { maximumFractionDigits: d }));
  const soles = (n) => "S/ " + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n || 0) ? 0 : 2, maximumFractionDigits: 2 });
  // Redondea, pero 99.6 % no sale como 100 %: esa meta todavía no está lograda.
  const pct = (n) => (n === null || n === undefined ? "" : (n < 1 ? Math.min(99, Math.round(n * 100)) : Math.round(n * 100)) + "%");
  const fecha = (t) => (t ? t.slice(0, 10).split("-").reverse().join("/") : "");
  const sinTildes = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return { MESES, esc, num, soles, pct, fecha, sinTildes };
})();
