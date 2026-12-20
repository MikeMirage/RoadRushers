# Stingray GT · Corvette C7 amarillo

**Integrado en RoadRushers con la segunda revisión de ópticas aprobada por Miquel.** Verificación local completa de las 119 rutas. El paquete conserva el cambio original para reproducirlo en otras copias. Miquel eligió el C7 de la colección de Nano Banana y pidió corregir el quiebro de los faros y dar más detalle a los pilotos.

[Abrir la galería](../../../artifacts/stingray-gt/index.html) · [Taller 3D](../../../artifacts/stingray-gt/coches.html) · [Conducir](../../../artifacts/stingray-gt/conducir.html) · [Antes y después](../../../artifacts/stingray-gt/opticas.jpg)

## Ficha de este coche

| Decisión | Implementación |
|---|---|
| Fuente | [Boceto original de Nano Banana](nuevos/studio/p2/c7-sport.jpg), colección de doce diseños. [Comparación con el motor](../../../artifacts/stingray-gt/arte.jpg). |
| Carácter | Gran turismo americano de motor delantero. Capó largo y bajo, aletas altas, habitáculo retrasado, alerón separado. |
| Acabado | Amarillo #FFF01A, garras de grafito en capó y techo, ocho radios oscuros. El taller conserva los controles de sombreado anime y luz de borde. |
| Frontal | La lente nace sobre la aleta y termina antes de la unión del paragolpes. Proyector, tira curva y testigo lateral. Una prueba comprueba la continuidad entre secciones. |
| Trasera | Cuatro pilotos poligonales con distinto contorno interior y exterior, bisel, guía roja, fondo ahumado, prismas, inserto blanco de marcha atrás y ámbar de intermitente. Tercera luz separada. La inserción blanca es un detalle visual. Se mantienen los circuitos de posición, intermitencia de taller y freno del juego. |
| Detalles propuestos | Emblema geométrico propio, seis lamas de ventilación trasera, cuatro colas centrales y matrícula de serie C7GT07. |
| Medidas de la geometría | Ancho 2,205 m, alto 1,306 m, largo 4,267 m incluidos espejos y apéndices. Batalla 2,456 m, vía 1,746 m y radio de rueda 0,390 m. Escala de carrera 0,864. Son proporciones de juguete. La física mantiene los valores de la plaza. |
| Catálogo | Modelo y clave c7-sport · P3 · Estados Unidos. Mantiene la clave prl.p2.garage.1.c7-sport. La plaza stingray sigue reservada al clásico. |
| Libreas | [Diez de competición y diez ilustradas](../../../artifacts/stingray-gt/libreas.jpg), más el amarillo de serie. Índice 0 para serie, 1–10 para ilustradas y 11–20 para competición. |
| Continuidad | Las compras antiguas que apuntaban a la pintura de un Evo se traducen por posición a la colección del C7. El dibujo cambia. Se conservan las piezas, las letras y la matrícula válida. La lectura no reescribe el guardado. El siguiente montaje confirmado registra las equivalencias solo en esta plaza. |

## Evidencias

- [Día, noche y freno](../../../artifacts/stingray-gt/luz.jpg) · [Suspensión, discos, llantas y escape](../../../artifacts/stingray-gt/taller.jpg) · [Cambio de ruedas con el equipo](../../../artifacts/stingray-gt/vistas/c7-sport-equipo.jpg) · [Cine y pista](../../../artifacts/stingray-gt/pista.jpg).
- [GLB agrupado](../../../artifacts/stingray-gt/modelos/Stingray-GT.glb) y [GLB por piezas](../../../artifacts/stingray-gt/modelos/Stingray-GT-piezas.glb). Los GLB conservan geometría y materiales básicos. El visor del juego reproduce las luces dinámicas, el acabado anime, el texto de la matrícula y las animaciones.
- [Resultado de las comprobaciones](comprobaciones.json). Se reaplicó el paquete a una segunda copia de la base y se verificaron las 119 rutas. Pasaron 943 pruebas y la compilación web. Vite avisa del tamaño de algunos paquetes. El modelo de carrera mide 43.310 triángulos y 25 primitivas. Los dos GLB de taller tienen 64.038 triángulos. Los ocho inventarios de los cuatro coches anteriores coinciden y las 53 plazas ajenas al C7 conservan sus perfiles.
- Las pruebas de bajos incluyen giro, cabeceo, balanceo, compresión y escala. Comprueban una separación interior superior a 28 mm en las poses del ensayo. Se probaron deformaciones, desprendimiento y recuperación, montaje y cambios de kit.
- Se decodificaron 84 WebP y se probaron ambos recortes de cada máscara. El visor portátil se abrió sin conexión con Chrome y WebGL 2. La [vista móvil](../../../artifacts/stingray-gt/vistas/c7-sport-movil.jpg) usa emulación táctil de 390 × 844 puntos a densidad 2. Queda pendiente la comprobación en teléfono físico.

