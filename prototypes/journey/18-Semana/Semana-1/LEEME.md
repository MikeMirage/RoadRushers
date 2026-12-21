# Primera semana · Pocket Racing League

[Probar la ruta](https://mikemirage.github.io/RoadRushers/?v=ed62ecdf) · [Revisión de la ruta](https://github.com/MikeMirage/RoadRushers/pull/15) · [Pausa del Club Open](https://github.com/MikeMirage/RoadRushers/pull/17) · [Opciones de carrera](https://github.com/MikeMirage/RoadRushers/pull/20)

Abre **Primera-semana.html** en el navegador para explorar cada sesión. El informe funciona sin conexión, salvo los enlaces al juego y a GitHub.

## Qué mide cada archivo

- **sesiones.csv** recoge las 500 sesiones principales. Son 20 horarios, dos reglas de progreso y dos maneras de gestionar el límite de tiempo. Cada combinación suma 125 visitas de D0 a D7.
- **sesiones.json** contiene los recorridos por carrera, el catálogo, los controles de versiones y de los botones de carrera y las pruebas adicionales con el rally corto.
- **sesiones-cortas.jsonl** guarda las 16 sesiones adicionales de los pilotos con visitas de uno o dos minutos. Estos dos perfiles eligen el atajo si se ofrece y pausan el Open si disponen de menos de 90 segundos para las mangas largas. No se incluyen en el recuento principal.
- **recuperacion.json** muestra el saldo de cada uno de los dos coches de inicio tras cinco derrotas forzadas y una carrera gratuita, con ejecución interrumpida y reanudada en el cuarto duelo.
- Los perfiles tienen la frecuencia de visitas fijada de antemano. Sus resultados miden si la ruta y el tiempo encajan con esos hábitos. Los créditos, las cartas, los puestos y las carreras proceden del juego simulado. Los días de regreso son supuestos de diseño.

## Reproducir las pruebas

Los ensayos utilizan Node 24 y la revisión [ed62ecdf](https://github.com/MikeMirage/RoadRushers/commit/ed62ecdfb9c8f3db6ef20eba0d8df40fb05db2d7). Desde la raíz del proyecto, se pueden ejecutar los mismos recorridos con las siguientes instrucciones. Los dos scripts incluidos también permiten repetir las variantes con tiempo limitado.

```sh
node docs/economy/first-week.mjs --compare > con-margen.jsonl
node docs/economy/first-week.mjs --compare --strict > con-limite.jsonl
node docs/economy/first-week.mjs --strict --short 0 5 > dos-perfiles.jsonl
```

La comparación del catálogo utiliza la misma prueba con margen en las revisiones `5f09e53a` y `f52d316a`. El paso a 100 coches incorpora también los ajustes de vehículos del equipo en esa revisión. Las siguientes versiones de 100 modelos permiten pausar el Open y muestran el rally corto. La revisión 53a3a7fa lo ofrecía en la zona de etapas. Ahora está junto al botón de salida. Si coincide con el evento diario, se marca en el propio evento. El control con tiempo extra conserva ahora las decisiones de carrera de los 20 pilotos al incorporar la alternativa. Los scripts de prueba operan sobre una partida en memoria y no leen ni modifican partidas reales.

## Qué decidir con usuarios reales

Contaría qué porcentaje de quienes empezaron una carrera en D0 arranca otra en D7. Para el análisis usaría grupos de jugadores con los siete días de observación completos. Revisaría aparte el porcentaje que llega a meta en D7, los abandonos en la primera copa, la prueba del motor, el retorno a una inscripción ya pagada y el siguiente objetivo después del oro. La partida web guarda dos indicadores por día en el dispositivo. No existe una medición agregada de usuarios reales en este informe.

## Pruebas del guardado

El script pruebas-guardado.mjs se ejecuta con Node 24 desde la raíz del proyecto. El resultado registrado en pruebas-guardado.json contiene 64 combinaciones de pruebas de interrupción y reanudación. Se fuerzan las posiciones y los tiempos para validar la contabilidad, la reanudación, las bonificaciones y las marcas diarias. Son casos técnicos independientes de los 20 pilotos.
