# Campaña, competición y perfil

**Candidato local para revisión.** Las reglas se ejecutan con datos de prueba. La versión pública sigue intacta. El prototipo de interfaz muestra el recorrido con estados simulados. Los módulos de esta carpeta permiten comprobar las reglas por separado y junto con Garaje.

## Qué ve el piloto

| Vista | Qué puede hacer | Qué queda guardado |
|---|---|---|
| Inicio | Retomar las inscripciones, abrir las diarias o acceder a una mejora disponible | Cada acción lee la misma partida. Consultar una plaza es gratis. La [racha](../13-Rutina/Rutina.md) y el [Pase](../14-Pase/Pase.md) tienen sus propias reglas de demostración. |
| Diarias | Elegir el orden de un duelo IA, dos carreras y dos cronos | Cada final válido cuenta aunque el piloto pierda. Completar cinco pruebas distintas otorga un sobre. Hasta tres sobres al día. |
| Copas | Explorar cada destino y sus requisitos. Inscribirse una vez y acumular puntos con el mismo coche | Una plaza de copa. El puesto final decide los CR. La primera finalización entrega el coche anunciado o cartas del modelo si ya se tiene. |
| Torneos | Superar una clasificatoria, disputar una semifinal de cuatro y terminar en un duelo entre los dos mejores | Una plaza adicional. La clasificatoria se puede reintentar sin volver a pagar. El torneo prioriza CR y XP. |
| Carrera libre | Recuperar CR aunque las dos plazas estén ocupadas, el saldo sea cero o haya 15 diarias terminadas | Suma XP y CR. Conserva las plazas y las diarias. |
| Perfil | Consultar rango y emblema, XP para el próximo ascenso, resultados, tiempos, garaje y escudería | La experiencia pertenece al piloto. Cambiar el escudo o la escudería conserva todos los logros personales. |

El pago se realiza al confirmar. Volver a Inicio mantiene la plaza. Abandonar exige una segunda confirmación, cierra solo esa plaza y en este ensayo no devuelve la entrada. Una prueba en curso puede cruzar la medianoche. Se liquida una sola vez y jamás descuenta una prueba de la nueva tanda. El reloj local sirve para ensayar. En un servicio competitivo la fecha y los resultados deben proceder del servidor.

## Un sobre por tanda completa

Al cerrar las diarias 5, 10 y 15, el recibo de carrera devuelve un sobre con fecha y número de tanda. Queda disponible en ese instante, incluso si el piloto cierra el juego sin pulsar «Renovar». La cola conserva los sobres pendientes al cambiar de día. Solo caducan las tandas incompletas. Si la última carrera cruza la medianoche, el sobre pertenece a la fecha de salida.

| Pruebas realizadas durante siete días | Sobres conseguidos | Cartas si se abren todos |
|---|---:|---:|
| Cinco cada día | 7 | 28 |
| Diez cada día | 14 | 56 |
| Quince cada día | 21 | 84 |
| 4, 5, 10, 15, 2, 14 y 0 | 8 | 32 |

El contenido provisional de la demo equivale al Small Pack de [Tienda](../07-Tienda/catalogo.json), cuatro cartas de un modelo. El jugador no paga por el sobre obtenido en pista. El pack diario de Badlands R de la tienda, el bono de inicio y el Pase siguen por separado. La tabla mide emisión de cartas, sin presuponer qué coches saldrán ni que todas aporten un desbloqueo.

El módulo devuelve `g.settle(...).pack` con `{id,day,round}` o `null`. El ID de la primera tanda del día 500 es `daily-500-pack-1`. Se guarda en `campaign.pendingPacks` y se lee mediante `g.pendingPacks()`. El historial de carreras puede rotar sin borrar la cola.

Al pulsar «Abrir», `g.openPack(id,resolver,revision)` llama a `resolver(estado,{id,day,round,clave:id})`. El adaptador de contenido elige las cartas elegibles y las entrega mediante `resolverPremio(estado,{clave,cartas})` de Garaje. Devuelve `{estado,recibo}` con la misma clave. La apertura devuelve `{pack,recibo}`. Conservar la revisión, la cola y el recibo de Garaje en la misma transacción. Un fallo, una revisión antigua, un contenido vacío o un cobro inesperado conservan el sobre. El mismo ID no se puede abrir dos veces.

[Las pruebas de sobres](sobres-diarios.test.mjs) cubren llegadas fuera del podio, cambios de día, doble toque, cierres, recargas, semanas con ritmos distintos y cartas sobrantes al adquirir un coche. La migración recupera solo las tandas documentadas con sus cinco identificadores distintos. Nunca infiere sobres a partir de la XP o el número de carreras del perfil.

