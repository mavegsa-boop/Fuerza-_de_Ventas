// Módulo Estado: el mes elegido, los datos que mandó el servidor y los filtros. Los datos viven solo en memoria.
window.Estado = (() => {
  const E = { datos: null, anio: null, mes: null, local: "", asesor: "" };
  const meses = new Map();
  const enCurso = new Map(); // Meses que ya se están pidiendo: no se piden dos veces.
  const VIGENCIA = 5 * 60000, VIGENCIA_CERRADO = 30 * 60000;
  let vuelta = 0; // Cambia al guardar algo o salir: lo que llegue de antes no se conserva.

  const guardado = (k) => { const g = meses.get(k); return g && Date.now() - g.cuando < (g.datos.ctx.cerrado ? VIGENCIA_CERRADO : VIGENCIA) ? g.datos : null; };
  const guardar = (r) => meses.set(r.ctx.anio + "-" + r.ctx.mes, { cuando: Date.now(), datos: r });
  function pedir(anio, mes) {
    const k = anio + "-" + mes, v = vuelta;
    if (enCurso.has(k)) return enCurso.get(k);
    const p = window.Api.pedir("datos", { anio, mes }).then((r) => { if (v === vuelta) guardar(r); return r; }).finally(() => { if (enCurso.get(k) === p) enCurso.delete(k); });
    enCurso.set(k, p);
    return p;
  }

  E.cargar = async (anio = E.anio, mes = E.mes, forzar = false) => {
    if (forzar) enCurso.delete(anio + "-" + mes);
    E.poner((!forzar && guardado(anio + "-" + mes)) || await pedir(anio, mes));
  };
  // Trae en segundo plano el mes anterior, si tiene ventas, para que al elegirlo salga al instante.
  E.adelantar = () => {
    const [a, m] = E.mes === 1 ? [E.anio - 1, 12] : [E.anio, E.mes - 1];
    if (E.datos.periodos.some((p) => p[0] === a && p[1] === m) && !guardado(a + "-" + m)) pedir(a, m).catch(() => {});
  };
  E.poner = (r) => {
    E.datos = r;
    E.anio = r.ctx.anio;
    E.mes = r.ctx.mes;
    if (!guardado(E.anio + "-" + E.mes) || meses.get(E.anio + "-" + E.mes).datos !== r) guardar(r);
  };
  E.olvidar = () => { vuelta++; enCurso.clear(); meses.clear(); };
  E.vaciar = () => { E.olvidar(); Object.assign(E, { datos: null, anio: null, mes: null, local: "", asesor: "" }); };
  E.puede = (permiso) => !!E.datos?.usuario.permisos[permiso];
  E.linea = (id) => E.datos.lineas.find((l) => l.id === id);
  // Filas visibles según los filtros Local y Asesor.
  E.filtrar = (filas) => filas.filter((f) => (!E.local || f.local === E.local) && (!E.asesor || f.asesor === E.asesor));
  return E;
})();