## Estado de la integración

La carpeta compartida contiene el coche con el contrato móvil de su propia base. En una copia aislada con los cambios recientes de interfaz y 241 rutas revisadas antes del C7 se aplicó solo el delta del coche y se reconciliaron las huellas afectadas. Con las 242 rutas resultantes pasaron las 956 pruebas del juego y P2 y la compilación web. El [parche opcional para la base de 241 rutas](contrato-241.patch) contiene exclusivamente esas diferencias de contrato. Solo corresponde a esa base. Si el contrato ha vuelto a cambiar, revisar las diferencias en lugar de aplicar un contrato anterior. La publicación sigue en manos de la sesión principal.

## Reproducir la integración en otra copia de trabajo

La referencia es la instantánea de prl-53-combined con la corrección de bajos. La [lista de huellas SHA-256](manifest.json) identifica los archivos de partida y resultado. Usar una copia local que contenga el paquete. Los comandos se ejecutan desde la raíz de RoadRushers. La primera orden se limita a verificar y la segunda aplica los cambios.

```sh
node studio/vehiculos/stingray-gt/integrar.mjs --con-contrato
node studio/vehiculos/stingray-gt/integrar.mjs --con-contrato --aplicar
node studio/vehiculos/stingray-gt/integrar.mjs --con-contrato --comprobar
node --test tests/*.test.js studio/p2/*.test.mjs
npm run build
```

El [cambio de vehículos](vehiculo.patch) incluye 28 archivos existentes. [Los archivos nuevos](nuevos/studio/p2/stingray.js) se copian desde nuevos/ con sus rutas relativas, sin sustituir archivos previos. Contiene la geometría original, la referencia, los generadores de miniaturas, una prueba específica y los 84 WebP. El visor portátil selecciona el C7 al abrir su propia copia. La selección normal del juego y del visor compartido se mantiene.

El [cambio de compatibilidad móvil](contrato-movil.patch) se entrega aparte. Incluye la revisión de los 15 módulos de ejecución afectados y el módulo local de geometría. Actualiza el recuento de 233 a 234 rutas. Sin --con-contrato el integrador omite estos dos ficheros. Si otra sesión cambió sus huellas, conservar sus cambios y conciliar la revisión móvil sobre la base final. No hay cambios en las reglas de conducción, progresión, interfaz global, identidad ni publicación.

## Regeneración

En la copia integrada, con Chrome y Playwright instalados según la [guía de referencias](../../p2/referencias/README.md), se pueden regenerar todos los recursos. La primera orden escribe solo los WebP del C7. El render puede variar ligeramente según la GPU o la versión de Chrome.

```sh
node studio/p2/miniaturas/stingray.mjs
node studio/p2/referencias/generar.mjs --c7
node studio/p2/export.mjs artifacts/exportacion artifacts/despiece
```

El exportador escribe c7-sport.glb en las dos carpetas junto a los coches anteriores. Para esta entrega las copias se llaman Stingray-GT.glb y Stingray-GT-piezas.glb. [Ficha reutilizable para el siguiente coche](../../p2/referencias/FICHA.md).
