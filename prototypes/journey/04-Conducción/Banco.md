# Qué limita la velocidad en Brasil

> **Prioridad actual de conducción** · [Prueba del Sáhara y resultados de la rama jugable](Referencia.md). Este documento conserva los ensayos y propuestas anteriores.

[Abrir panel](Rendimiento.html) · [Mediciones](Mediciones.csv) · [Superficies](Superficies.csv) · [Reglas](Eventos.csv)

**El Silver S15 tarda 7,05 s en alcanzar 50 km/h en Río de barro y 2,26 s en Vuelta al oasis.** Subir solo el límite de velocidad apenas cambia la salida. El primer ajuste a probar es la tracción a baja velocidad en tierra, barro y grava.

## Comparación del mismo coche

Cada fila combina una salida a fondo sin giro y otra pasada del piloto automático Club, a 120 Hz. Sin tráfico. Las variantes se prueban individualmente y los tiempos se comparan solo dentro de una pista.

| Silver S15 | Velocidad a 3 s | 0–50 km/h | Punta alcanzada | Tiempo del piloto |
|---|---:|---:|---:|---:|
| Oasis de serie | 63,73 km/h | 2,26 s | 121,85 km/h | 23,30 s |
| Río de barro de serie | 22,16 km/h | 7,05 s | 103,48 km/h | 74,14 s |
| Solo límite de asfalto | 22,25 km/h | 6,89 s | 108,88 km/h | 73,25 s |
| Solo agarre de asfalto | 61,83 km/h | 2,31 s | 111,48 km/h | 66,91 s |
| Offroad | 24,99 km/h | 6,22 s | 104,77 km/h | 73,24 s |
| Mecánica de grado máximo, sin taller | 22,98 km/h | 6,80 s | 104,53 km/h | 73,07 s |
| Ensayo de tracción | 38,13 km/h | 4,21 s | 103,26 km/h | 71,90 s |

Las tres filas de aislamiento y ajuste son cambios temporales en memoria. La prueba de agarre modifica el contacto entero, incluida la curva. El ensayo de tracción modifica únicamente el cálculo de fuerza hacia delante. Se usa la raíz cuadrada del factor de agarre cuando está entre 0 y 1, hasta 30 km/h. El efecto se reduce linealmente a cero a 75 km/h. No se alteran la velocidad objetivo, la frenada ni las reglas de giro. La velocidad de entrada puede cambiar la trayectoria.

| 100 coches de serie | Mediana a 3 s | Con el ajuste | Punta mediana actual | Con el ajuste |
|---|---:|---:|---:|---:|
| Río de barro | 35,34 | 54,24 | 115,55 | 115,35 |
| Velo de agua | 46,13 | 60,81 | 113,18 | 113,25 |
| De la selva al mar | 34,34 | 53,59 | 134,02 | 134,00 |

Todas las velocidades están en km/h. En Vuelta al oasis, la mediana actual a 3 s es 74,28 km/h. El ajuste conserva una diferencia de comportamiento con el desierto. Lo probaría de forma ciega en el teléfono con el S15, Borough K y Evo Rally antes de decidir si se integra. Revisaría también la tracción delantera, que actualmente comparte la expresión de carga trasera de la propulsión en `src/physics.js`.

## Por qué sucede

- Las cuatro pistas del Sáhara usan asfalto como base, aunque el neumático reconoce arena. Río de barro tiene tres superficies de agarre inferior, además de efectos de agua. La diferencia visual entre entornos no explica por sí sola las cifras.
- En `src/physics.js`, la aceleración hacia delante multiplica el empuje por un factor de tracción que incorpora el agarre del suelo y el clima. En `src/rally-drive.js`, el agua regional ya ha modificado el contacto antes de aplicar los compuestos. Un cielo despejado en la configuración no garantiza una carretera seca.
- Con el clima propio de la pista, Velo de agua añade lluvia. El modo de pruebas puede usar un coche de serie aunque el del jugador esté mejorado. En el panel, cambiar «Condiciones» a «Clima de cada pista» permite aislar la diferencia ambiental.
- El límite de nivel de una prueba reduce qué piezas se aplican. En Río de barro, la misma mecánica élite arroja 22,50 / 22,75 / 22,93 km/h a 3 s bajo topes 2 / 3 / 4. Es una prueba de reglamento sin verificar si el coche puede inscribirse. La IA también puede copiar el nivel efectivo del jugador. Conviene fijar rivales por inscripción para medir qué se gana realmente al mejorar.

## Neumáticos

En los 12 modelos preparados por los 23 trazados, elegir según la superficie base deja 16 de 276 casos a más de un 1 % del mejor tiempo. Al ponderar la condición efectiva del contacto, quedan 4 de 276. En el Paso del arce, la decisión cambia de Slick a Lluvia y la pasada del Silver pasa de 143,97 a 139,18 s.

Esta segunda prueba usa la huella de una pasada de referencia del mismo coche. Mide el beneficio potencial de disponer de información sobre el trazado. Para recomendar antes de arrancar hay que obtener esa distribución de un perfil previo del tramo y del clima previsto, sin usar información futura de la carrera. El ajuste más rápido del piloto automático puede no ser el preferido del jugador. Mantener siempre la elección manual y limitar el automático a juegos en propiedad.

## Cobertura y reproducción

Sobre el árbol de `MikeMirage/RoadRushers` equivalente a `c21ea04b1e36065cc13092c4e0dd5527513b0918`, se midieron 6.293 combinaciones. Hay 2.300 pares de serie, 700 variantes de clima de pista, 1.932 pruebas de equipo y lluvia, 161 de turbo compatible, 300 de topes, 600 de aislamiento y 300 del ajuste propuesto. Cada combinación tiene una salida y una pasada separadas. Las 276 huellas de contacto repiten los tiempos de serie. Es simulación determinista, sin datos de personas. Los seis estudios de conducción y el panel conservan los nombres del catálogo vigente.

Todas las pasadas completas acabaron. De las salidas, 5.871 alcanzaron los 80 m en recta. Se corta a 80 m, 12 segundos o salida de la calzada. Se respetan los datos anteriores al corte, con 24 casos sin velocidad a 3 s y 24 sin tiempo hasta 50. Cada mediana comparativa emplea los pares con valor disponible para esa medida. «Punta» es la mayor velocidad observada en la pasada. La referencia de ficha o la velocidad objetivo de la superficie no son un techo rígido.

Para reproducir, usar desde la raíz del juego con sus dependencias una copia nueva de la carpeta Ensayo, sin los ficheros de ejecuciones anteriores. El directorio D de este ejemplo apunta a esa copia. Los scripts no escriben en el juego.

```sh
node "$D/motor.mjs" full 6
node "$D/motor.mjs" launch 2
node "$D/motor.mjs" kits 3
node "$D/motor.mjs" split 4
node "$D/more.mjs" modes 3
node "$D/more.mjs" starts 2
node "$D/candidate.mjs" tune 2
node "$D/candidate.mjs" push 1
node "$D/reglas.mjs" limits 6
node "$D/reglas.mjs" sprint 1
node "$D/huella.mjs" ground 6
node "$D/../../05-Integración/contacto.mjs" "$D"
node "$D/bundle.mjs" all complete
```

Se agruparon los registros por modelo, ruta y preparación. El panel incorpora los datos y se puede consultar con los filtros sin volver a ejecutar los ensayos. En `05-Integración` se encuentran las comparativas por neumático, las tandas diarias y los cortes de los torneos.
