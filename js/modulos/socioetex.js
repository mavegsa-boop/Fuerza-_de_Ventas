// Módulo Socio Etex: compras de cada socio juntando sus razones sociales, vales del mes y premios del año.
window.SocioEtex = (() => {
  const { esc, num, soles, fecha, sinTildes } = window.Formato;
  const { $, tabla, card, chips, nada, filtro, dialogo, esperar, toast, barra } = window.UI;
  const E = window.Estado;
  let d = null, clave = "", pestana = "mes", vendedor = "", compras = "", busca = "";

  const pedir = (accion, extra = {}) => window.Api.pedir(accion, { anio: E.anio, mes: E.mes, ...extra });
  const poner = (r) => { d = r; clave = E.anio + "-" + E.mes; };
  const delMes = (s) => d.productos.reduce((t, p) => t + s.productos[p.id].mes, 0);
  const delAnio = (s) => d.productos.reduce((t, p) => t + s.productos[p.id].anio, 0);
  const anuales = () => d.productos.filter((p) => p.anual);
  const siguiente = (s) => { const i = s.premios.findIndex((falta) => falta > 0); return i < 0 ? null : { falta: s.premios[i], ...d.premios[i] }; };
  const ganado = (s) => d.premios.filter((_, i) => !s.premios[i]).pop();

  // Los que menos les falta para su próximo vale, entre los que ya compraron ese producto en el mes.
  const porVale = (s) => d.productos.map((p) => ({ p, x: s.productos[p.id] })).filter((o) => o.x.mes > 0 && o.x.siguiente).sort((a, b) => a.x.siguiente.falta / (a.x.mes + a.x.siguiente.falta) - b.x.siguiente.falta / (b.x.mes + b.x.siguiente.falta))[0];

  const OPCIONES = {
    mes: [["", "Todos"], ["con", "Con compras"], ["premio", "Con vale"], ["sin", "Sin compras"]],
    anual: [["", "Todos"], ["con", "Con compras"], ["premio", "Con premio"], ["sin", "Sin compras"]]
  };
  function visibles() {
    const t = sinTildes(busca.trim());
    const cuanto = pestana === "mes" ? delMes : delAnio;
    return d.socios.filter((s) => (!vendedor || (vendedor === "-" ? !s.vendedor : s.vendedor === vendedor))
      && (!compras || (compras === "con" ? cuanto(s) !== 0 : compras === "sin" ? cuanto(s) === 0 : pestana === "mes" ? s.vales > 0 : !!ganado(s)))
      && (!t || s.razones.some((r) => r.codigo === t || sinTildes(r.nombre).includes(t)) || sinTildes(s.socio).includes(t)));
  }

  const nombre = (s) => `<a href="#socioetex/${encodeURIComponent(s.socio)}" title="${esc(s.razones.map((r) => r.codigo + " " + r.nombre).join("\n"))}">${esc(s.socio)}</a>${s.nuevo ? ' <span class="pill pill-gris">Nuevo</span>' : ""}${s.razones.some((r) => !r.codigo) ? ' <span class="pill pill-atrasado">Falta código</span>' : ""}`;
  const comunes = () => [
    { id: "socio", titulo: "Socio", clase: "crece socio", valor: (s) => s.socio, html: nombre },
    { id: "razones", titulo: "Razones sociales", clase: "num", valor: (s) => s.razones.length },
    { id: "vendedor", titulo: "Vendedor", valor: (s) => s.vendedor }
  ];
  const vacioSi0 = (n) => (n ? num(n) : "");

  function tablaMes(lista) {
    const columnas = [...comunes()];
    d.productos.forEach((p) => columnas.push(
      { id: p.id, titulo: p.nombre, clase: "num", valor: (s) => s.productos[p.id].mes, html: (s) => vacioSi0(s.productos[p.id].mes) },
      { id: p.id + "_v", titulo: "Vale", valor: (s) => s.productos[p.id].vale, html: (s) => { const x = s.productos[p.id]; return x.vale ? `<span class="llegaste">${soles(x.vale)}</span>` : x.mes > 0 && x.siguiente ? `<span class="falta">Faltan ${num(x.siguiente.falta)}</span>` : ""; } }
    ));
    columnas.push({ id: "vales", titulo: "Total vales", clase: "num", valor: (s) => s.vales, html: (s) => (s.vales ? `<b>${soles(s.vales)}</b>` : "") });
    const suma = (f) => lista.reduce((t, s) => t + f(s), 0);
    return tabla({
      id: "socios-mes", columnas, filas: lista.sort((a, b) => b.vales - a.vales || delMes(b) - delMes(a)),
      pie: `<tr><td></td><td class="crece">Total</td><td class="num">${num(suma((s) => s.razones.length))}</td><td></td>${d.productos.map((p) => `<td class="num">${num(suma((s) => s.productos[p.id].mes))}</td><td>${soles(suma((s) => s.productos[p.id].vale))}</td>`).join("")}<td class="num">${soles(suma((s) => s.vales))}</td></tr>`
    });
  }

  function tablaAnual(lista) {
    const [socio, , vende] = comunes();
    const columnas = [socio, vende,
      { id: "compra", titulo: "Compra generalmente", valor: (s) => s.compra },
      ...anuales().map((p) => ({ id: p.id, titulo: p.nombre, clase: "num", valor: (s) => s.productos[p.id].anio, html: (s) => vacioSi0(s.productos[p.id].anio) })),
      { id: "total", titulo: "Total", clase: "num", valor: (s) => s.total, html: (s) => `<b>${num(s.total)}</b>` },
      ...d.premios.map((x, i) => ({ id: "p" + i, titulo: `${num(x.desde)} ${x.premio}`, valor: (s) => -s.premios[i], html: (s) => (s.premios[i] ? `<span class="falta">Faltan ${num(s.premios[i])}</span>` : '<span class="llegaste">LLEGÓ</span>') }))
    ];
    const suma = (f) => lista.reduce((t, s) => t + f(s), 0);
    return tabla({
      id: "socios-anual", columnas, filas: lista.sort((a, b) => b.total - a.total),
      pie: `<tr><td></td><td class="crece">Total</td><td></td><td></td>${anuales().map((p) => `<td class="num">${num(suma((s) => s.productos[p.id].anio))}</td>`).join("")}<td class="num">${num(suma((s) => s.total))}</td>${"<td></td>".repeat(d.premios.length)}</tr>`
    });
  }

  function movil(lista) {
    const orden = lista.sort(pestana === "mes" ? (a, b) => b.vales - a.vales || delMes(b) - delMes(a) : (a, b) => b.total - a.total);
    return orden.map((s) => {
      const cuerpo = pestana === "mes"
        ? d.productos.filter((p) => s.productos[p.id].mes).map((p) => { const x = s.productos[p.id]; return `<div class="fila-doble gris"><span>${esc(p.nombre)}: <b>${num(x.mes)}</b></span><span>${x.siguiente ? `Faltan ${num(x.siguiente.falta)} para ${soles(x.siguiente.vale)}` : "Rango más alto"}</span></div>`; }).join("") || '<div class="gris">Sin compras este mes</div>'
        : (() => { const g = siguiente(s); return `${barra(g ? s.total / g.desde : 1)}<div class="fila-doble gris"><span>${num(s.total)} unidades</span><span>${g ? `Faltan ${num(g.falta)} para ${esc(g.premio)}` : "Llegó a todos"}</span></div>`; })();
      const pill = pestana === "mes" ? (s.vales ? `<span class="llegaste">${soles(s.vales)}</span>` : "") : ganado(s) ? `<span class="llegaste">${esc(ganado(s).premio)}</span>` : "";
      return `<a class="meta" href="#socioetex/${encodeURIComponent(s.socio)}"><div class="fila-doble"><b>${esc(s.socio)}</b>${pill}</div>${cuerpo}</a>`;
    }).join("") || nada("No hay socios para estos filtros.");
  }

  function lista() {
    const l = visibles();
    return `<p class="nota gris">${num(l.length)} de ${num(d.socios.length)} socios</p>` + (window.UI.esCelular() ? movil(l) : pestana === "mes" ? tablaMes(l) : tablaAnual(l));
  }

  function cards() {
    const s = d.socios;
    if (pestana === "mes") {
      const cerca = s.map((x) => ({ s: x, o: porVale(x) })).filter((x) => x.o).sort((a, b) => a.o.x.siguiente.falta - b.o.x.siguiente.falta)[0];
      return card("Vales de " + d.ctx.nombreMes.toLowerCase(), soles(s.reduce((t, x) => t + x.vales, 0)), `${s.filter((x) => x.vales).length} socios con vale`)
        + card("Compraron en el mes", num(s.filter((x) => delMes(x)).length), `de ${s.length} socios`)
        + (cerca ? card("Más cerca de un vale", `Faltan ${num(cerca.o.x.siguiente.falta)}`, `${cerca.s.socio}, ${cerca.o.p.nombre}`) : "");
    }
    const cerca = s.map((x) => ({ s: x, g: siguiente(x) })).filter((x) => x.g && x.s.total > 0).sort((a, b) => a.g.falta - b.g.falta)[0];
    return card(`${anuales().map((p) => p.nombre).join(" + ")} ${E.anio}`, num(s.reduce((t, x) => t + x.total, 0)), "unidades de los socios")
      + card("Socios con premio", num(s.filter(ganado).length), `de ${s.filter((x) => x.total > 0).length} que compraron`)
      + (cerca ? card("Más cerca de un premio", `Faltan ${num(cerca.g.falta)}`, `${cerca.s.socio}, ${cerca.g.premio}`) : "");
  }

  // Detalle: cuánto compró cada razón social.
  function detalle(c, s) {
    const fila = (r) => `<tr><td>${esc(r.codigo || "Falta")}</td><td class="crece" title="${esc(r.nombre)}">${esc(r.nombre)}</td>${d.productos.map((p) => `<td class="num">${vacioSi0(r.mes[p.id])}</td>`).join("")}${d.productos.map((p) => `<td class="num">${vacioSi0(r.anio[p.id])}</td>`).join("")}</tr>`;
    const total = (que) => d.productos.map((p) => `<td class="num">${num(s.productos[p.id][que])}</td>`).join("");
    const g = siguiente(s), hay = ganado(s);
    const botones = E.puede("socio_editar") ? `<button type="button" class="boton" data-accion="socio-editar">Editar socio</button>` : "";
    c.innerHTML = window.App.cabecera(s.socio, { botones }) + `<div class="filtros"><a class="enlace" href="#socioetex">Volver a los socios</a>${window.UI.filtrosPeriodo(E.anio, E.mes)}<span class="empuja"></span><span class="al-dia">${esc([s.vendedor, s.compra && "Compra " + s.compra].filter(Boolean).join(" · "))}</span></div>
      <div class="cards">${d.productos.map((p) => { const x = s.productos[p.id]; return card(`${p.nombre}, ${d.ctx.nombreMes.toLowerCase()}`, num(x.mes), (x.vale ? `Vale ${soles(x.vale)}. ` : "") + (x.siguiente ? `Faltan ${num(x.siguiente.falta)} para ${soles(x.siguiente.vale)}` : "Rango más alto")); }).join("")}
        ${card("Total del año", num(s.total), (hay ? `Ganó ${hay.premio}. ` : "") + (g ? `Faltan ${num(g.falta)} para ${g.premio}` : ""))}</div>
      <div class="tabla-marco"><table class="tabla tabla-bimestre"><thead><tr><th rowspan="2">Código</th><th rowspan="2" class="crece">Razón social</th><th colspan="${d.productos.length}">${d.ctx.nombreMes}</th><th colspan="${d.productos.length}">Año ${E.anio}</th></tr>
      <tr>${`${d.productos.map((p) => `<th class="num">${esc(p.nombre)}</th>`).join("")}`.repeat(2)}</tr></thead><tbody>${s.razones.map(fila).join("")}</tbody>
      <tfoot><tr><td></td><td class="crece">Total del socio</td>${total("mes")}${total("anio")}</tr></tfoot></table></div>`;
  }

  function pintar(c) {
    if (!d || clave !== E.anio + "-" + E.mes) {
      c.innerHTML = window.App.cabecera("Socio Etex") + nada("Cargando…");
      const k = E.anio + "-" + E.mes;
      pedir("socioEtex").then((r) => { if (k !== E.anio + "-" + E.mes) return; poner(r); window.App.pintar(); }, (e) => { c.innerHTML = window.App.cabecera("Socio Etex") + nada(e.message); });
      return;
    }
    const s = window.App.sub() && d.socios.find((x) => x.socio === window.App.sub());
    if (s) return detalle(c, s);
    const vendedores = [...new Set(d.socios.map((x) => x.vendedor).filter(Boolean))].sort();
    const botones = E.puede("socio_editar") ? `<button type="button" class="boton" data-accion="socio-nuevo">Nuevo socio</button>` : "";
    c.innerHTML = window.App.cabecera("Socio Etex", { exportar: true, botones }) + `<div class="filtros">${window.UI.filtrosPeriodo(E.anio, E.mes)}
        ${filtro("socio-vendedor", "Vendedor", vendedor, [["", "Todos"], ...vendedores.map((v) => [v, v]), ["-", "Sin vendedor"]])}${filtro("socio-compras", "Compras", compras, OPCIONES[pestana])}
        <input type="search" id="socio-busca" class="busca" placeholder="Socio, razón social o código" aria-label="Buscar socio" value="${esc(busca)}">
        <button type="button" class="enlace" data-accion="socio-limpiar">Limpiar filtros</button><span class="empuja"></span><span class="al-dia">${d.ctx.fechaDatos ? "Datos al " + fecha(d.ctx.fechaDatos) : "Sin ventas cargadas"}</span></div>
      ${chips("socio-pestana", [["mes", "Vales del mes"], ["anual", "Resumen anual"]], pestana)}
      <div class="cards">${cards()}</div><div id="socio-lista">${lista()}</div>`;
    // Solo se repinta la lista: así no se pierde el cursor al escribir.
    $("#socio-busca").addEventListener("input", (e) => { busca = e.target.value; $("#socio-lista").innerHTML = lista(); });
  }

  function editar(s) {
    const renglon = (r = {}) => `<div class="razon"><input name="codigo" inputmode="numeric" placeholder="Código" aria-label="Código de cliente" value="${esc(r.codigo || "")}"><input name="razon" placeholder="Razón social" aria-label="Razón social" value="${esc(r.nombre || "")}"><button type="button" class="boton-icono" data-quitar aria-label="Quitar">${window.Icono("cerrar")}</button></div>`;
    dialogo({
      titulo: s ? "Editar socio" : "Nuevo socio", ancho: "ancho",
      cuerpo: `<label>Socio<input name="socio" value="${esc(s?.socio || "")}" required></label>
        <label>Vendedor<input name="vendedor" list="socio-vendedores" value="${esc(s?.vendedor || "")}"><datalist id="socio-vendedores">${E.datos.asesores.map((a) => `<option value="${esc(a.asesor)}">`).join("")}</datalist></label>
        <label>Compra generalmente<input name="compra" value="${esc(s?.compra || "")}"></label>
        <fieldset class="razones"><legend>Razones sociales con las que compra</legend><div>${(s?.razones || [{}]).map(renglon).join("")}</div><button type="button" class="enlace" data-agregar>Agregar razón social</button></fieldset>
        <label class="caja"><input type="checkbox" name="nuevo"${s?.nuevo || !s ? " checked" : ""}> Socio nuevo</label><label class="caja"><input type="checkbox" name="activo" checked> Activo en el programa</label>`,
      alAbrir: (dlg) => {
        const caja = $(".razones > div", dlg);
        $("[data-agregar]", dlg).onclick = () => { caja.insertAdjacentHTML("beforeend", renglon()); caja.lastElementChild.firstElementChild.focus(); };
        caja.onclick = (e) => { if (e.target.closest("[data-quitar]")) e.target.closest(".razon").remove(); };
      },
      alGuardar: async (f) => {
        const razones = [...f.querySelectorAll(".razon")].map((x) => ({ codigo: $("[name=codigo]", x).value.trim(), nombre: $("[name=razon]", x).value.trim() }));
        const r = await esperar("Guardando…", () => pedir("socioGuardar", { original: s?.socio || "", socio: f.socio.value, vendedor: f.vendedor.value, compra: f.compra.value, nuevo: f.nuevo.checked, activo: f.activo.checked, razones }));
        if (!r) return false;
        poner(r);
        toast("Socio guardado.");
        const sigue = r.socios.find((x) => x.socio === f.socio.value.trim());
        history.replaceState(null, "", s && sigue ? "#socioetex/" + encodeURIComponent(sigue.socio) : "#socioetex");
        window.App.pintar();
      }
    });
  }

  function exportar() {
    const l = visibles(), P = d.productos;
    const mes = [["Socio", "Vendedor", "Nuevo", ...P.flatMap((p) => [p.nombre, "Vale " + p.nombre + " S/"]), "Total vales S/"], ...l.map((s) => [s.socio, s.vendedor, s.nuevo ? "Nuevo" : "", ...P.flatMap((p) => [s.productos[p.id].mes, s.productos[p.id].vale]), s.vales])];
    const anual = [["Socio", "Vendedor", "Compra generalmente", ...anuales().map((p) => p.nombre), "Total", ...d.premios.map((x) => `${x.desde} ${x.premio}`)], ...l.map((s) => [s.socio, s.vendedor, s.compra, ...anuales().map((p) => s.productos[p.id].anio), s.total, ...s.premios.map((f) => (f ? "LE FALTA " + f : "LLEGASTE"))])];
    const razones = [["Socio", "Código", "Razón social", ...P.map((p) => `${p.nombre} ${d.ctx.nombreMes}`), ...P.map((p) => `${p.nombre} ${E.anio}`)], ...l.flatMap((s) => s.razones.map((r) => [s.socio, r.codigo, r.nombre, ...P.map((p) => r.mes[p.id]), ...P.map((p) => r.anio[p.id])]))];
    return { nombre: "Socio Etex", hojas: [{ nombre: "Vales " + d.ctx.nombreMes, filas: mes }, { nombre: "Anual " + E.anio, filas: anual }, { nombre: "Razones sociales", filas: razones }] };
  }

  return {
    id: "socioetex", titulo: "Socio Etex", icono: "socioetex", visible: (u) => u.permisos.socio_etex, pintar, exportar,
    olvidar: () => { d = null; vendedor = compras = busca = ""; pestana = "mes"; },
    filtros: { "socio-vendedor": (v) => { vendedor = v; window.App.pintar(); }, "socio-compras": (v) => { compras = v; window.App.pintar(); } },
    acciones: {
      "socio-pestana": (v) => { pestana = v; window.App.pintar(); },
      "socio-limpiar": () => { vendedor = compras = busca = ""; window.App.pintar(); },
      "socio-nuevo": () => editar(), "socio-editar": () => editar(d.socios.find((x) => x.socio === window.App.sub()))
    }
  };
})();
