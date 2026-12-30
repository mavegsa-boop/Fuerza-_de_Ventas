// Módulo UI: piezas que comparten todas las pantallas.
window.UI = (() => {
  const { esc, pct, MESES } = window.Formato;
  const $ = (s, r = document) => r.querySelector(s);

  // --- Avisos ---
  function toast(texto, error = false) {
    const t = document.createElement("div");
    t.className = "toast" + (error ? " toast-error" : "");
    t.setAttribute("role", error ? "alert" : "status");
    t.textContent = texto;
    $("#toasts").append(t);
    setTimeout(() => t.remove(), error ? 6000 : 3500);
  }

  // Muestra la espera mientras corre una tarea y avisa si falla. Devuelve undefined si falló.
  async function esperar(texto, tarea) {
    const o = $("#espera");
    $("#espera-texto").textContent = texto;
    o.hidden = false;
    try {
      return await tarea();
    } catch (e) {
      toast(e.message, true);
    } finally {
      o.hidden = true;
    }
  }

  // Pop up. alGuardar recibe el formulario; si devuelve false o falla, sigue abierto.
  function dialogo({ titulo, cuerpo, boton = "Guardar", alGuardar, extra = "", ancho = "", alAbrir }) {
    const d = $("#dialogo");
    d.className = ancho;
    d.innerHTML = `<form method="dialog"><header><h2>${esc(titulo)}</h2><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">${window.Icono("cerrar")}</button></header>
      <div class="dialogo-cuerpo">${cuerpo}</div>
      <footer>${extra}<span class="empuja"></span><button type="button" class="boton" data-cerrar>${alGuardar ? "Cancelar" : "Cerrar"}</button>${alGuardar ? `<button class="boton boton-azul" value="ok">${esc(boton)}</button>` : ""}</footer></form>`;
    d.querySelectorAll("[data-cerrar]").forEach((b) => (b.onclick = () => d.close()));
    const f = $("form", d);
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (alGuardar && (await alGuardar(f)) !== false) d.close();
    };
    d.showModal();
    alAbrir?.(d);
    return d;
  }

  // --- Avance ---
  const ESTADOS = { CRITICO: ["critico", "!", "Crítico"], ATRASADO: ["atrasado", "▲", "Atrasado"], "EN RITMO": ["ritmo", "●", "En ritmo"], LOGRADA: ["lograda", "✓", "Lograda"] };
  const estado = (e) => (ESTADOS[e] ? `<span class="pill pill-${ESTADOS[e][0]}"><i aria-hidden="true">${ESTADOS[e][1]}</i> ${ESTADOS[e][2]}</span>` : "");
  const barra = (avance, ritmo) => `<span class="barra" role="img" aria-label="${pct(avance || 0)} de avance"><b style="width:${Math.max(0, Math.min(1, avance || 0)) * 100}%"></b>${ritmo ? `<i style="left:${Math.min(ritmo, 1) * 100}%"></i>` : ""}</span>`;
  const premio = (n, tipo) => `<span class="pill pill-${tipo}">${tipo === "lograda" ? "✓ " : ""}${window.Formato.soles(n)}</span>`;
  const llegaste = (t) => (t ? `<span class="${t === "LLEGASTE" ? "llegaste" : "falta"}">${esc(t)}</span>` : "");

  // --- Filtros ---
  function filtro(id, etiqueta, valor, opciones) {
    const actual = opciones.find((o) => String(o[0]) === String(valor)) || opciones[0];
    return `<label class="filtro"><span>${etiqueta}: ${esc(actual ? actual[1] : "")}</span><select data-filtro="${id}" aria-label="${etiqueta}">
      ${opciones.map((o) => `<option value="${esc(o[0])}"${o === actual ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>`;
  }

  // Año y mes se eligen de lo que hay en ventas, más el mes siguiente para preparar metas.
  function periodos(extra = false) {
    const E = window.Estado;
    const l = E.datos.periodos.map((p) => p[0] * 12 + p[1] - 1);
    l.push(E.anio * 12 + E.mes - 1);
    // En Metas se pueden preparar los 12 meses del año, aunque todavía no tengan ventas.
    if (extra) for (let m = 1; m <= 12; m++) l.push(E.anio * 12 + m - 1);
    if (extra) l.push(Math.max(...l) + 1, Math.max(...l) + 2);
    return [...new Set(l)].sort((a, b) => a - b).map((x) => [Math.floor(x / 12), (x % 12) + 1]);
  }
  function filtrosPeriodo(anio, mes, extra) {
    const p = periodos(extra);
    const anios = [...new Set(p.map((x) => x[0]))];
    return filtro("anio", "Año", anio, anios.map((a) => [a, a])) + filtro("mes", "Mes", mes, p.filter((x) => x[0] === Number(anio)).map((x) => [x[1], MESES[x[1]]]));
  }
  // Mes válido al cambiar de año.
  const mesValido = (anio, mes, extra) => {
    const m = periodos(extra).filter((x) => x[0] === Number(anio)).map((x) => x[1]);
    return m.includes(Number(mes)) ? Number(mes) : Number(anio) > window.Estado.anio ? m[0] : m[m.length - 1];
  };

  // --- Tabla: numerada, ordenable (clic; Ctrl + clic suma criterios) y con columnas ajustables ---
  const ordenes = {};
  function tabla({ id, columnas, filas, pie = "", numerar = true, fila }) {
    const orden = ordenes[id] || [];
    const lista = filas.slice();
    if (orden.length) {
      lista.sort((a, b) => {
        for (const o of orden) {
          const c = columnas.find((x) => x.id === o.id);
          if (!c) continue;
          const x = c.valor(a), y = c.valor(b);
          if (x === y) continue;
          if (x === null || x === undefined || x === "") return 1;
          if (y === null || y === undefined || y === "") return -1;
          return (typeof x === "string" ? x.localeCompare(y, "es") : x - y) * (o.desc ? -1 : 1);
        }
        return 0;
      });
    }
    const anchos = JSON.parse(localStorage.getItem("ffvv_anchos_" + id) || "{}");
    const cab = columnas.map((c) => {
      const i = orden.findIndex((o) => o.id === c.id);
      const marca = i < 0 ? "" : ` <em>${orden[i].desc ? "↓" : "↑"}${orden.length > 1 ? i + 1 : ""}</em>`;
      return `<th data-col="${c.id}" class="${c.clase || ""}" ${i >= 0 ? `aria-sort="${orden[i].desc ? "descending" : "ascending"}"` : ""} style="${anchos[c.id] ? `width:${Number(anchos[c.id])}px;min-width:${Number(anchos[c.id])}px` : ""}">
        ${c.valor ? `<button type="button" data-orden="${id}|${c.id}">${esc(c.titulo)}${marca}</button>` : esc(c.titulo)}<span class="tirador" data-tirador="${id}|${c.id}"></span></th>`;
    }).join("");
    return `<div class="tabla-marco"><table class="tabla" data-tabla="${id}"><thead><tr>${numerar ? '<th class="n">#</th>' : ""}${cab}</tr></thead><tbody>
      ${lista.map((f, i) => `<tr ${fila ? fila(f) : ""}>${numerar ? `<td class="n">${i + 1}</td>` : ""}${columnas.map((c) => `<td class="${c.clase || ""}">${c.html ? c.html(f, i) : esc(c.valor(f))}</td>`).join("")}</tr>`).join("") || `<tr><td class="vacio" colspan="${columnas.length + 1}">No hay datos para estos filtros.</td></tr>`}
      </tbody>${pie ? `<tfoot>${pie}</tfoot>` : ""}</table></div>`;
  }
  function ordenar(clave, sumar) {
    const [id, col] = clave.split("|");
    const o = ordenes[id] || [];
    const ya = o.find((x) => x.id === col);
    const nuevo = { id: col, desc: ya ? !ya.desc : true };
    ordenes[id] = sumar ? (ya ? o.map((x) => (x === ya ? nuevo : x)) : [...o, nuevo]) : [nuevo];
  }
  function tirar(e) {
    const [id, col] = e.target.dataset.tirador.split("|");
    const th = e.target.closest("th");
    const x0 = e.clientX, w0 = th.offsetWidth;
    const guardar = (w) => {
      const a = JSON.parse(localStorage.getItem("ffvv_anchos_" + id) || "{}");
      if (w) a[col] = w; else delete a[col];
      localStorage.setItem("ffvv_anchos_" + id, JSON.stringify(a));
    };
    const mover = (ev) => { th.style.width = th.style.minWidth = Math.max(40, w0 + ev.clientX - x0) + "px"; };
    const soltar = (ev) => {
      removeEventListener("pointermove", mover);
      if (Math.abs(ev.clientX - x0) > 3) guardar(Math.max(40, w0 + ev.clientX - x0));
    };
    addEventListener("pointermove", mover);
    addEventListener("pointerup", soltar, { once: true });
    e.target.ondblclick = () => { guardar(0); th.style.width = th.style.minWidth = ""; };
    e.preventDefault();
  }

  const card = (titulo, valor, detalle, clase = "", pie = "") => `<div class="card ${clase}"><span>${esc(titulo)}</span><strong>${valor}</strong><small>${esc(detalle)}</small>${pie}</div>`;
  // % de variación contra el mes anterior. Con el mes en curso se compara hasta el mismo día; completo = contra todo el mes.
  function variacion(ahora, antes, completo = false) {
    const a = window.Estado.datos.ctx.anterior;
    if (!a || !(antes > 0)) return "";
    const v = Math.round((ahora / antes - 1) * 1000) / 10, mes = a.nombreMes.toLowerCase(), todo = completo || a.completo;
    const signo = v > 0 ? "▲ +" : v < 0 ? "▼ " : "= ";
    return `<small class="var ${v > 0 ? "var-sube" : v < 0 ? "var-baja" : ""}" title="${todo ? "Todo " + esc(mes) : `Del 1 al ${a.dia} de ${esc(mes)}`}: ${window.Formato.num(antes, 0)}"><b>${signo}${window.Formato.num(v, 1)}%</b> vs. ${todo ? "" : "1-" + a.dia + " "}${esc(mes.slice(0, 3))}</small>`;
  }
  const chips = (accion, lista, actual) => `<div class="chips" role="tablist">${lista.map((c) => `<button type="button" role="tab" class="chip" aria-selected="${c[0] === actual}" data-accion="${accion}" data-valor="${esc(c[0])}">${esc(c[1])}</button>`).join("")}</div>`;
  const nada = (t) => `<p class="nada">${esc(t)}</p>`;
  const esCelular = () => matchMedia("(max-width: 820px)").matches;

  return { $, toast, esperar, dialogo, estado, barra, premio, llegaste, filtro, filtrosPeriodo, mesValido, tabla, ordenar, tirar, card, variacion, chips, nada, esCelular };
})();
