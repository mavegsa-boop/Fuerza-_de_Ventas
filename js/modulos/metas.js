// Módulo Metas (solo SuperAdmin): metas por asesor, metas ferreteras y rangos de accesorios.
window.Metas = (() => {
  const { esc, num, soles, fecha, pct } = window.Formato;
  const { $, toast, esperar, dialogo, chips, nada } = window.UI;
  const E = window.Estado;
  let d = null, periodo = null, pestana = "asesores", linea = "", local = "";
  let cambios = {}, reglas = {}; // Lo escrito y aún no guardado: metas por "linea/asesor" y reglas por "linea/asesor".

  const clave = (l, a) => l + "/" + a;
  const celda = (l, a) => d.celdas[l]?.[a] || { meta: null, borrador: null };
  const guardada = (l, a) => { const c = celda(l, a); return c.borrador ?? c.meta; };
  const valor = (l, a) => (clave(l, a) in cambios ? cambios[clave(l, a)] : guardada(l, a));
  const corto = (n) => n.slice(0, 3).toLowerCase() + ".";
  const sinGuardar = () => Object.keys(cambios).length + Object.keys(reglas).length;
  const listaReglas = () => (pestana === "accesorios" ? d.accesorios : pestana === "ferreteras" ? d.ferreteras : d.premios);

  async function cargar(anio, mes) {
    d = await window.Api.pedir("metasLeer", { anio, mes });
    periodo = { anio: d.anio, mes: d.mes };
    cambios = {};
    reglas = {};
  }
  const descartar = () => !sinGuardar() || confirm("Hay cambios sin guardar en esta página. ¿Descartarlos?");

  const entrada = (l, a, nombre) => {
    const v = valor(l, a), c = celda(l, a);
    const cambio = (clave(l, a) in cambios) || (c.borrador !== null && c.borrador !== c.meta);
    return `<input class="celda${cambio ? " cambiada" : ""}" inputmode="decimal" data-meta="${esc(clave(l, a))}" value="${v === null || v === "" ? "" : num(v, 2)}" aria-label="Meta de ${esc(nombre)}">`;
  };

  function tablaAsesores() {
    const lineas = d.lineas.filter((l) => l.conMeta), ant = d.anterior;
    if (!lineas.some((l) => l.id === linea)) linea = d.lineas[0].id;
    const asesores = d.asesores.filter((a) => !local || a.local === local);
    const suma = (l, f) => asesores.reduce((s, a) => s + (Number(f(l.id, a.asesor)) || 0), 0);
    return `<div class="tabla-marco"><table class="tabla tabla-metas"><thead>
      <tr><th rowspan="2" class="n">#</th><th rowspan="2" class="crece fija">Asesor</th>${lineas.map((l) => `<th colspan="3"><button type="button" data-accion="metas-linea" data-valor="${l.id}">${esc(l.nombre)}</button></th>`).join("")}</tr>
      <tr>${lineas.map(() => `<th class="num">Venta ${corto(ant.nombreMes)}</th><th class="num" title="Promedio de los meses con ventas de este año">Prom. mensual</th><th class="num">Meta ${corto(d.nombreMes)}</th>`).join("")}</tr></thead><tbody>
      ${asesores.map((a, i) => `<tr><td class="n">${i + 1}</td><td class="crece fija">${esc(a.nombre)}</td>${lineas.map((l) => `<td class="num gris">${num(d.ventas[l.id]?.[a.asesor] || 0, 0)}</td><td class="num gris">${num(d.promedios?.[l.id]?.[a.asesor] || 0, 0)}</td><td class="num">${entrada(l.id, a.asesor, a.nombre + ", " + l.nombre)}</td>`).join("")}</tr>`).join("")}</tbody>
      <tfoot><tr><td></td><td class="fija">Suma</td>${lineas.map((l) => `<td class="num">${num(suma(l, (x, a) => d.ventas[x]?.[a]), 0)}</td><td class="num">${num(suma(l, (x, a) => d.promedios?.[x]?.[a]), 0)}</td><td class="num">${num(suma(l, valor), 0)}</td>`).join("")}</tr>
      <tr><td></td><td class="fija">Meta grupal</td>${lineas.map((l) => `<td></td><td></td><td class="num">${entrada(l.id, "GRUPAL", "equipo, " + l.nombre)}</td>`).join("")}</tr></tfoot></table></div>
      <p class="gris nota">Sin meta grupal escrita, se usa la suma. Puedes pegar una columna copiada de Excel.</p>`;
  }

  const reglasDe = (r) => reglas[clave(r.linea, r.asesor)] || r.reglas;
  const heredado = (r) => (r.de && (r.de.anio !== d.anio || r.de.mes !== d.mes) ? `<small class="gris">Vienen de ${window.Formato.MESES[r.de.mes].toLowerCase()} ${r.de.anio}. Al guardar quedan propios de ${d.nombreMes.toLowerCase()}.</small>` : "");
  const campo = (r, i, k, etiqueta, factor = 1) => `<input class="celda${reglas[clave(r.linea, r.asesor)] ? " cambiada" : ""}" inputmode="decimal" data-regla="${esc(clave(r.linea, r.asesor))}|${i}|${k}|${factor}" value="${reglasDe(r)[i][k] ? num(reglasDe(r)[i][k] * factor, 2) : ""}" aria-label="${esc(etiqueta)}">`;

  const NOMBRES = { INDIVIDUAL: "Meta individual", GRUPAL: "Meta grupal", RANKING: "Ranking", CADA: "Por cada", BONO: "Bono" };
  function premios() {
    const r = d.premios.find((x) => x.linea === linea);
    const titulo = (x) => (x.tipo === "RANKING" ? "Ranking, puesto" + (x.hasta > x.desde ? `s ${x.desde} a ${x.hasta}` : " " + x.desde) + (x.minimo ? ` (mín. ${num(x.minimo)})` : "") : x.tipo === "CADA" ? `Por cada ${num(x.desde)} ${r.unidad}` : x.tipo === "BONO" ? x.detalle || "Bono " + x.nombreBase : NOMBRES[x.tipo] || x.tipo);
    return `<div class="titulo-lista"><h2>Premios y condiciones</h2></div>
      ${window.UI.filtro("metas-linea", "Producto", linea, d.lineas.map((l) => [l.id, l.nombre]))}
      <table class="tabla tabla-premios"><thead><tr><th class="crece">Condición</th><th class="num">Premio S/</th><th></th></tr></thead><tbody>
      ${reglasDe(r).map((x, i) => `<tr><td class="crece">${esc(titulo(x))}</td><td class="num">${campo(r, i, "premio", titulo(x))}</td><td><button type="button" class="boton-icono" data-accion="metas-quitar" data-valor="${i}" aria-label="Quitar ${esc(titulo(x))}">${window.Icono("cerrar")}</button></td></tr>`).join("") || `<tr><td colspan="3" class="vacio">Sin premios.</td></tr>`}</tbody></table>
      <button type="button" class="enlace" data-accion="metas-agregar">+ Agregar condición</button><br>${heredado(r)}`;
  }

  const historial = () => `<h2 class="separado">Historial de cambios</h2>${d.historial.slice(0, 12).map((h) => `<div class="item item-historial"><div><b>${esc(h.registro)}</b><small>${esc(h.usuario)}, ${fecha(h.fecha)}</small></div><span>${esc(h.antes || "Sin meta")} → ${esc(h.despues)}</span></div>`).join("") || nada("Todavía no hay cambios.")}`;

  function tablaFerreteras() {
    const n = Math.max(1, ...d.ferreteras.map((r) => reglasDe(r).length));
    return `<div class="tabla-marco"><table class="tabla tabla-metas"><thead><tr><th class="crece">Producto</th><th>Responsable</th><th>Medida</th><th class="num">Venta ${corto(d.anterior.nombreMes)}</th><th class="num">Meta ${corto(d.nombreMes)}</th>${Array.from({ length: n }, (_, i) => `<th class="num">Tramo ${i + 1}, % de meta</th><th class="num">Premio S/</th>`).join("")}</tr></thead><tbody>
      ${d.ferreteras.map((r) => `<tr><td class="crece">${esc(r.nombre)}</td><td>${esc(r.nombreAsesor)}</td><td class="gris">${esc(r.unidad)}</td><td class="num gris">${num(r.venta)}</td><td class="num">${entrada(r.linea, r.asesor, r.nombre)}</td>
        ${Array.from({ length: n }, (_, i) => (reglasDe(r)[i] ? `<td class="num">${campo(r, i, "desde", r.nombre + ", porcentaje", 100)}</td><td class="num">${campo(r, i, "premio", r.nombre + ", premio")}</td>` : "<td></td><td></td>")).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="gris nota">Cada mes tiene su meta y su pago. El bimestre suma los dos meses.</p>`;
  }

  function tablaAccesorios() {
    const grupos = [...new Set(d.accesorios.map((r) => r.asesor))];
    return grupos.map((g) => {
      const lista = d.accesorios.filter((r) => r.asesor === g), n = Math.max(...lista.map((r) => reglasDe(r).length));
      return `<h2>${esc(lista[0].nombreAsesor)}</h2><div class="tabla-marco"><table class="tabla tabla-metas"><thead><tr><th class="crece">Accesorio</th><th>Medida</th><th class="num">Venta ${corto(d.anterior.nombreMes)}</th>${Array.from({ length: n }, (_, i) => `<th class="num">Rango ${i + 1}</th><th class="num">S/</th>`).join("")}</tr></thead><tbody>
        ${lista.map((r) => `<tr><td class="crece">${esc(r.nombre)}</td><td class="gris">${esc(r.unidad)}</td><td class="num gris">${num(r.venta)}</td>${Array.from({ length: n }, (_, i) => (reglasDe(r)[i] ? `<td class="num">${campo(r, i, "desde", r.nombre + ", cantidad " + (i + 1))}</td><td class="num angosta">${campo(r, i, "premio", r.nombre + ", premio " + (i + 1))}</td>` : "<td></td><td></td>")).join("")}</tr>`).join("")}</tbody></table></div>`;
    }).join("") + `<p class="gris nota">Los accesorios son mensuales. Paga solo el rango más alto alcanzado; Quiadsa paga por unidad.</p>`;
  }

  function pintar(c) {
    if (!d) {
      c.innerHTML = window.App.cabecera("Metas") + nada("Cargando metas…");
      cargar(E.anio, E.mes).then(() => window.App.pintar(), (e) => { c.innerHTML = window.App.cabecera("Metas") + nada(e.message); });
      return;
    }
    const borradores = Object.entries(d.celdas).filter(([l]) => (pestana === "ferreteras") === l.startsWith("F_")).flatMap(([, x]) => Object.values(x)).filter((x) => x.borrador !== null).length;
    const botones = pestana === "asesores"
      ? `<button type="button" class="boton" data-accion="metas-copiar">Copiar mes anterior</button><button type="button" class="boton" data-accion="metas-guardar" data-valor="">Guardar borrador</button><button type="button" class="boton boton-azul" data-accion="metas-guardar" data-valor="publicar">Publicar metas</button>`
      : `${pestana === "ferreteras" ? `<button type="button" class="boton" data-accion="metas-copiar">Copiar mes anterior</button>` : ""}<button type="button" class="boton boton-azul" data-accion="metas-guardar" data-valor="publicar">${pestana === "ferreteras" ? "Publicar metas ferreteras" : "Guardar rangos"}</button>`;
    const n = sinGuardar();
    c.innerHTML = window.App.cabecera("Metas", { botones }) + `<div class="filtros">${window.UI.filtrosPeriodo(periodo.anio, periodo.mes, true)}
      ${pestana === "asesores" ? window.UI.filtro("metas-local", "Local", local, [["", "Todos"], ...[...new Set(d.asesores.map((a) => a.local).filter(Boolean))].sort().map((x) => [x, x])]) : ""}
      <span class="pill pill-atrasado" id="metas-aviso" ${n || borradores ? "" : "hidden"}>${aviso(n, borradores)}</span></div>
      ${chips("metas-pestana", [["asesores", "Asesores"], ["ferreteras", "Metas ferreteras"], ["accesorios", "Accesorios"]], pestana)}
      ${pestana === "asesores" ? `<div class="dos-columnas dos-metas"><section>${tablaAsesores()}</section><aside>${premios()}${historial()}</aside></div>` : (pestana === "ferreteras" ? tablaFerreteras() : tablaAccesorios()) + `<div class="medio">${historial()}</div>`}`;
    c.dataset.borradores = borradores;
  }
  const aviso = (n, b) => [n ? `${n} sin guardar` : "", b ? `${b} en borrador` : ""].filter(Boolean).join(", ");

  // --- Edición ---
  const leer = (t) => { const s = t.replace(/[\s,]/g, ""); return s === "" ? "" : /^\d*\.?\d+$/.test(s) ? Number(s) : null; };
  function escribir(input) {
    const v = leer(input.value);
    input.classList.toggle("invalida", v === null);
    if (v === null) return;
    if (input.dataset.meta) {
      const k = input.dataset.meta, [l, a] = k.split("/");
      if (String(v) === String(guardada(l, a) ?? "")) delete cambios[k]; else cambios[k] = v;
      input.classList.toggle("cambiada", k in cambios);
    } else {
      const [k, i, prop, factor] = input.dataset.regla.split("|");
      const r = listaReglas().find((x) => clave(x.linea, x.asesor) === k);
      reglas[k] = reglasDe(r).map((x, j) => (j === Number(i) ? { ...x, [prop]: v === "" ? 0 : v / Number(factor) } : x));
      input.classList.add("cambiada");
    }
    const n = sinGuardar(), b = Number($("#contenido").dataset.borradores), p = $("#metas-aviso");
    p.hidden = !n && !b;
    p.textContent = aviso(n, b);
  }
  function eventos(e) {
    const t = e.target;
    if (!t.dataset?.meta && !t.dataset?.regla) return;
    if (e.type === "input") return escribir(t);
    if (e.type === "focusin") return t.select();
    const columna = () => { const td = t.closest("td"); return [...t.closest("table").rows].map((r) => r.cells[td.cellIndex]?.querySelector("input.celda")).filter(Boolean); };
    if (e.type === "keydown" && ["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const l = columna();
      l[l.indexOf(t) + (e.key === "ArrowUp" ? -1 : 1)]?.focus();
    }
    if (e.type === "paste") {
      const filas = e.clipboardData.getData("text").replace(/\r?\n$/, "").split(/\r?\n/);
      if (filas.length < 2) return;
      e.preventDefault();
      const l = columna(), i = l.indexOf(t);
      filas.forEach((f, j) => { if (l[i + j]) { l[i + j].value = f.split("\t")[0].trim(); escribir(l[i + j]); } });
    }
  }
  ["input", "focusin", "keydown", "paste"].forEach((x) => document.addEventListener(x, eventos));

  async function guardar(publicar) {
    if ($(".celda.invalida")) return toast("Hay un número mal escrito, marcado en rojo.", true);
    const metas = Object.entries(cambios).map(([k, v]) => { const [l, asesor] = k.split("/"); return { linea: l, asesor, meta: v }; });
    if (!publicar && metas.some((m) => m.meta === "")) return toast("Para quitar una meta hay que publicar: un borrador no guarda celdas vacías.", true);
    const hechas = Object.entries(reglas);
    const ok = await esperar(publicar ? "Publicando…" : "Guardando borrador…", async () => {
      let r = d;
      if (pestana !== "accesorios") r = await window.Api.pedir("metasGuardar", { ...periodo, cambios: metas, publicar: !!publicar, grupo: pestana === "ferreteras" ? "FERRETERIA" : "PROVEEDOR" });
      cambios = {};
      if (publicar) for (const [k, l] of hechas) {
        const [id, asesor] = k.split("/");
        r = await window.Api.pedir("reglasGuardar", { ...periodo, linea: id, asesor, reglas: l });
        delete reglas[k];
      }
      d = r;
      E.olvidar();
      await E.cargar(E.anio, E.mes, true);
      return true;
    });
    if (ok) toast(publicar ? "Listo, ya lo ve el equipo." : hechas.length ? "Borrador guardado. Los premios se guardan al publicar." : "Borrador guardado. Nadie más lo ve hasta publicar.");
    window.App.pintar();
  }

  function copiar() {
    const ant = d.anterior.metas, fer = pestana === "ferreteras";
    let n = 0;
    Object.entries(ant).filter(([l]) => l.startsWith("F_") === fer).forEach(([l, x]) => Object.entries(x).forEach(([a, m]) => { if (valor(l, a) === null || valor(l, a) === "") { cambios[clave(l, a)] = m; n++; } }));
    window.App.pintar();
    toast(n ? `${n} metas copiadas de ${d.anterior.nombreMes.toLowerCase()}. Revísalas y publica.` : `No hay celdas vacías por llenar o ${d.anterior.nombreMes.toLowerCase()} no tiene metas.`);
  }

  function agregar() {
    const r = d.premios.find((x) => x.linea === linea), l = d.lineas.find((x) => x.id === linea);
    const tipos = [["INDIVIDUAL", "Llegar a su meta individual"], ["GRUPAL", "Llegar a la meta grupal"], ["RANKING", "Puesto en el ranking"], ["CADA", "Por cada cierta cantidad"], ["BONO", "Bono por vender otra línea"]].filter((t) => (l.conMeta || !["INDIVIDUAL", "GRUPAL"].includes(t[0])) && (l.conRanking || t[0] !== "RANKING"));
    dialogo({
      titulo: "Agregar condición: " + r.nombre, boton: "Agregar",
      cuerpo: `<label>Condición<select name="tipo">${tipos.map((t) => `<option value="${t[0]}">${t[1]}</option>`).join("")}</select></label>
        <div data-de="RANKING" class="par"><label>Desde el puesto<input name="r1" type="number" min="1" value="1"></label><label>Hasta el puesto<input name="r2" type="number" min="1" value="1"></label></div>
        <label data-de="RANKING">Venta mínima para cobrar (opcional)<input name="minimo" type="number" min="0" step="any"></label>
        <label data-de="CADA">Por cada (${esc(r.unidad)})<input name="cada" type="number" min="0" step="any"></label>
        <label data-de="BONO">Línea que se cuenta<select name="base">${d.todasLineas.map((x) => `<option value="${x.id}">${esc(x.nombre)}</option>`).join("")}</select></label>
        <label data-de="BONO">Unidades para ganarlo<input name="bono" type="number" min="1" value="1"></label>
        <label>Premio S/<input name="premio" type="number" min="0" step="any" required></label>`,
      alAbrir: (g) => { const s = $("[name=tipo]", g), ver = () => g.querySelectorAll("[data-de]").forEach((x) => (x.hidden = x.dataset.de !== s.value)); s.onchange = ver; ver(); },
      alGuardar: (f) => {
        const t = f.tipo.value, n = (k) => Number(f[k].value) || 0;
        if (t === "CADA" && !n("cada")) { toast("Escribe la cantidad.", true); return false; }
        if (t === "RANKING" && n("r2") < n("r1")) { toast("El puesto final no puede ser menor que el inicial.", true); return false; }
        const x = { tipo: t, premio: n("premio"), desde: 0, hasta: 0, minimo: 0, base: "", minimo_base: 0, detalle: "" };
        if (t === "RANKING") Object.assign(x, { desde: n("r1"), hasta: n("r2"), minimo: n("minimo") });
        if (t === "CADA") x.desde = n("cada");
        if (t === "BONO") Object.assign(x, { desde: n("bono") || 1, base: f.base.value, nombreBase: f.base.selectedOptions[0].text });
        reglas[clave(linea, "")] = [...reglasDe(r), x];
        window.App.pintar();
      }
    });
  }

  async function cambiarPeriodo(anio, mes) {
    if (descartar()) await esperar("Cargando metas…", () => cargar(anio, window.UI.mesValido(anio, mes, true)));
    window.App.pintar();
  }
  return {
    id: "metas", titulo: "Metas", icono: "metas", visible: (u) => u.permisos.metas, pintar,
    salir: () => { if (!descartar()) return false; d = null; cambios = {}; reglas = {}; return true; },
    hayCambios: () => !!sinGuardar(),
    filtros: {
      anio: (v) => cambiarPeriodo(Number(v), periodo.mes), mes: (v) => cambiarPeriodo(periodo.anio, Number(v)),
      "metas-local": (v) => { local = v; window.App.pintar(); }, "metas-linea": (v) => { linea = v; window.App.pintar(); }
    },
    acciones: {
      "metas-pestana": (v) => { if (v === pestana || !descartar()) return; pestana = v; cambios = {}; reglas = {}; window.App.pintar(); },
      "metas-linea": (v) => { linea = v; window.App.pintar(); },
      "metas-guardar": guardar, "metas-copiar": copiar, "metas-agregar": agregar,
      "metas-quitar": (i) => { const r = d.premios.find((x) => x.linea === linea); reglas[clave(linea, "")] = reglasDe(r).filter((_, j) => j !== Number(i)); window.App.pintar(); }
    }
  };
})();
