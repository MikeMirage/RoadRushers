# El salto de Bosque a Lagos

**Mantendría de momento la entrada de 400 CR y la dificultad publicada.** En la misma prueba de Fuji, el Silver S15 de serie ganó 2 de 24 duelos y el Evo Rally ganó 16 de 24. Sus puntuaciones de garaje solo se separan por cuatro puntos. Bajando la dificultad al 25 % de la distancia entre Novato y Club, el Evo ganó 24 de 24. En ese mismo ajuste, el Hakone R34 y el Rosso 40 también ganaron las 24 carreras. Por eso descartaría una rebaja general.

## El coche y la posición de salida

Se repitieron 12 parrillas de Fuji con dos pilotos automáticos, uno de nivel Club y otro Experto. Se conservaron los rivales y se cambiaron los coches del jugador, salvo en la columna monomarca, donde se igualó el modelo del rival al del jugador. En esa columna se mantuvo la IA Club. Los cuatro modelos son de serie y aptos para Lagos. Con las mismas parrillas se repitió el ensayo en Ocho Boreal para aislar el efecto del circuito. Las celdas muestran victorias sobre duelos terminados.

| Coche | Puntos | Fuji actual | Fuji 50 % | Fuji 25 % | Fuji monomarca | Ocho Boreal actual |
|---|---:|---:|---:|---:|---:|---:|
| Silver S15 | 286 | 2/24 | 5/24 | 18/24 | 5/24 | 6/24 |
| Evo Rally | 290 | 16/24 | 21/24 | 24/24 | 1/24 | 17/24 |
| Hakone R34 | 345 | 14/24 | 20/24 | 24/24 | 2/24 | 17/24 |
| Rosso 40 | 429 | 19/24 | 24/24 | 24/24 | 4/24 | 16/24 |

En un ensayo separado se conservaron los 30 duelos de Fuji terminados durante la semana base con el Silver. En la parrilla habitual el jugador ganó 2 y al invertir los cajones ganó 5. Al enfrentar coches del mismo modelo ganó 5 saliendo segundo y 29 saliendo primero. Se intercambian tanto el lado de salida como medio metro de ventaja. No se puede atribuir el efecto a uno solo de estos factores. De las 30 carreras, 24 tenían una combinación distinta de semilla, habilidad y mejoras. Al quitar los duplicados, la prueba monomarca pasó de 5 a 23 victorias sobre 24.

**Siguiente prueba recomendada.** Mantener los mismos pilotos y rivales, comparar las dos calles con los coches a la misma altura y después medir en qué sector se abren las diferencias. Haría la prueba también con jugadores antes de cambiar el emparejamiento o el precio. El siguiente objetivo sería comprobar si la puntuación de garaje refleja las diferencias de aceleración y agarre al salir de curva en rally.

## Efecto sobre la economía de D0 a D7

Se repitieron cinco versiones de una semana con los mismos 20 perfiles, sin compras, con presupuestos horarios fijos y salidas interrumpidas al agotarlos. Ocho perfiles terminaron algún duelo de Lagos en la versión publicada. Todos usaron el Silver S15. Esta tabla sigue solo a esos ocho. Para probar la dificultad se interpolaron los parámetros de decisión de la IA rival en Fuji. El 0 % es Novato y el 100 % es Club. El porcentaje describe el ajuste de la IA, sin modificar la potencia del coche.

| IA en Fuji | Victorias en los mismos 30 duelos | Victorias en Lagos al repetir la semana | Peor racha de derrotas en Lagos | Saldo inferior a una entrada | Sin saldo ni entrada pagada | Neto base de duelos en Lagos, CR | Saldo final conjunto, CR |
|---|---:|---:|---:|---:|---:|---:|---:|
| Club | 2/30 | 8/57 | 9 | 7 | 6 | −16.400 | 2.132 |
| 75 % | 2/30 | 8/57 | 9 | 7 | 6 | −16.400 | 2.132 |
| 50 % | 6/30 | 11/57 | 6 | 6 | 3 | −14.000 | 3.032 |
| 25 % | 14/30 | 18/54 | 3 | 4 | 0 | −7.200 | 6.603 |
| Novato | 29/30 | 30/53 | 2 | 4 | 1 | 2.800 | 10.125 |

El neto base cuenta 400 CR por victoria y −400 por derrota en duelos completados, sin extras. El saldo final reúne todas las fuentes de premios y gastos, incluidas las entradas pendientes. A 25 %, cuatro pilotos quedaron con menos dinero del necesario para una nueva entrada a la máxima liga que habían abierto. Los cuatro tenían una entrada pagada que podían retomar. Las ocho cuentas terminaron la final en las cinco variantes.

## Qué se puede concluir

En el escenario base se programaron 125 visitas. Hubo 672 salidas, 628 llegadas, 16 perfiles que terminaron la final y 11 oros. Dieciocho perfiles llegaron a Aficionado 4 o más. Las visitas están programadas de antemano, de modo que estas cifras no permiten estimar retención D7. El piloto automático comparte lógica de conducción con la IA y puede exagerar el efecto del cajón de salida. Las pruebas extra no otorgan coches ni CR y no se han aplicado a las partidas de los jugadores.

Se usó el [juego publicado](https://github.com/MikeMirage/RoadRushers/commit/10c1e80f9e8d782fade970715fcca4e2c996a101) y una copia en memoria del simulador semanal. Los dos ensayos emplearon grupos distintos de 12 semillas. [Resumen de cálculos](study.json) · [Desglose por perfil](comparison.json) · [Ejecución de las pruebas](Reproducir.md).
