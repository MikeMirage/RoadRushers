# Selector horizontal del garaje P2

[Vista del Stingray](../../../artifacts/stingray-gt/coches.html) · [Silvia S15](../../../artifacts/silvia-s15/coches.html) · [Móvil](../../../artifacts/stingray-gt/selector-390.jpg)

Aplicar después del Silvia con el cierre de cine. El carril usa el catálogo P2 y sus miniaturas locales. Se puede desplazar con la rueda, el trackpad, un arrastre o los botones laterales. Con el foco en una tarjeta, las flechas, Inicio y Fin permiten desplazarse y se selecciona con Intro o espacio. El coche elegido sigue visible al girar el móvil.

```sh
node studio/vehiculos/selector/integrar.mjs
node studio/vehiculos/selector/integrar.mjs --aplicar
node studio/vehiculos/selector/integrar.mjs --comprobar
for spec in 'stingray-gt c7-sport' 'silvia-s15 s15' 'taller-vehiculos apex'; do folder=${spec% *};model=${spec#* };node studio/atlas/bundle.mjs coches artifacts/$folder/coches.html "$model" && node studio/atlas/bundle.mjs rally artifacts/$folder/conducir.html "$model" || exit 1;done
node studio/p2/referencias/selector.mjs
```

El ensayo sin conexión con Chrome y Playwright recorre los anchos de 1366, 390, 320 y 844 px, prueba desplazamiento sin cambios de coche, selección del S15 y ausencia de desbordamiento horizontal.
