# Copas de victoria en el escaparate

[Vista de las doce piezas](./Coleccion.png) · [Brasil de frente](./Brasil.png) · [Brasil durante el giro](./Brasil-giro.png)

La selección de una copa monta el trofeo de victoria de PRL y graba su escudo en el propio metal. Se conserva la asignación de nivel del juego. Club y Bosque usan la copa de oro clásica. Lagos, Desierto, Invierno y Montaña comparten el perfil plateado de borde inclinado. Brasil, Japón y Mundial muestran el perfil dorado con base estriada. Los tres torneos presentan sus insignias esmaltadas en volumen.

El [script autónomo](./emblema.js) incluye Three.js y su licencia. Pesa 582.178 bytes. Funciona sin conexión y admite inserción directa en el HTML. El juego y los guardados quedan intactos.

## Integración

Solo la tarjeta activa necesita un lienzo cuadrado y la imagen del escudo. Al cambiar de selección se libera el montaje anterior.

```js
const liberar = window.prlEmblema(canvas, imagen, {tipo: 'copa', id: 'reunion'});
// Al salir de la vista o cambiar la selección
liberar();
```

Se admite `tipo: 'torneo'`, un nivel explícito `tier` entre 0 y 2 y `quieto: true`. El lienzo recibe `data-emblema="webgl"` o `data-emblema="estatico"` tras su primer fotograma. Si el navegador desactiva WebGL se conserva el escudo original. La opción de movimiento reducido mantiene el trofeo 3D en reposo.

## Procedencia y comprobación

La geometría torneada y la textura de normales proceden de `src/victory-cup.js`. El perfil esmaltado viene de `src/crest-3d.js`. El adaptador añade subdivisiones en la cara frontal de la copa, relieve físico calculado desde el escudo, sombreado de sus hendiduras y una iluminación móvil. Reutiliza el entorno de estudio y libera materiales, geometría y animación al desmontar. El contexto compartido se cierra tras 6,5 s de inactividad.

En Chrome con WebGL por software se comprobaron nueve copas y tres torneos, márgenes transparentes, diferencias entre fotogramas, movimiento reducido, salida sin WebGL y desmontaje. El rendimiento en un móvil físico sigue pendiente de medición.

Para reconstruir desde la carpeta de este prototipo, usar Node con el checkout de PRL `c21ea04` y sus dependencias instaladas. Para las capturas se necesita Playwright y Chrome. Se puede indicar la ruta del navegador mediante `CHROME_PATH`.

```sh
node construir.mjs /ruta/al/checkout
node probar.mjs /ruta/al/checkout /ruta/a/playwright/index.mjs
```