## Condiciones de carrera

El [mapa de condiciones](condiciones.json) se consulta por identificador de trazado junto con el emblema de destino. Los datos separan longitud en metros, clima, superficie, circuito o tramo y luz. Hay 12 tramos y 11 circuitos. Los detalles y límites de las etiquetas figuran en [Condiciones.md](Condiciones.md).

## Progreso por etapas y clasificación

El [módulo de etapas](etapas.js) se puede incrustar como script clásico en la demo. La cabecera enseña la etapa actual y el total. Cada etapa permite consultar el tramo y las marcas de quienes lo corrieron. Los puestos y tiempos aún desconocidos se dejan vacíos. Se mantienen los identificadores de NOVA.7, Mika, HACHI y el jugador a través de todas las mangas.

**Copas.** Cada manga asigna 12, 9, 7 o 5 puntos. La tabla general ordena por puntos acumulados. En caso de empate, gana quien haya invertido menos tiempo total, con precisión de un milisegundo. Si el tiempo también coincide, decide el puesto de la última manga. La clasificación general determina el pago. En el ejemplo de Club, el jugador retoma la manga 2 de 3 en segunda posición con 9 puntos, por detrás de NOVA.7. Dos victorias más le darían la copa con 33 puntos.

**Torneos.** El corte individual se supera igualando o mejorando el tiempo objetivo. Cada intento se conserva y un fallo permite repetir sin otra cuota. Los dos pilotos más rápidos de la semifinal pasan al duelo. Los tiempos de fases diferentes se mantienen separados. El ganador del duelo queda primero y su rival segundo. Los eliminados conservan el tercer o cuarto puesto de la semifinal. Si el jugador cae ahí, la final queda sin disputar y el campeón pendiente. La vista de torneo omite la columna de puntos.

**Simulación.** Las marcas de referencia son las del Silver S15 de serie en [el banco de conducción](../04-Conducción/Mediciones.csv). Para elegir puestos reproducibles, el ensayo usa la marca de referencia para P1 y suma 4,5 %, 8,8 % o 13,7 % para P2, P3 o P4. El corte se ensaya dos segundos por debajo o tres por encima del umbral. Son tiempos simulados y no deben alimentar récords reales. Solo en el ejemplo de interfaz se reconstruyen las etapas de un antiguo `run={i,leg,points}` sin historial. Se identifican con `restored:true`. Una partida real anterior sin todas las marcas conserva sus puntos y desempata por la última manga, sin inventar tiempos.

### Contrato para la interfaz

```js
// Al abrir el panel. El evento e contiene k, i, tracks y cut si es un torneo.
const vm = PRLEtapas.vista(e, run);
// Al confirmar el resultado, usar el token capturado al abrir la salida.
const paso = PRLEtapas.avanzar(e, run, resultado, vm.token);
if (!paso.duplicate) {
  run = paso.run;
  const panel = PRLEtapas.vista(e, run);
  // Guardar junto con el recibo. Si paso.finished, archivar el panel y liberar la plaza.
}
```

- `run.entryId` debe identificar cada inscripción, incluso si se repite una misma competición. `run.leg` y `vm.stage` empiezan en cero. La interfaz muestra `vm.stage+1` de `vm.rounds.length`. Cada ronda contiene `trackId`, `name`, `status`, `rows`, `target` y los `attempts` de corte. Los estados posibles son `done`, `current` y `future`.
- `vm.rows` muestra la clasificación. `vm.rounds[i].rows` recoge la manga concreta. Cada fila identifica piloto, puesto, puntos si corresponde y segundos. `vm.champion` contiene el ganador confirmado o `null`. El mánager puede consultar `vm.rounds[0].attempts` y su último resultado.
- `resultado` admite un puesto, `'win'`, `'out'` para tercero en semifinal, `'pass'`, `'fail'` o `{seconds}` para corte. Con `{rows:[{id,seconds},…]}` se clasifican directamente los tiempos proporcionados. `paso.run.history` incluye cada intento válido una vez. Repetir el mismo token devuelve `duplicate:true`. Un token de otra inscripción se rechaza.
- La demo calcula el resultado y lo entrega a su interfaz. En la prueba de enlace con el candidato, `g.settle(intento.id,{complete:true,rows:paso.round.rows})` calcula el premio y la XP. Solo una ruta debe liquidar el resultado. El piloto que pasa a la final se identifica mediante `intento.finalist`, aunque en el motor el coche del adversario ocupe la primera plaza de IA.

