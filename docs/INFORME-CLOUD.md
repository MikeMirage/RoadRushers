# Pocket Racing League · Informe de continuidad para Cloud

Continuidad sobre el taller integrado en #51. Consulta el [reparto de las sesiones](COORDINACION.md). Este informe describe el código en este árbol. Comprueba el flujo de Pages del commit de main para saber qué revisión está desplegada.

## Dirección táctil

Los perfiles sin preferencia guardada empiezan con Joystick flotante. En Opciones → Controles se conservan Dos zonas y Trackpad. El giro depende del desplazamiento lateral desde el primer contacto. Un segundo dedo frena. Si se levanta el primero, el que queda toma el control en posición neutra. Comprobar con `node --test tests/touch-controls.test.js tests/preferences.test.js`.

## Bienvenida y cuenta de la alfa

En perfiles nuevos la bienvenida v3 arranca con un duelo y dos carreras de ocho pilotos con coches prestados. Terminar las tres en cualquier posición entrega una sola vez el Evo Rally con vinilo Founders Edition, 10.000 CR y 50 gemas. La entrega se puede retomar si se interrumpe. Las partidas v2 conservan su itinerario anterior. El invitado puede copiar su progreso al registrarse. En Perfil → Mi cuenta se puede revisar la sincronización, gestionar la contraseña y cerrar sesión. Para probar el retorno, abre la misma cuenta en otro navegador y verifica coche, saldo y copa. Comprueba también el reintento sin caché y el aviso al salir con cambios pendientes. La recuperación por correo sigue pendiente de validación SMTP.

El [calendario de los tres pases](economy/pocketpass-live.md) comienza el 25 de diciembre de 2026 a medianoche de Madrid y usa la fecha del dispositivo. Turbo es una vista previa. Las [estadísticas opcionales](alpha-events.md) empiezan desactivadas y requieren la migración alpha_events en Supabase. Las vistas de análisis son privadas. No se debe incorporar una clave de servicio a la aplicación web.

## Interfaz de Carrera y Perfil

El rango de piloto da acceso a la licencia desde Perfil. Marcas enlaza con Copas y mantiene Torneos separado. Cronos usa el calendario de rally. Entrenar abre Libre con el circuito seleccionado. Turbo Pass sigue en vista previa.

La preparación muestra la puntuación del coche en parrilla. Las nuevas mejores marcas guardan esa puntuación para conservarla tras cambiar piezas. Las marcas antiguas sin puntuación conservan su tiempo y coche. Mantener las claves de guardado y la compatibilidad con inscripciones anteriores.

## Contraseñas de la beta web

El registro mantiene el correo sin verificar y pide repetir la contraseña de ocho caracteres como mínimo. Desde Iniciar sesión se solicita un enlace de recuperación. Mi cuenta permite cambiar la contraseña con la actual. La vuelta de Supabase a `https://pocketracingleague.com/` usa el fragmento de recuperación del flujo implícito. La entrada de Pages lo retira antes de abrir el marco de escritorio. Las sesiones temporales quedan en memoria y separadas del guardado del piloto.

Antes de cerrar la prueba de entrega, verificar en el dominio publicado con una cuenta de prueba el cambio, el rechazo de la contraseña anterior, el enlace ya usado y la conservación de la partida. Evitar capturas de enlaces y credenciales. El correo de recuperación es independiente del consentimiento para novedades.

## Economía D+ v0.1 Alpha

