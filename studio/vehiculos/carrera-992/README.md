# 911 Carrera 992 · Azul

[Comparar las aletas y las ruedas](../../../artifacts/carrera-992/proporciones.jpg) · [Girarlo en el garaje](../../../artifacts/carrera-992/coches.html) · [Ver la galería](../../../artifacts/carrera-992/index.html) · [Conducir](../../../artifacts/carrera-992/conducir.html)

**Candidato del taller.** Se puede abrir sin conexión. El modelo disponible en esta galería usa la clave propia `c992` y una copia provisional del ajuste de conducción del C7. Quedan por decidir la categoría, la plaza y el ajuste de conducción. Se conservan las 54 plazas del juego, los premios, las partidas y los ajustes de los demás coches.

## Qué mirar

- En [tres cuartos de noche](../../../artifacts/carrera-992/vistas/c992-noche.jpg), sigue el reflejo de la lámpara desde el faro hasta la puerta. La aleta, la cintura y el hombro trasero se construyen con secciones curvas continuas. Al eliminar el ensanche superpuesto y calcular las normales sobre la curva, desaparecen los quiebros que parecían golpes.
- En el [perfil](../../../artifacts/carrera-992/vistas/c992-perfil.jpg) se aprecia la caída del techo y en la [zaga](../../../artifacts/carrera-992/vistas/c992-zaga.jpg) se ve la franja horizontal que envuelve las aletas. El capó bajo entre las dos ópticas, los hombros y la banda trasera toman como referencia la [presentación del 992 de Porsche](https://newsroom.porsche.com/es_ES/producto/2019/es-porsche-911-new-eighth-generation-992-timeless-machine-world-premiere-los-angeles-2018-news-tv-live-broadcasting-16768.html). La geometría es propia y conserva la escala de juguete de P2.
- En la [comparativa de faros](../../../artifacts/carrera-992/opticas.jpg) se ve cómo el asiento ovalado sigue la superficie de la aleta. La foto de Miquel sirvió para orientar los faros. Se mantienen el azul, las llantas grafito y la configuración de calle.
- El hueco superior en reposo pasa de **62 a 31 mm** a escala del modelo de taller. El radio del neumático aumenta de 384 a 400 mm y el del arco baja de 446 a 431 mm. Las vías miden 1,730 m delante y 1,814 m detrás. Los topes de compresión específicos del 992 limitan la bajada de la carrocería al girar.
- [Taller y bajos](../../../artifacts/carrera-992/taller.jpg) · [Día y noche](../../../artifacts/carrera-992/luz.jpg) · [Pista](../../../artifacts/carrera-992/pista.jpg) · [Acabados](../../../artifacts/carrera-992/libreas.jpg). Hay una pintura de serie, diez libreas de competición y diez ilustradas. Cada acabado dispone de vistas de garaje, cenital, máscara y ficha. Matrícula inicial `PRL992`.
- [GLB agrupado](../../../artifacts/carrera-992/modelos/Carrera-992.glb) y [GLB por piezas](../../../artifacts/carrera-992/modelos/Carrera-992-piezas.glb). Ambos miden 2,146 × 1,335 × 4,167 m con espejos y tienen 64.084 triángulos. Los materiales de intercambio son básicos. El garaje reproduce la pintura, las luces, los efectos y las piezas animadas.

## Verificación

[Resultados y huellas de los archivos](comprobaciones.json) · [Pruebas específicas](nuevos/tests/carrera-992.test.js)

- 86 de 86 pruebas de vehículos correctas. Se inspeccionaron los asientos de los dos faros contra la malla real y los neumáticos a la altura mínima con la dirección centrada y con giro de ±29°. Se comprobaron también suspensión, luces de freno, dirección, frenos, equipo de mecánicos, daños, personalización y catálogo.
- La versión de carrera tiene 41.036 triángulos y 32 primitivas. La comprobación de geometría y UV de pintura no encontró errores. La exportación vuelve a importar los GLB. Los doce inventarios de los seis modelos anteriores siguen idénticos.
- Chrome con WebGL sin red, galería a 1.280 y 390 píxeles, selector táctil y conducción en Tokio A y Sáhara B con emulación de 390 × 844 a doble densidad. Queda pendiente la revisión en un móvil físico. Se compiló con Vite sin volver a copiar el directorio público. Hubo un aviso de tamaño de algunos paquetes.
- En la copia local con la interfaz actual pasaron 968 de 976 pruebas. Las ocho incidencias de empaquetado y contrato móvil corresponden a tres archivos previos del Club que difieren de las huellas registradas en la base de 245 archivos. Son `src/driver-home.js`, `src/league-art.js` y `src/league-ui.js`. El paquete conserva esas huellas. Con las tres versiones registradas pasan las 38 pruebas de contrato y empaquetado y coinciden las 246 huellas tras añadir el coche. Conviene conciliar la interfaz con su contrato antes de preparar una versión móvil.

## Reproducción

La [fuente del coche](nuevos/studio/p2/carrera.js) y los 84 WebP están entre las 91 altas del [manifiesto](manifest.json). El [delta de vehículos](vehiculo.patch) modifica 25 archivos. El [delta del contrato móvil](contrato-movil.patch) modifica dos. Se comprobó la base sobre RoadRushers con Stingray, Silvia, selector lateral y luces de rally ya integrados. Se verificaron las 118 rutas tras aplicar el paquete en una copia de ensayo.

Desde la raíz de una copia de esa base, la primera orden verifica la compatibilidad sin escribir. Si la base ha cambiado, hay que conciliar las rutas que indique el verificador antes de aplicar el paquete. El render necesita Chrome y Playwright en la carpeta de previsualización o en la ruta equivalente que se pase como argumento.

```sh
node studio/vehiculos/carrera-992/integrar.mjs --con-contrato
node studio/vehiculos/carrera-992/integrar.mjs --con-contrato --aplicar
node studio/vehiculos/carrera-992/integrar.mjs --con-contrato --comprobar
node studio/p2/miniaturas/stingray.mjs prototypes/rally-nocturno/preview --992
node studio/p2/referencias/generar.mjs prototypes/rally-nocturno/preview --992
node studio/p2/referencias/selector.mjs prototypes/rally-nocturno/preview carrera-992/c992
node studio/p2/export.mjs artifacts/exportacion artifacts/despiece
mkdir -p artifacts/carrera-992/modelos
cp artifacts/exportacion/c992.glb artifacts/carrera-992/modelos/Carrera-992.glb
cp artifacts/despiece/c992.glb artifacts/carrera-992/modelos/Carrera-992-piezas.glb
node --test tests/{carrera-992,automatic-gearbox,chassis,garage-optics,rally-pods,rally-car-damage,rear-lamps,team-workshop,vehicle-collection,vehicle-lod,vehicle-performance,vehicle-regulations,wheel-motion}.test.js studio/p2/motion.test.mjs
node --test tests/*.test.js studio/p2/*.test.mjs
```