[Las pruebas de etapas](etapas.test.mjs) contrastan la tabla con los recibos en 36 recorridos de copa y 18 de torneo. Incluyen un desempate por un milisegundo, reintentos, eliminación, recarga y rechazo de resultados incompletos o duplicados.

## Miniaturas en Diarias

El emblema muestra el modo, el distintivo del destino identifica el rally y cada miniatura representa una plaza. Se corre con el mismo modelo. La ficha del crono muestra solo al jugador. El duelo muestra un rival y al jugador. La rápida muestra tres rivales y al jugador. Resaltar «Tú» en la última plaza.

[parrilla.mjs](parrilla.mjs) usa el identificador de guardado elegido al consultar la ficha. Al iniciar, el intento fija el modelo. Cambiar de coche antes de salir requiere actualizar la vista previa. Consultar una parrilla no inicia una carrera ni cambia el saldo.

```js
const item = g.daily().items[0];
const vehicleId = 'fairwind';
const previa = parrillaDiaria(item, vehicleId);
// Solo al confirmar la salida
const intento = g.begin(item.id, vehicleId);
const parrilla = parrillaDiaria(intento);
```

Cada plaza expone `id`, `slot`, `isPlayer`, `vehicleId`, `model` y `name`. Para Silver S15 el juego llama a `workshopThumb('fairwind','meta')`. La demo usa el modelo 3D `s15` para buscar la imagen. El nombre identifica el coche y la función no inventa pilotos ni pinturas. Un crono entra en `practice`. El normalizador interno de `resolvePlayground` usa un valor de reserva de 12 en el contador de carrera. El motor monta un solo vehículo en ese modo.

El comando `node comprobar-parrilla.mjs /ruta/a/RoadRushers` contrasta el orden, el modelo y la identidad de cada plaza con `resolvePlayground`, `RaceSession` y `raceGridVehicles` originales. La prueba cubrió 300 parrillas, 700 plazas, 100 modelos con su miniatura de serie y los 23 rallies.

## Decisiones que conviene validar

- **Ritmo de colección.** El coche se concede al completar la primera edición de cada copa, incluso fuera del podio. Reservaría las diferencias de rendimiento para los CR y una insignia de podio. No regalaría un segundo coche en la copa de bienvenida. La Copa Club posterior entrega el rival de la bienvenida, Borough o Silver. A 8 de 10 cartas llegan solo dos. Con el modelo ya en propiedad, se reciben una vez tantas cartas de mejora como costaba desbloquearlo. Otra edición no duplica esa entrega.
- **Acceso.** La ruta propuesta es Club, Bosque, Lagos, Desierto, Invierno, Montaña, Brasil, Japón y Mundial. Cada nueva copa exige haber completado la anterior y alcanzar el umbral de XP. El préstamo reglamentario evita exigir otro coche. Club Open, Rally Internacional y Rally Mundial siguen el acceso a Club, Lagos y Brasil.
- **Premios.** Se mantienen las nueve cuotas del ensayo, equivalentes a la entrada de un antiguo duelo de su tema. Ganar una copa paga **×3 bruto y ×2 neto**. Por ejemplo, Invierno cobra 1.000 CR y el primer puesto entrega 3.000 CR, dejando una ganancia de 2.000 CR. El segundo, tercer y cuarto puesto conservan sus premios. Club Open sigue cobrando 300 CR y entrega 1.000 CR al ganador. Una victoria limpia en Club suma 160 XP y en el Open 280 XP.
- **Un único rango visible.** Se conservan los 35 rangos y emblemas originales ligados a la XP acumulada. Con 420 XP se muestra **Aficionado 4**, a 180 XP de Aficionado 5. La barra avanza un 10 % entre los umbrales de 400 y 600 XP. El rango culmina en PHANTOM a los 15.000 XP. La XP sigue sumándose y permite abrir destinos posteriores. La IA de campaña se ajusta entre pruebas tras tres resultados extremos consecutivos y queda fija al inscribirse. El ensayo de licencia competitiva queda aparte, sin intervención en la interfaz, la IA ni el emparejamiento.
- **Sin presión de completar quince carreras.** El primer bloque debe dar una sesión satisfactoria. Los otros dos amplían las opciones de quien quiere quedarse. Mantendría el bono fuera de ese requisito. El duelo diario es una prueba de campaña contra IA. Otorga XP también si se pierde.

