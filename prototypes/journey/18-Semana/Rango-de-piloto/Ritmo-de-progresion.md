# ¿Cuánto dura el rango de piloto?

Pocket Racing League · Revisión del 21 de diciembre de 2026 · [Versión analizada a91dca9](https://github.com/MikeMirage/RoadRushers/tree/a91dca915da35155211dbef84f142069661a306c)

**Aficionado 4 ocupa el puesto 4 de 35.** Se alcanza con 400 XP y se conserva hasta los 599 XP. El primer grupo tiene cinco niveles. El rango muestra experiencia acumulada. Para pasar de liga también hace falta dominio en los duelos y, según la liga, la licencia correspondiente.

## Primera semana con 20 pilotos automáticos

Tres de los 20 perfiles llegaron a Aficionado 4 en la primera visita. Al cierre de D7 ya lo habían alcanzado 18. Entre esos 18, las medianas fueron de 11 carreras terminadas, 7 carreras con XP y 12 minutos acumulados de juego.

| Perfil | Llega a Aficionado 4 | Carreras hasta llegar | Con XP | Minutos hasta llegar | XP al cierre | Último rango | Liga abierta más alta |
|---|---:|---:|---:|---:|---:|---|---|
| Pausas de dos minutos | Pendiente | — | — | — | 180 | Aficionado 2 | Club |
| Tres trayectos | D7 | 10 | 6 | 10,4 | 460 | Aficionado 4 | Club |
| Aprende a su ritmo | D3 | 11 | 7 | 14,5 | 800 | Aficionado 5 | Bosque |
| Regresa el domingo | D7 | 12 | 8 | 13 | 500 | Aficionado 4 | Club |
| Turnos alternos | D2 | 11 | 7 | 12,2 | 1.300 | Principiante 2 | Bosque |
| Un rally al día | Pendiente | — | — | — | 60 | Aficionado 1 | Club |
| Presupuesto ajustado | D3 | 14 | 10 | 15,5 | 920 | Principiante 1 | Club |
| Taller en ratos libres | D2 | 11 | 7 | 11,8 | 1.440 | Principiante 3 | Lagos |
| Debut en competición | D2 | 12 | 8 | 13,2 | 1.420 | Principiante 3 | Bosque |
| Sigue las sugerencias | D2 | 11 | 7 | 11,8 | 1.440 | Principiante 3 | Lagos |
| Colección sin riesgo | D2 | 13 | 9 | 13 | 2.220 | Amateur 1 | Club |
| Dos días de ausencia | D4 | 11 | 7 | 15,4 | 1.480 | Principiante 3 | Bosque |
| Superdeportivo prestado | D1 | 12 | 7 | 12,7 | 1.800 | Principiante 4 | Lagos |
| Copa del fin de semana | D5 | 11 | 7 | 10,1 | 1.560 | Principiante 3 | Lagos |
| Foco en ligas | D1 | 11 | 7 | 10,5 | 2.460 | Amateur 2 | Lagos |
| Personalización | D1 | 11 | 7 | 11,4 | 2.640 | Amateur 2 | Desierto |
| Sesión larga y vuelta | D0 | 11 | 7 | 11 | 1.400 | Principiante 3 | Lagos |
| Sin reclamar regalos | D1 | 11 | 7 | 13,7 | 1.560 | Principiante 3 | Lagos |
| Contrincante experto | D0 | 11 | 7 | 9,5 | 3.520 | Amateur 5 | Desierto |
| Maratón inicial | D0 | 11 | 7 | 11,4 | 1.600 | Principiante 4 | Lagos |

Se usó el simulador [first-week.mjs](https://github.com/MikeMirage/RoadRushers/blob/a91dca915da35155211dbef84f142069661a306c/docs/economy/first-week.mjs) con cierre estricto y un registro adicional de XP. Las 125 sesiones estaban programadas entre D0 y D7. El reloj suma el tiempo de conducción, los intentos cortados y 15 segundos por salida para decisiones y menús. Se redondea cada intento al segundo. Las carreras terminadas son las que figuran en el perfil. Las clasificatorias consumen tiempo y quedan fuera del contador de carreras. Los resultados al cierre reflejan la última visita de cada perfil. No hay datos de jugadores reales ni una medida de retención.

## Qué premia la repetición

En una segunda prueba se fijaron los resultados tras las cuatro carreras de bienvenida y se procesaron con la economía del juego. Se repitió un único modo hasta alcanzar PHANTOM. Estas son llegadas adicionales a las de bienvenida. No se simularon las trazadas en esta prueba.

| Modalidad | Resultado fijo | Para Aficionado 4 | Para PHANTOM | Días con 8 llegadas al día |
|---|---|---:|---:|---:|
| Carrera libre con premios | 1.º | 7 | 250 | 32 |
| Carrera libre con premios | 4.º | 10 | 375 | 47 |
| Copa de iniciación | 1.º en cada manga | 5 | 162 | 21 |
| Copa de iniciación | 4.º en cada manga | 6 | 205 | 26 |

Cada manga en cuarta posición da 40 XP. Una copa de tres mangas añade 100 XP cada vez que acaba. Con 68 copas y una manga más se suman 205 × 40 + 68 × 100 = 15.000 XP. Este piloto termina con licencia Club y sigue en la primera liga. Un ganador de carreras libres obtiene 60 XP por llegada y necesita 250. La repetición de la copa compensa más por manga incluso cuando se pierde. La comparación por minuto dependería de los circuitos y la conducción.

## Hipótesis de ajuste para probar

Mantener los tres primeros ascensos. Reservar el extra de 100 XP para la primera vez que se termina cada copa y mantener los CR y las cartas. Al contar ese extra una sola vez, el piloto que pierde siempre pasa de 205 a 373 mangas para PHANTOM y el ganador de 162 a 249. Es una proyección del contador de rango con los mismos resultados. Comprobar el efecto sobre las licencias Sport y Pro antes de cambiar el juego. Alargar la progresión de los emblemas a partir de Aficionado 5, protegiendo los rangos ya obtenidos.

Para dar una referencia anual, se modelan ocho carreras con XP al día, cuatro a 40 y cuatro a 60, sin extras. Es el mismo volumen de 720 llegadas en 90 días que se usa como referencia de colección. La tabla indica días completos de juego a ese ritmo. Los rangos objetivo son una propuesta de diseño.

| Día | Llegadas acumuladas | XP | Rango actual | Objetivo propuesto |
|---|---:|---:|---|---|
| D7 | 56 | 2.800 | Amateur 3 | Principiante |
| D30 | 240 | 12.000 | Leyenda 2 | Bronce |
| D90 | 720 | 36.000 | PHANTOM | Oro |
| D180 | 1.440 | 72.000 | PHANTOM | Profesional |
| D365 | 2.920 | 146.000 | PHANTOM | PHANTOM |

En este escenario el máximo actual se alcanza el día 38. Una meta de 146.000 XP llevaría 365 días a ocho carreras diarias y unos 183 a dieciséis. Los hitos de la semana, los coches y las licencias tienen reglas propias. Esta prueba no modifica el juego ni el progreso de ninguna cuenta.

Fuentes del juego · [Rangos](https://github.com/MikeMirage/RoadRushers/blob/a91dca915da35155211dbef84f142069661a306c/src/driver-rank.js) · [Premios](https://github.com/MikeMirage/RoadRushers/blob/a91dca915da35155211dbef84f142069661a306c/src/league.js) · [Bienvenida](https://github.com/MikeMirage/RoadRushers/blob/a91dca915da35155211dbef84f142069661a306c/src/rally-welcome.js) · [Colección](https://github.com/MikeMirage/RoadRushers/blob/a91dca915da35155211dbef84f142069661a306c/src/economy-config.js)
