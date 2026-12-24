// Módulo Iconos: trazos de una sola familia, 24 x 24.
window.Icono = (() => {
  const T = {
    inicio: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',
    proveedores: '<path d="m12 3 8 4.5v9L12 21l-8-4.500v-9z"/><path d="m4 7.5 8 4.5 8-4.500M12 12v9"/>',
    ranking: '<path d="M4 21V11h4v10M10 21V4h4v17M16 21v-7h4v7"/>',
    incentivos: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1.2-1.6-1.6-3-1.6-1.7 0-3 .8-3 2.2 0 3.2 6 1.5 6 4.7 0 1.5-1.4 2.3-3 2.3-1.6 0-2.7-.6-3.2-1.800M12 5.500v13"/>',
    metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    ferreteria: '<path d="M4 10v11h16V10M3 10l2-6h14l2 6zM9 21v-6h6v6"/>',
    socioetex: '<circle cx="8.500" cy="8" r="3.500"/><circle cx="16.500" cy="9.500" r="2.500"/><path d="M2 20c0-3.800 2.700-6 6.500-6s6.500 2.200 6.500 6M17 14.500c2.900 0 5 1.700 5 5"/>',
    alertas: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21.500h4"/>',
    asesores: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
    atras: '<path d="m15 5-7 7 7 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    salir: '<path d="M14 4H5v16h9M10 12h11m-4-4 4 4-4 4"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    recargar: '<path d="M20 11a8 8 0 1 0-2.3 6.300M20 5v6h-6"/>'
  };
  return (n) => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${T[n] || ""}</svg>`;
})();