## ¿Una copa gana más que el torneo de su categoría?

[Resultados de las nueve copas](Copas.csv) · [480 comparaciones por modelo](Copas-por-coche.csv)

Cada par usa el mismo coche elegible de serie en la copa y en el torneo de su categoría. Se simula una victoria completa, incluido el primer intento válido de clasificación. Se cuenta el tiempo de conducción y se resta una única cuota. La columna final es la mediana de los cocientes de CR netos por minuto de cada par. Un factor superior a 1 favorece a la copa.

| Copa | Entrada | P1 bruto | P1 neto | Torneo equivalente | P1 neto torneo | Factor CR/min |
|---|---:|---:|---:|---|---:|---:|
| Club | 100 | 300 | 200 | Club Open | 700 | 0,43× |
| Bosque | 200 | 600 | 400 | Club Open | 700 | 0,45× |
| Lagos | 400 | 1.200 | 800 | Internacional | 2.800 | 0,51× |
| Desierto | 700 | 2.100 | 1.400 | Internacional | 2.800 | 0,42× |
| Invierno | 1.000 | 3.000 | 2.000 | Internacional | 2.800 | 0,72× |
| Montaña | 1.500 | 4.500 | 3.000 | Internacional | 2.800 | 0,54× |
| Brasil | 2.200 | 6.600 | 4.400 | Rally Mundial | 7.000 | 0,68× |
| Japón | 3.200 | 9.600 | 6.400 | Rally Mundial | 7.000 | **1,40×** |
| Mundial | 4.500 | 13.500 | 9.000 | Rally Mundial | 7.000 | 0,58× |

**Japón concentra el riesgo de repetición.** Los 54 modelos admitidos ganan más CR por minuto en Japón que en Rally Mundial. Si añadimos 20 segundos hipotéticos por salida, la mediana todavía alcanza 1,31×. Montaña y Mundial pagan más por victoria que sus respectivos torneos, aunque requieren más tiempo. Los torneos dan más XP por minuto en los 480 pares. Los coches pueden entrar en más de una categoría. El número de pares no representa jugadores distintos. Se excluyen el valor del coche único, las cartas, el tráfico y los fallos de clasificación.

**Emisión de CR.** Por cada 100 CR de entrada, los puestos primero a cuarto cobran 300, 120, 100 y 50 CR. Con un 25 % de probabilidad por puesto, la ganancia media pasa de 5 a **42,5 CR por inscripción** frente al anterior premio de 150 CR. Con esa misma hipótesis, los torneos dejan 33,3 CR por cada 100 de entrada. Quien gana una vez y queda último otras cuatro recupera exactamente las cinco cuotas. Las cifras miden emisión potencial, no demuestran inflación en las cuentas reales.

Mantendría el ×3 durante el ensayo. Vigilaría saldo y gasto tras repeticiones, victorias reales por categoría y qué proporción de pilotos vuelve a Japón tras conseguir el coche. Si desplaza al torneo, probaría añadir una manga temática a Japón conservando el premio anunciado. Si la duración de Japón aumentara en igual proporción para cada modelo, haría falta aproximadamente un 40 % adicional para igualar la mediana del rendimiento de Rally Mundial. No se ha modificado el trazado ni las tarifas de torneos.

## Un incentivo que corregiría antes de integrar

El tiempo en pista cambia el valor de una recompensa. [Ritmo.csv](Ritmo.csv) cruza el candidato con el banco de conducción. Se compara la victoria perfecta en torneo frente a repetir la carrera gratuita del oasis con el mismo modelo de serie, en propiedad y sin tráfico. Se resta la inscripción una sola vez. Son escenarios con el piloto de prueba y puestos impuestos. El tiempo de pista tampoco cambia al suponer un cuarto puesto.

| Torneo y progreso | CR netos por minuto al ganar el torneo | CR por minuto al ganar la libre | Ventaja de la libre con 20 s adicionales por salida |
|---|---:|---:|---:|
| Club Open · Club | 319 | 353 | 0,88× |
| Rally Internacional · Lagos | 590 | 383 | 0,41× |
| Rally Mundial · Brasil | 1.005 | 2.147 | 1,27× |
| Rally Mundial · Mundial | 1.005 | 4.391 | 2,59× |

Las dos columnas centrales solo cuentan conducción. La última añade 20 segundos hipotéticos por salida para comprobar la sensibilidad a las pantallas y repeticiones. No son tiempos observados de menú.

