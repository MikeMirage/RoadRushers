# Estudio visual de Pocket Racing League

Los archivos fuente de este directorio usan la instalación de Three.js y Vite del proyecto. Desde la raíz del repositorio ejecuta `npm run dev`. Abre `/studio/p2/` para editar materiales y movimiento. Usa `/studio/tramos/?tipo=sahara&v=b` para probar las direcciones sobre la ruta del juego.

El atlas distribuible está en `artifacts/production-week/iteration-22-rally/`. Su entrada de revisión es `overpaint.html`. Los modelos y el visor independientes están en `artifacts/production-week/iteration-22-coches/`. La carpeta atlas de este directorio contiene plantillas. Usa los HTML compilados para revisar las imágenes y el juego sin servidor.

## Reconstrucción local

```sh
node --test studio/p2/motion.test.mjs
node studio/p2/export.mjs artifacts/production-week/iteration-22-coches/modelos artifacts/p2-parts
node studio/atlas/assemble.mjs
```

El último comando recompila los dos visores en el directorio de revisión. Mantiene el material artístico externo y las carpetas de comparativas. Para obtener los archivos editables, ejecuta Blender en segundo plano con `--python studio/p2/blender.py -- artifacts/p2-parts artifacts/production-week/iteration-22-coches/blender`. El script usa el verificador de geometría si está disponible.

Los shaders anime personalizados y el banco de conducción son específicos del visor. El modo de prueba del atlas usa los modelos del estudio. Las pruebas web están en `artifacts/qa-course/` y requieren Chrome y la instalación local de Playwright de la herramienta de previsualización. Consulta [la guía de dirección técnica](DIRECCION-TECNICA.md) para preparar las tomas.
