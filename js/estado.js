// Módulo Estado: el mes elegido, los datos que mandó el servidor y los filtros. Los datos viven solo en memoria.
window.Estado = (() => {
  const E = { datos: null, anio: null, mes: null, local: "", asesor: "" };
  const meses = new Map();
  const VIGENCIA = 5 * 60000;

  E.cargar = async (anio = E.anio, mes = E.mes, forzar = false) => {
    const k = anio + "-" + mes;
    const g = meses.get(k);
    const r = !forzar && g && Date.now() - g.cuando < VIGENCIA ? g.datos : await window.Api.pedir("datos", { anio, mes });
    E.poner(r);
  };
  E.poner = (r) => {
    E.datos = r;
    E.anio = r.ctx.anio;
    E.mes = r.ctx.mes;
    meses.set(E.anio + "-" + E.mes, { cuando: Date.now(), datos: r });
  };
  E.olvidar = () => meses.clear();
  E.vaciar = () => { meses.clear(); Object.assign(E, { datos: null, anio: null, mes: null, local: "", asesor: "" }); };
  E.puede = (permiso) => !!E.datos?.usuario.permisos[permiso];
  E.linea = (id) => E.datos.lineas.find((l) => l.id === id);
  // Filas visibles según los filtros Local y Asesor.
  E.filtrar = (filas) => filas.filter((f) => (!E.local || f.local === E.local) && (!E.asesor || f.asesor === E.asesor));
  return E;
})();
