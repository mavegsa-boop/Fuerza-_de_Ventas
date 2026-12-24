// Módulo Excel: arma un .xlsx real en el navegador, sin librerías. Las celdas LLEGASTE salen en verde.
window.Excel = (() => {
  const enc = new TextEncoder();
  const x = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (b) => { let c = -1; for (const v of b) c = TABLA[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const col = (n) => { let s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

  // ZIP sin compresión.
  function zip(archivos) {
    const partes = [], indice = [];
    let pos = 0;
    for (const [nombre, texto] of archivos) {
      const n = enc.encode(nombre), d = enc.encode(texto), c = crc(d);
      const cab = (firma, extra) => {
        const v = new DataView(new ArrayBuffer(firma === 0x04034b50 ? 30 : 46));
        let o = 0;
        const p2 = (k) => { v.setUint16(o, k, true); o += 2; }, p4 = (k) => { v.setUint32(o, k, true); o += 4; };
        p4(firma);
        if (extra) p2(20);
        p2(20); p2(0x0800); p2(0); p2(0); p2(0x21); p4(c); p4(d.length); p4(d.length); p2(n.length); p2(0);
        if (extra) { p2(0); p2(0); p2(0); p4(0); p4(pos); }
        return new Uint8Array(v.buffer);
      };
      indice.push(cab(0x02014b50, true), n);
      partes.push(cab(0x04034b50), n, d);
      pos += 30 + n.length + d.length;
    }
    const tam = indice.reduce((s, b) => s + b.length, 0);
    const f = new DataView(new ArrayBuffer(22));
    f.setUint32(0, 0x06054b50, true); f.setUint16(8, archivos.length, true); f.setUint16(10, archivos.length, true);
    f.setUint32(12, tam, true); f.setUint32(16, pos, true);
    return new Blob([...partes, ...indice, new Uint8Array(f.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  // Estilos: 0 normal, 1 encabezado, 2 porcentaje, 3 LLEGASTE, 4 número.
  const ESTILOS = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.##"/></numFmts><fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF1A7F3C"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF00619F"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFB6D7A8"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="9" applyNumberFormat="1"/><xf fontId="2" fillId="3" applyFont="1" applyFill="1"/><xf numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  function hoja(filas) {
    const anchos = [];
    const cuerpo = filas.map((f, i) => `<row r="${i + 1}">${f.map((v, j) => {
      if (v === null || v === undefined || v === "") return "";
      const pct = typeof v === "object";
      const val = pct ? v.pct : v;
      if (val === null || val === undefined) return "";
      anchos[j] = Math.min(60, Math.max(anchos[j] || 10, String(val).length + 2));
      const r = `r="${col(j)}${i + 1}"`;
      if (typeof val === "number") return `<c ${r} s="${pct ? 2 : Number.isInteger(val) ? 4 : 0}"><v>${val}</v></c>`;
      return `<c ${r} t="inlineStr" s="${i === 0 ? 1 : val === "LLEGASTE" ? 3 : 0}"><is><t xml:space="preserve">${x(val)}</t></is></c>`;
    }).join("")}</row>`).join("");
    const cols = Array.from(anchos, (w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w || 10}" customWidth="1"/>`).join("");
    return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols ? `<cols>${cols}</cols>` : ""}<sheetData>${cuerpo}</sheetData></worksheet>`;
  }

  // hojas: [{ nombre, filas: [[...]] }]. La primera fila es el encabezado. Un porcentaje se pasa como { pct: 0.57 }.
  function crear(hojas) {
    const NS = "http://schemas.openxmlformats.org";
    const x0 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zip([
      ["[Content_Types].xml", `${x0}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", `${x0}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${x0}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>${hojas.map((h, i) => `<sheet name="${x(h.nombre.replace(/[\\/?*[\]:]/g, " ").slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${x0}<Relationships xmlns="${NS}/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${hojas.length + 1}" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", x0 + ESTILOS],
      ...hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, x0 + hoja(h.filas)])
    ]);
  }

  function descargar(nombre, hojas) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(crear(hojas));
    a.download = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "") + ".xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  return { crear, descargar };
})();
