# Silvia S15 · Spec-R de calle

**Diseño aprobado por Miquel.** [Garaje](../../../artifacts/silvia-s15/coches.html) · [Galería](../../../artifacts/silvia-s15/index.html) · [Comparación de pilotos](../../../artifacts/silvia-s15/opticas.jpg) · [The Golden Buddha en 3D](../../../artifacts/silvia-s15/golden-buddha.html) · [Conducir](../../../artifacts/silvia-s15/conducir.html)

## Ficha

| Elemento | Decisión |
|---|---|
| Dirección | Silvia S15 japonés, blanco perla, seis radios de bronce, alerón bajo. Se consultó un [Spec-R con llantas bronce](https://www.japaneseclassics.com/vehicle/1999-s15-spec-r-silvia/). El encargo de Miquel y su foto guían las proporciones y los pilotos. |
| Silueta | Coupé bajo de dos puertas, techo liso, ventanilla triangular, alerón con dos apoyos desmontable, escape sencillo a la izquierda. |
| Luz | Tres proyectores por lado. Franja ahumada continua entre aletas con cuatro celdas rojas, dos claras con prismas, intermitentes ámbar y separadores finos. La [foto aportada](nuevos/studio/p2/referencias/silvia/referencia.png) solo se usa en la comparativa. Se mantienen posición, freno y tercera luz independientes. El inserto de marcha atrás es visual. |
| Geometría | 2,111 × 1,375 × 4,167 m con espejos. Batalla de 2,399 m, vía de 1,674 m y radio de rueda de 0,373 m. Escala de carrera 0,864. [Geometría agrupada](../../../artifacts/silvia-s15/modelos/Silvia-S15.glb) · [Por piezas](../../../artifacts/silvia-s15/modelos/Silvia-S15-piezas.glb). Los GLB tienen materiales básicos. El visor reproduce los efectos dinámicos. |
| Libreas | [Diez ilustradas y diez de competición](../../../artifacts/silvia-s15/libreas.jpg), además de la pintura de serie. The Golden Buddha usa el ID s15-golden-buddha y el dorsal 08. El retrato en capó y puertas, el loto del techo y las nubes son vectores propios. [Vista en carrera](../../../artifacts/silvia-s15/vistas/s15-buddha-movil.jpg). |
| Catálogo | Clave de prueba prl.p2.garage.1.s15 y matrícula S15JPN. El selector P2 y Atlas pueden probar el coche sin añadirlo a las 54 plazas, renumerar premios ni tocar partidas. La calibración de tracción trasera es una copia provisional de la del C7. Falta decidir plaza, clase y ajuste de carrera. |

## Pruebas

[Informe de la revisión](comprobaciones.json). Se verificaron 963 pruebas en la copia aislada de interfaz, la compilación web y los diez inventarios anteriores. Vite avisa del tamaño de algunos paquetes. Hay 40.194 triángulos, 25 primitivas de carrera y cero degeneraciones. Los dos GLB se volvieron a importar. Las pruebas abarcan bastidor y suspensión en compresión y giro, montaje de alerón, placa, escape y ruedas, frenos, daños y conservación de las compras. Las vistas usan Chrome y WebGL 2 sin red, con emulación táctil de 390 × 844 a doble densidad en Tokio A y Sáhara B. No se ha probado un teléfono físico.

## Reproducción

La base del [manifiesto](manifest.json) es RoadRushers con el C7 integrado. El delta conserva la revisión aprobada antes de ampliar el selector horizontal. Los 90 archivos nuevos incluyen la [carrocería](nuevos/studio/p2/silvia.js) y 84 WebP. Las 26 modificaciones de vehículo y las dos del contrato móvil se comprueban antes de escribir. Se validaron las 118 rutas en una copia de ensayo.

En una copia de esa base con el cierre de cine y 242 entradas de contrato, desde la raíz del proyecto, ejecutar lo siguiente. La primera orden solo verifica. Si otra sesión ha modificado la base hay que conciliar los cambios. El [parche alternativo](contrato-242.patch) solo corresponde a la copia de interfaz anterior sin cierre de cine. Después se incorpora el [selector horizontal](../selector/README.md).

```sh
node studio/vehiculos/silvia-s15/integrar.mjs --con-contrato
node studio/vehiculos/silvia-s15/integrar.mjs --con-contrato --aplicar
node studio/vehiculos/silvia-s15/integrar.mjs --con-contrato --comprobar
node studio/p2/miniaturas/stingray.mjs prototypes/rally-nocturno/preview --s15
node studio/p2/referencias/generar.mjs --s15
node studio/p2/export.mjs artifacts/exportacion artifacts/despiece
node --test tests/*.test.js studio/p2/*.test.mjs
npm run build
```

En la galería se pueden regenerar solo las láminas con --lamina. El render necesita Playwright y Chrome. El modo --prueba permite revisar las tomas antes de generar las miniaturas. No se ha publicado el juego.
