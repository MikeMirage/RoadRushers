# Focos bajos del kit Rally

[Comparativa y enlaces 3D](../../../artifacts/taller-vehiculos/rally/index.html) · [Pruebas de geometría y luces](nuevos/tests/rally-pods.test.js)

Las lentes cilíndricas tienen la cara frontal en XZ local. La rampa recibe una banda UV independiente de las ópticas planas del coche y de la barra de techo, incluso cuando se agrupan las mallas para carrera. El Badlands usa hasta diez halos con ambas barras instaladas. Las luces conservan el color, la intensidad, el interruptor y el anclaje de daños del coche.

Se verificaron las seis carrocerías de día, de noche, apagadas y en Tokio A. Las vistas de pista comprueban que se puede conducir con el kit. Las caras se revisan de frente en el garaje. Se puede repetir la comparación guardando una copia previa de coches.html y pasándola como segundo argumento de rally.mjs.

```sh
node studio/vehiculos/faros-rally/integrar.mjs --con-contrato --comprobar
node --test tests/rally-pods.test.js tests/garage-optics.test.js tests/chassis.test.js
node studio/p2/referencias/rally.mjs prototypes/rally-nocturno/preview
```

Para reconstruir el visor, usar las órdenes del [selector](../selector/README.md) y los archivos de fuentes locales de Atlas. El delta se aplica después del selector. El contrato conserva las firmas de cine de la misma revisión.