En Mundial, una victoria completa con el Venom 92 da 7.000 CR netos en 417,74 s. Una vuelta libre de 21,52 s da 1.575 CR porque el pago copia la mayor entrada abierta. Con ese tiempo de pista bastarían 361 CR para igualar el rendimiento por minuto del torneo. Incluso el último puesto de la libre paga 900 CR. También da 112 XP/min frente a 40 XP/min del torneo.

Mantendría siempre una carrera gratuita. Ajustaría su pago ordinario a la duración de referencia del trazado. El tiempo real del piloto no debe premiar dar rodeos. Probaría una ayuda temporal para financiar una entrada si el saldo es insuficiente y mediría si comprar mejoras justo antes de correr permite explotarla. Antes de cerrar cifras, comprobaría si los torneos siguen siendo la mejor fuente de CR y XP por minuto después de contabilizar derrotas y tiempos de menú.

## Perfil y marcas

`leerPerfil(estado,{pilotoId,escuderia:currentTeam(),competicion:controller.snapshot()})` devuelve una vista de solo lectura con `piloto`, `escuderia`, `experiencia`, `rango`, `garaje`, `resultados`, `marcas` y `clasificacion`. Admite los datos locales aunque no exista conexión. Las marcas por vuelta de `recordDetails` conservan el contexto. Las de `records` sin modelo se quedan sin modelo. Cada crono del ensayo compara el mismo rally y coche de serie. El historial reciente conserva diez resultados visibles de un máximo de cincuenta.

`rango` expone `nombre`, `nivel`, `color` y `emblema`. La ruta real, por ejemplo `assets/prl/ranks/04-aficionado-4.webp`, se resuelve contra la URL base del juego. El piloto tiene un único emblema de rango y una barra de XP. `escuderia.escudo` identifica al equipo y se puede cambiar sin alterar el rango.

Los puestos de copa son locales. Un puesto oficial exige la fila `leaderboard.self` del piloto autenticado y del mismo reto vigente de contrarreloj, con reglas compatibles y una marca válida. Sin esa evidencia, el selector indica «Sin marca». Nunca utiliza estimaciones de IA. La escudería conserva nombre, colores y escudo. Los identificadores estables requieren una fuente de identidad. No hay afiliación, servidor de clanes ni clasificación mundial general en este prototipo.

## Integración y verificación

1. Leer y validar el guardado original. Ejecutar una sola vez la migración de Garaje antes de abrir `new Campana(estado,{resolverPremio,score,today})`. Inyectar la puntuación real de cada coche preparado mediante `score(estado,id)`. Sin ese adaptador se ensayan los modelos de serie.
2. Consultar `list('cup')`, `list('tournament')`, `activeRuns()`, `daily()` y `profile`. Una competición antigua o un Open de bienvenida pagado y aparcado conserva su plaza. Se reanuda y liquida en el motor original, manteniendo las reglas con las que se pagó. Los accesos previos se respetan sin convertirlos en victorias nuevas.
3. Conectar `enroll`, `begin`, `settle`, `cancel` y `retire` al sistema de transacciones y revisión entre pestañas. Guardar la nueva partida junto con el recibo de Garaje. Conservar el Pase, el bono y la telemetría en una sola ruta de liquidación. La maqueta aún no persiste esos cambios en el juego.
4. `licencia-ensayo.mjs` prueba por separado un Elo experimental con K de 24 ante resultados ficticios de IA o humanos. Trabaja únicamente con una puntuación y una secuencia, y rechaza guardados del juego. Queda abierta la decisión de si un futuro competitivo necesitará esta métrica. No se ha implementado PvP ni una autoridad de resultados.
5. Verificar [Garaje, Tienda y Pase](Conservación.md) antes de conectar el prototipo y después de migrar una copia de prueba.

En esta carpeta, con Node 25, `node copas.mjs --comprobar` verifica los dos CSV de copas. El comando `node ritmo.mjs --comprobar` verifica la comparación de incentivos frente al CSV de Conducción. El comando `node --test *.test.mjs` ejecuta las pruebas de Campaña, Perfil y enlace con Garaje. `node extraer-datos.mjs /ruta/a/RoadRushers --comprobar` contrasta el catálogo con la revisión de referencia. El extractor revisa los 23 trazados mediante `resolvePlayground`, los 100 modelos, nueve destinos, tres torneos y los 35 rangos con sus archivos WebP. La referencia es el árbol Git compartido por c21ea04 y b8e4cfd. Los ensayos usan resultados sintéticos y no miden retención real.