[Economy Lab](https://mikemirage.github.io/RoadRushers/economy.html) · [Informe](https://mikemirage.github.io/RoadRushers/economy.html#informe) · [Reglas y reproducción](economy/dplus-alpha.md). Sustituye costes antiguos, objetivos de coche y sobres fijos. El taller y las carreras consultan la misma tabla que el simulador. Los cambios en el laboratorio son locales y el pase adicional es hipotético.

## Identificación en carrera

Se ha retirado el arco rosa bajo el coche del jugador. Se mantienen los nombres de los rivales y el minimapa.

## Licencia de piloto y copas territoriales

La licencia equivale al rango del piloto. Carrera y Perfil muestran los ascensos de abajo arriba. Los galones identifican al piloto y los escudos territoriales identifican las copas. El acceso a las 24 competiciones se calcula en `src/pilot-license.js` con los rangos de `src/driver-rank.js`. Se mantienen los derechos previos, las inscripciones y la invitación del tutorial. Coche, saldo y clasificación se comprueban al participar. El dominio se sigue registrando.

Las nueve copas gratuitas se abren al acumular 600 XP (Club), 2780 (Bosque), 3430 (Lagos), 7030 (Desierto), 9850 (Invierno), 15160 (Montaña), 23000 (Brasil), 55430 (Japón) y 123080 (Mundial). Cada una tiene tres mangas para cuatro coches. Se conservan las cartas y XP por manga y se paga por clasificación final, sin bono adicional de primera copa. Ver `tests/pilot-license.test.js` para umbrales, recarga y liquidación.

## Navegación, Libre y pase de temporada

La decisión de Miquel del 22 de diciembre sustituye la botonera del prototipo [Journey](https://github.com/MikeMirage/RoadRushers/tree/88dace4/prototypes/journey). Se mantienen cinco botones iguales, de izquierda a derecha **Perfil · Libre · Carrera · Garaje · Tienda**. El pase se abre desde Carrera. Las vistas secundarias conservan activa la sección de procedencia.

- **Perfil** reúne la ficha, el rango por XP, la licencia, la escudería y las marcas. El garaje y la tienda conservan sus secciones y sus compras.
- **Libre** permite probar coches de serie, incluidos los que faltan en la colección. Se escoge clase y modelo, y después localización y circuito. Ambas selecciones se pueden cambiar por separado. El catálogo de esta revisión tiene 100 coches de 12 marcas, 52 pistas de base y 23 adicionales en la compilación web con Lombardia y GP Pocket. También se incluyen los circuitos locales válidos. La vuelta de práctica usa su propio contexto de tiempos. No cobra inscripción ni concede propiedad, premios, XP o carreras de pase.
- **Carrera** presenta el siguiente paso de la ruta o la competición guardada. La portada reúne emblema, trazada, paisaje y puntos de progreso. «Ver etapa» abre el detalle. El pase adelanta al bono diario al haber premios por recoger.
- **Diarias** abre tres tandas sucesivas de cinco pruebas gratuitas. Cada tanda combina un duelo, dos carreras y dos cronos en el orden que elija el piloto. Solo cuentan las salidas desde Diarias terminadas ese día. Tras las cinco metas, abrir el sobre estándar entrega una selección aleatoria y da paso a la siguiente tanda. A medianoche local caduca el progreso parcial. Un sobre ya ganado queda disponible hasta recogerlo. El bono diario y la invitación de «Hoy» siguen separados.
- **Pendientes de producto**. La liga guarda una sola competición en curso. Para alternar copas y torneos queda separar sus inscripciones y conservar pagos y progreso por evento en `src/league.js`. Las Diarias ya admiten una copa en pausa. El bono sigue contando siete visitas acumulables. Quedan por definir la racha ampliada, los premios desde el día 7 y el coche del día 15. Turbo y los packs de créditos siguen en vista previa. Los QR abren pistas y sectores, con el reto compartido y los créditos por invitación pendientes de validación.
- **Pase** tiene una recta ascendente de ocho hitos, con el coche en el progreso actual y casillas cuadradas a ambos lados. «Recoger todo» abona los hitos gratuitos disponibles en una transacción con un recibo por hito. Turbo es una vista previa. Se mantienen los premios definidos en `src/season.js`. Los coches de cabecera son ilustraciones de temporada.

Para verificar la transición usar una partida de prueba tras el tutorial, abrir una copa, terminar una manga y consultar «Ver etapa». Volver, probar un coche bloqueado en Libre y salir. Verificar que se mantienen el saldo, la colección y la etapa. Cobrar en el pase y recargar para comprobar que no se repiten los abonos. Los enlaces web `?abrir=carrera`, `?abrir=libre`, `?abrir=perfil` y `?abrir=pass` permiten revisar cada vista directamente. Las pruebas de navegación y cobro están en `tests/career-menu.test.js` y `tests/season.test.js`.

## Entregas recuperadas del Mac

- **Reaparición.** Se mantiene el tiempo previo de rescate, incluida la caída al agua y la pulsación manual. Una vez en pista hay control inmediato, sin los 3 s de parada. Durante 1 s el coche parpadea y atraviesa otros vehículos. Si dos carrocerías siguen solapadas se espera a la separación de esa pareja. El terreno continúa activo. Con movimiento reducido se conserva la protección sin destellos. Las reglas se comprueban en `tests/race-revival.test.js`.
- **Pistas y entorno.** Aproximación y llegada al faro de Formentor, reflejo corto de los pilotos sobre mojado, huellas adaptadas al firme, humo con viento y chispas según el contacto de cada rueda. La pausa, cámara y opciones mantienen la imagen nítida. El [estudio de paletas](../studio/paletas-biomas.html) recoge referencias de color, incluidas propuestas de biomas.
- **QR.** [Generador de carteles](../studio/qr/README.md) con 49 pistas, 87 sectores y 270 enlaces. Pages lo sirve en [Compartir](https://mikemirage.github.io/RoadRushers/compartir/). El tiempo escrito forma parte del cartel y del texto. No se transfieren partidas ni se conceden CR.
- **Dirección de eventos.** Ejecuta `node studio/eventos/bundle.mjs` y abre `artifacts/direccion-eventos/PRL-Eventos.html`. La previsualización incluye salidas, finales, pantallas LED y podios. Es un laboratorio de dirección, separado de las secuencias ya implementadas en carrera. Prueba con `node --test studio/eventos/direccion.test.js`.

### Pilotos en carrera y Cine

En Taller → Mejoras → Estilo → Piloto y en Equipo del visor se elige la equipación para todo el perfil. Predeterminada adapta el mono y el casco de serie a la skin activa de cada coche. Personalizada usa los tres colores de la escudería. Los mecánicos siempre visten los colores de la escudería. Queda pendiente incorporar al taller la personalización y las mejoras del casco.

El coche del jugador lleva piloto en los 100 modelos. La dirección, los pedales y el cambio siguen la conducción. Los coches abiertos conservan sus propios mandos. Cuando no hay palanca, ambas manos siguen al volante. Los rivales y el fantasma prescinden del esqueleto animado.

Con Vite, abrir `studio/p2/pilot-study.html` para revisar el encaje o `studio/p2/?car=velo&vista=cine&ubicacion=dia` para ver el Kobra en Cine. En localhost, `/?track=world-sahara&play=practice&camera=chase-center&car=velo` permite probarlo en pista. Añadir `&piloto=0` permite comparar el rendimiento en carrera. Queda pendiente medir los FPS en un móvil físico. El taller del juego reúne las mejoras en Mecánica, Ruedas, Carrocería y Estilo. Ruedas → Frenos permite personalizar gratis el color de las pinzas con discos mejorados. Los niveles del Club, el tutorial y los precios se mantienen. Los desbloqueos nocturnos de la [maqueta](../prototypes/taller-areas.html) siguen pendientes.

## Prototipos conservados en ramas propias

| Rama | Qué contiene | Cómo retomarla |
| --- | --- | --- |
| [docs/simulador-economia-prl](https://github.com/MikeMirage/RoadRushers/tree/docs/simulador-economia-prl/docs/economy/simulador) · `e6e15f6` | Estudio y simulador, 36 recorridos con seis cortes por recorrido. | En su propia rama, `node docs/economy/simulador/banco.mjs 1 figura doble`. Depende de las reglas históricas de `a7ceb78`. |
| [feat/prototipos-arcade](https://github.com/MikeMirage/RoadRushers/tree/feat/prototipos-arcade) · `c6e7a71` | Lince 27 con V4, montaje independiente y pruebas en `lab/` | Desde esa rama, `npm ci` y `node studio/arcade/build.mjs`. Abre `output/arcade/index.html`. |
| [feat/parrilla-especiales](https://github.com/MikeMirage/RoadRushers/tree/feat/parrilla-especiales) · `eb8d2ba` | Archivo de seis commits con Recreo 12, Sorbet Pop, Metro V8, Sabai 3, Landau 36, Axol Giro y Pipo 07 | Consultar los modelos y sus pruebas en esa rama histórica. La parrilla activa se mantiene en 100 coches. |

Para consultar una rama sin cambiar de proyecto ni tocar el trabajo en curso, por ejemplo, usa `git fetch origin feat/prototipos-arcade` y `git worktree add --detach ../prl-lince FETCH_HEAD`. Si retomas una idea de estos prototipos, transfiere los cambios concretos sobre el catálogo actual. La [rama de miniaturas de competición](https://github.com/MikeMirage/RoadRushers/tree/feat/miniaturas-de-competicion) conserva los encuadres de coches.

## Por dónde empezar

1. Partir de la última revisión de main que contenga este archivo. Consultar primero los cambios posteriores con `git log -10 --oneline`. Los parches históricos de vehículos y las ramas antiguas quedan como referencia. La vista técnica de #41 ya estaba integrada.
2. Usar Node 24, `npm ci` y `npm run dev`. Para probar el taller, elegir Silver S15 y comparar primero el coche de serie con el mismo coche modificado. Para reglas de compra usar un perfil de prueba del jugador. Developer permite probar sin gastar y no reproduce esa transacción.
3. Separar las pruebas del juego base de las de Pages. La edición web aplica cambios de conducción adicionales al compilar. El último apartado detalla la comprobación.

## Taller y vehículos

La parrilla alcanzó 100 coches jugables en #16. La dirección artística prioriza siluetas legibles en móvil, proporciones de juguete, nombres ficticios, ópticas precisas y capós limpios. Para nuevas carrocerías consultar [TALLER](../studio/p2/TALLER.md) y [dirección técnica](../studio/DIRECCION-TECNICA.md). Mantener los identificadores de colección y la compatibilidad con partidas. El modelo visual y la plaza del jugador pueden diferir.

| Área | Estado y decisión | Código de referencia |
| --- | --- | --- |
| Piezas internas | Rayos X y Detalle para las piezas ocultas. El turbo se muestra dentro. Escape y pinzas se inspeccionan desde fuera. | `src/garage-cutaway.js`, `src/garage.js` |
| Carrocerías especiales · prototipo | El nivel 3 de Silver S15, Evo Rally, Júlia QV y Badlands R monta Drift 15, Rally Max, Turismo Q y Trophy R. Cada kit ofrece dos diseños y conserva la skin guardada bajo la pintura. Salidas y techo independientes en estos cuatro modelos. Los efectos de nitro requieren carga. Opciones cosméticas nuevas gratuitas en esta prueba, sin cambiar prestaciones ni el precio del kit. | `studio/p2/special-kits.js`, `parts.js`, `fitment.js`, `power.js`, `tests/special-kits.test.js` |
| PRL-ART | Prueba desactivada. El taller y las carreras utilizan el montaje normal del Silver incluso si una partida guardaba SUPABULLISH o Killa33. | `studio/p2/silver-art.js`, `src/workshop-store.js` |
| Parabrisas | Banda opcional gratuita con piloto, escudería, ambos o sin texto. Permite personalizar emblema y colores. Los rótulos de Cine son independientes. | `studio/p2/windscreen.js`, `src/garage-shop.js` |
| Acabados | Iridiscente, carbono, holográfico, mate, brillante y metálico sobre el color base. El reflejo superior combina cielo y horizonte en carrera. Pegatinas de rayo, doble banda y damero. Faros de color, LED de freno, llantas XL, aro LED y spinners. | `studio/p2/parts.js`, `anime.js`, `src/garage-card-art.js` |
| Reparación | El garaje y la salida siguiente conservan solo roces y abolladuras leves en la pintura del coche propio, una marca por cara. Cristales y piezas se restauran al terminar. Reparar cuesta 5 CR con un toque y mantiene la suciedad. Lavar conserva los golpes. Las prestaciones se recuperan al terminar la carrera. | `src/garage-repair.js`, `src/rally-car-damage.js` |
| Lavado | Un toque cuesta 5 CR. La película de polvo del asfalto seco, el barro y la nieve comparten medidor por coche. El lavado recupera el acabado y da un destello breve a las pinturas brillantes. | `src/car-wash.js`, `src/wash-effects.js` |
| Habitáculo | Puntos locales en metros, +Z hacia el morro. Asientos, volante, salpicadero, palanca, cabeza y ojos. Se conservan 10 interiores propios, incluidos los monoplazas. Para los otros 90 se genera una malla al inspeccionar la jaula. | `car.cockpit`, `studio/p2/cockpit.js`, `src/garage-cutaway.js` |

### Prestaciones y economía

- Nitro Sprint y Doble carga aportan un 12 % o 20 % durante 1,2 s al salir de un derrape válido de al menos 0,35 s. Hay 4 s de recarga. Comprobar acelerador, frenada, contacto con el suelo y sesiones homologadas en `src/rally-drive.js`.
- El arco trasero y la jaula integral reducen el daño por impacto un 15 % y un 30 %. Los paneles ligeros y el carbono reducen la masa un 2 % y un 4 %. Son mejoras con CR y se pueden volver a montar gratis una vez adquiridas. No extender esta regla automáticamente a piezas anteriores que consumen cartas.
- La lista de motores de fábrica en `studio/p2/power.js` restringe Motor, Turbo y Nitro según modelo y plaza. Se mantienen los niveles del Club, el escape y las llamaradas. Los eléctricos quedan excluidos del nitro. Revisar también `src/car-progression.js`, `economy-config.js` y `race-damage.js` antes de cambiar el equilibrio.
- En la colección se desbloquea el vehículo al reunir sus cartas sin carreras extra (#47). Se conservan las clases por rendimiento, las fichas foil con profundidad al inclinar el móvil (#48–49) y la escala corregida de mecánicos (#50). El módulo AR fue retirado en #45.

## Trabajo de las otras áreas que afecta al taller y a las carreras

- **Audio y servicio.** `src/powertrain.js` y `studio/p2/gearbox.js` comparten los datos de motor y caja. Revisar Cine y conducción por separado. Hay capas de motor, cambios, rodadura, suspensión, golpes, piezas desprendidas, herramientas y lavado. La suciedad persiste por plaza. El lavado cuesta 5 CR y limpia coche y suelo con agua y espuma. Los daños de carrera se reparan al finalizar. La suciedad es cosmética.
- **Rally y competición.** Rally corto, progresión de Club y revancha, identidad de rivales, puntuación de acceso y VS Fantasma. La física v0.1 alpha se introdujo en rallies mixtos de Brasil, Suecia e Islandia (#40). Se actualizaron el HUD, los gestos en iOS, los ajustes por cámara y el minimapa con ancho de pista (#39, #42, #43 y #46).
- **Escenarios y Cine.** Mallorca reúne Palma, Tramuntana, Pollença y Formentor. En el puerto se trabajaron la playa frente a la casa de los tres arcos, muelles, bañistas, kayaks y su contraplano. Incluye paseo cinematográfico de 76 s y mirador de Es Colomer (#19, #28, #30, #32, #33 y #42).
- **GP y web.** 22 circuitos Pocket, paradas, lavado, reparación y tribunas (#14 y #25). Lombardia Veloce y la edición Pro de Pages se integran mediante `studio/circuitos-reales/fuentes-web.mjs` y `integracion-web.patch`. En esta entrega se conciliaron los puntos del parche de economía y reinicio de conducción con las mejoras y el nitro.

## Qué queda abierto

- El piloto está activo en carrera y Cine. Las lunas del jugador usan un 36 % de opacidad de serie en coches cerrados y un 23 % en abiertos. Los cinco ajustes de opacidad del taller y el tinte se aplican también con el piloto visible. El 85 % heredado se interpreta como acabado de serie. Al salir de Cine se recuperan los cristales del garaje.
- Las ediciones PRL-ART del Silver quedan fuera del juego hasta nueva indicación. Los vehículos exóticos y Running Hamster siguen siendo ideas. Confirmar prioridades con Miquel.
- La revisión visual específica de esta entrega se centró en el Silver. Hay pruebas automáticas de anclajes para todo el catálogo. Falta revisión visual individual en todos los coches y en dispositivos físicos.

## Comprobaciones al retomar

~~~sh
node --test tests/{cockpit,garage-cutaway,silvia-s15,windscreen,workshop-store,team-workshop,race-damage,mobile-runtime-contract}.test.js
npm test
npm run build -- --config vite.pages.config.js --base /RoadRushers/
~~~

Comprobar el cambio de kit con llantas y alerón montados, la carga de partidas antiguas sin carrocerías experimentales, el guardado tras recargar, el cobro único, el nitro al salir de curva y el montaje de la jaula en Detalle. Verificar un supercoche y un eléctrico además del Silver. Comparar un plano de Cine, una carrera y un móvil en vertical.

Si se modifica código del paquete móvil, revisar las diferencias y actualizar solo los hashes afectados en `scripts/mobile-runtime-contract-pins.json`. Si cambia el catálogo de archivos, comprobar el recuento en su prueba. La compilación de Pages aplica el parche web en una copia temporal y falla si cambia su contexto. Validar ambos caminos antes de integrar.

## Prioridad de beta con jugadores

[PRL Accounts](PRL-ACCOUNTS.md) y [configuración de la beta](../server/cloud-beta/README.md). La compilación Pages incluye acceso por correo, invitado y sincronización. Libre separa tiempos de beta de las marcas verificadas. Comprobar la revisión de Pages y dos dispositivos físicos antes de ampliar el acceso.

## Portada web de la beta

La entrada de Pages para visitantes usa el vídeo local pursuit.mp4 con carreras de cuatro coches conducidos por IA y cámaras de juego. Con ahorro de datos o movimiento reducido se muestra una imagen hasta pulsar reproducir. El alta, la sesión y el guardado siguen en web/beta. Las plantillas de correo en [prl-mail](prl-mail/README.md) quedan pendientes de proveedor y validación de dominio.

## Bienvenida de la alfa

Supabase Auth envía la recuperación y el aviso de cambio a través de Brevo. La bienvenida usa la función prl-welcome con los secretos BREVO_SMTP_USER y BREVO_SMTP_PASS por TLS en el puerto 465. El HTML de alpha.json debe coincidir con docs/prl-mail/en/alpha.html. El alta en el boletín es independiente.

El trabajo prl-alpha-welcome queda pausado tras la instalación. Verificar el transporte sin enviar mediante select prl_private.dispatch_alpha(true) y comprobar el estado HTTP 204 en net._http_response para el request_id de prl_private.welcome_dispatch. Activar el trabajo desde Cron solo para la ventana aprobada y pausarlo al terminar la alfa. El envío filtra por fecha de alta desde started y exige perfil guardado. Un ticket de uso único autoriza la llamada interna. Los estados claimed y review requieren revisión antes de reintentar. No ejecutar el proceso Node en paralelo.

## Público y márgenes de rally · primera iteración

El rig compartido de `src/rally-fans.js` anima aplausos, brazos y zancada en el shader. Las rutas cortas se comprueban al construir el escenario. La evasión tiene en cuenta al jugador y, en los campamentos de rally conectados a `watchCar`, a los rivales de contacto próximos. Palma añade paseantes en cuatro grupos. La grada permanece en su sitio.

`src/roadside-kit.js` contiene los módulos de escena. `dressRoadside` en `src/rally-camp.js` selecciona emplazamientos y agrupa por sectores de 48 m. Sáhara tiene juncos, dromedarios decorativos y tiendas plegables. Noruega incorpora motos de nieve y público abrigado. Ambos y Reunión tienen puestos con marcas ficticias y vallas. Los golpes se resuelven en `RallyInteraction` como efectos visuales que duran hasta el reinicio. No alteran los tiempos ni la conducción. El agua del oasis se limita al plano físico y el terreno aporta la franja de arena húmeda.

Prueba reproducible con `node --test tests/roadside-kit.test.js tests/rally-event.test.js tests/rally-interaction.test.js`. Revisar en dispositivo los FPS y las sombras de las extremidades. Los paseantes siguen trayectos cortos y los dromedarios son estáticos.

## Demo web del Silver

La ruta guiada, los límites del progreso temporal y el acceso del equipo a la encuesta se describen en [Demo Silver](DEMO-SILVER.md).


## Reto mundial · rama local de la alfa

[Diseño, fuentes y límites](competitivo/README.md). Acceso en Carrera o con `?abrir=mundial`. Depende de la migración `20261223225721_daily_world.sql` y de los perfiles de la beta. Mientras no haya servidor operativo, la práctica permanece separada. No activar premios ni presentar los tiempos como homologados. La geolocalización fina es un piloto interno y requiere revisión antes de abrirla al público.

### Garaje y rendimiento en la web

En Garaje, los favoritos son accesos directos. Mis coches reúne todos los vehículos propios y muestra filtros cuando hay varias categorías. Siguen Listos para adquirir y En descubrimiento.

En la edición web de Pages, las carreras con ficha de motor usan el mismo cálculo de fuerza y resistencia en tramos, circuitos compactos y Pro. La referencia de velocidad depende del modelo y la preparación. El ritmo ya no reduce la punta. Se mantienen los efectos de adherencia, frenada, pendiente, salida de pista, daños y la seguridad del carril de boxes. No se modifican las pruebas históricas de contrarreloj sin ficha. Para reproducir la configuración web en local usar vite.pages.config.js o el cargador pruebas-web.mjs. El banco compacto de referencia usa su calibración anterior.
