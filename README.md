# Fuerza de Ventas

Página de metas, avance, ranking, incentivos, ferretería y Socio Etex. Funciona en PC y celular y se instala como app desde Chrome.

Aquí está solo la página. Los datos, las metas y los usuarios viven en Google Sheets y se piden a un Apps Script con sesión: **no subir a este repositorio archivos `.gs`, `.py`, metas ni ventas**, porque es público.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/config.js` | Dirección `/exec` del Apps Script. Es lo único que se configura |
| `js/api.js` | Única salida hacia el servidor y manejo de la sesión |
| `js/estado.js` | Mes elegido, datos del mes y filtros |
| `js/ui.js` | Tablas, filtros, avisos, pop ups y barras de avance |
| `js/formato.js`, `js/iconos.js`, `js/excel.js` | Números y fechas, íconos y exportación a Excel |
| `js/modulos/` | Una pantalla por archivo |
| `js/app.js` | Menú, rutas y eventos |
| `js/pwa.js`, `sw.js`, `manifest.json` | Instalación como app |
| `css/` | `base`, `tablas`, `pantallas`, `movil` e `imprimir` |
| `docs/PWA-y-APK.md` | Cómo pasar de PWA a APK |

## Publicar

1. Pegar la dirección `/exec` en `js/config.js`.
2. En GitHub: Settings > Pages > elegir la rama y la carpeta raíz.
3. Al agregar o quitar un archivo, actualizar la lista `ARCHIVOS` de `sw.js` y subir el número de `CACHE`.
