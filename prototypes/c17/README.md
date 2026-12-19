# C17 · Borrador de desarrollo

Este directorio conserva los cambios experimentales respecto a C16. Incluye una primera dirección de arte de Inicio que se descartó, pruebas de carrocerías y entornos de rally, ajustes de progresión y cuatro archivos de pruebas. La [maqueta de Rally nocturno](../rally-nocturno/PRL-Rally-caja-grande.jpg) es posterior e independiente.

## Probar en una copia aislada

Desde la raíz de un clon limpio de esta revisión, utiliza una carpeta nueva para conservar intacta tu copia principal.

```sh
git worktree add --detach ../RoadRushers-C17 HEAD
cd ../RoadRushers-C17
cp -R prototypes/c17/src/. src/
cp -R prototypes/c17/tests/. tests/
npm ci
node --test tests/rally-*.test.js
npm run dev -- --port 5207
```

El puerto independiente separa el progreso local del navegador. Para preparar una distribución móvil de este borrador queda pendiente revisar los cambios y actualizar el contrato de recursos móviles. El contrato de la raíz corresponde a la versión principal.
