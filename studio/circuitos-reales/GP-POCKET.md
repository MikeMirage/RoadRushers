# GP Pocket

El [selector de circuitos](https://mikemirage.github.io/RoadRushers/test/gp/) permite deslizar la foto, abrir «Circuitos», cambiar el coche y salir a pista. El enlace conserva el GP y las opciones. En [Developer](https://mikemirage.github.io/RoadRushers/?abrir=developer), la portada abre el mismo selector. El desplegable de la tarjeta permite practicar, clasificar o correr con la selección del garaje de pruebas.

## Diseño y dimensiones

Cada vuelta parte de vértices dibujados en metros locales en `src/pocket-layouts.js`. El trazado, el perfil de alturas y el paisaje son originales de PRL. Del catálogo de investigación se usan aquí la variante y los metros de referencia para comprobar la proporción. No hay coordenadas de pistas reales ni modelos de otros juegos.

Se mide la línea central con el mismo muestreo 3D de `raceCircuit` empleado al conducir. El objetivo de distancia es del 20 % al 33,33 % de cada referencia. «Ancho» recoge el máximo de asfalto, «Desnivel» la diferencia entre cotas extremas y «Pendiente» el máximo absoluto del eje. Las cuatro magnitudes geométricas se redondean para esta tabla. La zona junto al muro de boxes conserva 12 m. Las frenadas con espacio previo se ensanchan antes de entrar en curva.

| GP | Inspiración y variante | Ref. (m) | Vuelta (m) | Proporción | Curvas | Ancho (m) | Desnivel (m) | Pendiente |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| [Sakura Spin](https://mikemirage.github.io/RoadRushers/test/gp/#sakura) | Suzuka · GP (2025) | 5807 | 1664 | 28,6 % | 12 | 17 | 16 | 8,1 % |
| [Caleta Royale](https://mikemirage.github.io/RoadRushers/test/gp/#caleta) | Mónaco · GP urbano (2025) | 3337 | 1107 | 33,2 % | 8 | 15 | 11 | 9,7 % |
| [Cumbre Bruma](https://mikemirage.github.io/RoadRushers/test/gp/#bruma) | Spa-Francorchamps · GP (2025) | 7004 | 2048 | 29,2 % | 12 | 17 | 32 | 12,5 % |
| [Freccia Rossa](https://mikemirage.github.io/RoadRushers/test/gp/#freccia) | Monza · GP (2025) | 5793 | 1794 | 31,0 % | 11 | 17 | 10 | 5,4 % |
| [Cascada Azul](https://mikemirage.github.io/RoadRushers/test/gp/#cascada) | Interlagos · GP (2025) | 4309 | 1345 | 31,2 % | 11 | 17 | 20 | 14,7 % |
| [Flecha Real](https://mikemirage.github.io/RoadRushers/test/gp/#flecha) | Silverstone · Grand Prix (2025) | 5891 | 1833 | 31,1 % | 12 | 17 | 9 | 3,7 % |
| [Vulkan Arena](https://mikemirage.github.io/RoadRushers/test/gp/#vulkan) | Nürburgring · Grand Prix (2025) | 5148 | 1546 | 30,0 % | 11 | 17 | 20 | 11,3 % |
| [Bosque del Lobo](https://mikemirage.github.io/RoadRushers/test/gp/#lobo) | Nürburgring · Nordschleife completa (2019+) | 20832 | 4650 | 22,3 % | 27 | 16 | 43 | 10,8 % |
| [Skyline Ridge](https://mikemirage.github.io/RoadRushers/test/gp/#outback) | Mount Panorama · Bathurst 1000 (2026) | 6213 | 1870 | 30,1 % | 12 | 17 | 37 | 13,2 % |
| [Coyote Drop](https://mikemirage.github.io/RoadRushers/test/gp/#coyote) | Laguna Seca · completo (2025) | 3602 | 1172 | 32,5 % | 9 | 16 | 16 | 15,3 % |
| [Étoile Express](https://mikemirage.github.io/RoadRushers/test/gp/#etoile) | Le Mans · 24 h con chicanes (2018) | 13626 | 2889 | 21,2 % | 11 | 17 | 14 | 4,0 % |
| [Molino Rosso](https://mikemirage.github.io/RoadRushers/test/gp/#molino) | Imola · GP (2025) | 4909 | 1396 | 28,4 % | 10 | 16 | 16 | 7,8 % |
| [Valle Veloce](https://mikemirage.github.io/RoadRushers/test/gp/#vespa) | Mugello · GP (2025) | 5245 | 1583 | 30,2 % | 9 | 17 | 26 | 15,5 % |
| [Marea Alta](https://mikemirage.github.io/RoadRushers/test/gp/#marea) | Zandvoort · GP (2025) | 4259 | 1387 | 32,6 % | 10 | 17 | 19 | 12,4 % |
| [Lago Garza](https://mikemirage.github.io/RoadRushers/test/gp/#garza) | Albert Park · GP (2025) | 5278 | 1521 | 28,8 % | 10 | 17 | 10 | 4,0 % |
| [Ámbar Nocturno](https://mikemirage.github.io/RoadRushers/test/gp/#ambar) | Sakhir · Grand Prix (2025) | 5412 | 1596 | 29,5 % | 11 | 17 | 16 | 12,6 % |
| [Costa Mosaic](https://mikemirage.github.io/RoadRushers/test/gp/#trencadis) | Barcelona-Catalunya · GP sin chicane (2025) | 4657 | 1458 | 31,3 % | 11 | 17 | 20 | 10,1 % |
| [Salto do Sol](https://mikemirage.github.io/RoadRushers/test/gp/#faro) | Portimão · Algarve (2025) | 4684 | 1479 | 31,6 % | 11 | 17 | 29 | 12,9 % |
| [Boucle Bleue](https://mikemirage.github.io/RoadRushers/test/gp/#bleu) | Le Mans · Bugatti (2025) | 4180 | 1271 | 30,4 % | 8 | 16 | 13 | 10,6 % |
| [Blitz Sprint](https://mikemirage.github.io/RoadRushers/test/gp/#blitz) | Nürburgring · Sprint Strecke (2025) | 3629 | 1186 | 32,7 % | 8 | 17 | 9 | 8,5 % |
| [Wald Trophy](https://mikemirage.github.io/RoadRushers/test/gp/#wald) | Nürburgring · Oldtimer (2025) | 4638 | 1462 | 31,5 % | 11 | 16 | 22 | 14,0 % |
| [Duna Solar](https://mikemirage.github.io/RoadRushers/test/gp/#sol) | Sakhir · Outer (2025) | 3543 | 1158 | 32,7 % | 7 | 17 | 11 | 10,8 % |

## Conducción

- Sprint a una vuelta, Gran Premio a tres, clasificación a una vuelta sin contacto y práctica libre. Se pueden combinar parrillas de 4, 8, 12 y 16 coches, cuatro niveles de rival y cuatro opciones de tiempo.
- Todos los participantes de una carrera del selector comparten modelo. Tu puesto inicial alterna entre los dos centrales. El motor Pro conserva el par, la resistencia y las mejoras de cada vehículo. En pista la velocidad alcanzable depende también de la salida de curva y de los metros de aceleración.
- En el Gran Premio de tres vueltas todos deben parar al menos una vez. En la primera puedes solicitar o cancelar la entrada con «Boxes» o la tecla B. Al iniciar la segunda, la parada se confirma automáticamente para quienes aún la deben. Los rivales escalonan su primera entrada y pueden adelantarla si hay daños. En carreras libres de cinco vueltas el plazo es la cuarta. En sprint, clasificación y práctica la parada de mantenimiento es opcional.
- Cada piloto dispone de un cajón propio, identificado por posición de salida, nombre, colores y emblema de la escudería. El límite de 60 km/h solo rige en la calle de boxes. La reparación y el lavado duran entre 2,5 y 8 segundos según el daño. El tiempo de espera para salir con tráfico se suma al de servicio. El coche vuelve a pista con la potencia recuperada y sin suciedad acumulada. Llegar al control de entrada con al menos un 70 % de daños sin pedir parada supone la eliminación. Los pilotos automáticos retoman su carril de salida durante 38 m antes de volver a atacar.
- Estas sesiones web son pruebas sin premios ni coste de entrada. Conservan el calendario y los guardados del rally. La compilación móvil nativa se mantiene separada.

## Desarrollo y comprobación

`src/pocket-gp.js` encadena rectas y arcos tangentes, crea el ancho variable y coloca las protecciones, los carteles de frenada, los pianos y los boxes. `src/pocket-scenery.js` y `src/pocket-props.js` combinan los materiales, la vegetación y el público del rally con el relieve y los elementos animados de cada paisaje. Las tres tribunas de `src/pocket-grandstand.js` comparten geometría, animación y dos niveles de detalle. `src/pocket-paddock.js` coloca y anima a los equipos en el cajón que utiliza la simulación. El menú recibe los nombres de los coches en la compilación y carga las portadas WebP bajo demanda.

Desde la raíz, con las dependencias instaladas, se pueden repetir las pruebas con estos comandos.

```sh
node --test tests/pocket-gp.test.js tests/lombardia-pro.test.js
node studio/circuitos-reales/prueba-garaje-pocket.mjs
node studio/circuitos-reales/prueba-pocket.mjs --completo
npm test
npm run build -- --config vite.pages.config.js --base /RoadRushers/
node studio/circuitos-reales/prueba-gp-web.mjs
node studio/circuitos-reales/prueba-gp-web.mjs --publicado
```

El ensayo de garaje arranca todos los modelos en todos los GP y completa una vuelta por modelo, distribuida entre los 22 GP. La simulación completa corre dos sprints, uno con el tiempo del circuito y otro con lluvia, y un Gran Premio de ocho coches con parada por pista. La prueba de navegador utiliza Chrome y `playwright-core`, cuya ruta se puede indicar con `PRL_PLAYWRIGHT`. Emula una pantalla táctil de 393 × 852. No mide la frecuencia de imagen en teléfonos físicos.

Para regenerar las fotos arranca `npm run dev -- --config vite.pages.config.js`. En otra terminal ejecuta `node studio/circuitos-reales/fotos-pocket.mjs` y añade los identificadores deseados si solo cambia parte del catálogo. Se puede indicar el puerto con `PRL_PORT` y un destino temporal con `PRL_CAPTURES`. La instrumentación de la cámara se aplica en el navegador de pruebas durante la captura.
