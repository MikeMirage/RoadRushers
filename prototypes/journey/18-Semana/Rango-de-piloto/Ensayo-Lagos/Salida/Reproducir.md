# Cómo reproducir los ensayos de Lagos

Son partidas calculadas con el motor del juego, en memoria, sin cuentas ni compras. El simulador fija hábitos, asistencia y destreza. La asistencia de un día posterior se incluye en el guion y no mide retención.

## Versiones y muestra

- Pruebas de pista iniciadas a partir de la [revisión de la semana](https://github.com/MikeMirage/RoadRushers/commit/10c1e80f9e8d782fade970715fcca4e2c996a101). El ensayo de préstamos usa la [revisión de las puntuaciones](https://github.com/MikeMirage/RoadRushers/pull/34). Las dos versiones usan la misma física, reglas de liga y circuitos de Lagos. Se comprueban las 20 semanas de referencia, sesión por sesión y salida por salida, antes de aceptar el informe de préstamos.
- El simulador de semana programa hasta ocho visitas entre D0 y D7, quince segundos de menús por salida y cierre al agotarse el tiempo presupuestado. Si quedan menos de 45 segundos no se inicia una carrera. La pausa voluntaria del Open y la preferencia por el rally corto se dejan desactivadas para conservar el mismo recorrido de referencia. El objetivo de este ensayo es aislar una decisión en Lagos.
- En cada inscripción nueva de Lagos donde se ofrecen los dos coches, el ensayo crea una copia del guardado y prueba ambas elecciones. Usa los mismos rivales y la misma semilla. En estas parejas se completan ambas carreras para comparar los tiempos incluso cuando el presupuesto semanal habría cortado la sesión. En los recorridos semanales, una carrera interrumpida conserva su inscripción y no cobra recompensa.
- En la prueba de parrillas se emplean pilotos de habilidad Club y Experto contra IA Club. La rutina de conducción, el paso fijo de física y los datos de cada circuito proceden de la revisión indicada. Las variaciones experimentales solo se ejecutan en el simulador. Las semillas se comparten entre modelos y entre habilidades. Las carreras emparejadas no son jugadores independientes.
- La comparación de alternativas usa 16 semillas por recorrido distintas de la serie inicial. Usa los contadores de carreras 200, 202, …, 230 para Fuji y 201, 203, …, 231 para Ocho Boreal. Los grupos de ocho excluyen el modelo propio. El grupo normal puede repetirlo. Se mantiene la identidad del piloto, pero cambia el coche del rival.
- El tiempo de referencia de un modelo es la vuelta de un piloto Club sin contacto. Los márgenes en un duelo se obtienen de los dos cruces de meta del motor. Si el jugador gana se completa la conducción de la IA hasta la meta. Una diferencia positiva de tiempos significa que el jugador llegó primero.

## Repetir la ejecución

Los archivos de entrada proceden del [ensayo anterior](../Reproducir.md). La copia de la semana base contiene solo las veinte filas con `rate=1`. Los scripts crean archivos nuevos y se detienen si encuentran un archivo de salida existente. Se utilizó Node 24. Desde la raíz de RoadRushers con sus dependencias instaladas, sustituir la ruta de origen por la de este directorio.

```sh
origen="/ruta/a/Salida"
destino="$(mktemp -d)"
cp "$origen"/*.mjs "$destino/"
for fuente in control norway grid paired week-baseline
do
  cp "$origen/$fuente.jsonl" "$destino/"
done
node "$destino/street.mjs"
node "$destino/sector.mjs"
node "$destino/solo.mjs"
node "$destino/catalogue.mjs"
node "$destino/upgrades.mjs"
node "$destino/field.mjs" fuji-lake
node "$destino/field.mjs" norway-eight
node "$destino/aggregate.mjs" > "$destino/summary.json"
node "$destino/loan-week.mjs"
node "$destino/loan-grid.mjs"
node "$destino/loan-summary.mjs" > "$destino/loan-summary.json"
node "$destino/loan-pools.mjs"
node "$destino/pool-summary.mjs" > "$destino/pool-summary.json"
node "$destino/validate16.mjs"
node "$destino/validation-summary.mjs" > "$destino/validation-summary.json"
node "$destino/isolated-upgrade.mjs"
node "$destino/isolation-summary.mjs" > "$destino/isolation-summary.json"
```

## Lectura de los datos

| Archivo | Contenido |
|---|---|
| [loan-week.jsonl](loan-week.jsonl) | 20 perfiles con 4 políticas de elección de coche y cierre de sesión al agotar el presupuesto |
| [loan-pairs.jsonl](loan-pairs.jsonl) | Decisiones antes del pago en dos copias del mismo guardado |
| [loan-grid.jsonl](loan-grid.jsonl) | Misma pareja con las dos configuraciones de la IA. `sameRival` deja el coche del jugador y pone el del rival de serie. `sameRivalHigh` usa el préstamo y conserva las mejoras que llevaba el rival frente al Silver |
| [loan-summary.json](loan-summary.json) | Saldos, entradas, interrupciones y victorias. `cost` es el gasto neto en CR, incluidas las entradas guardadas de Lagos. En las parejas se indica el número de victorias y el margen mediano en segundos |
| [street.jsonl](street.jsonl) | 30 salidas originales, con 24 configuraciones distintas. Cada clave indica monomarca o parrilla abierta, calle y ventaja longitudinal en metros |
| [sector.jsonl](sector.jsonl) | Cronómetros de referencia en 25 m, 50 m y cada octavo de la vuelta. El paso por 50 m se mide desde el propio cajón |
| [solo.jsonl](solo.jsonl) | Variaciones virtuales de la relación fuerza/masa, tracción y velocidad punta sin tráfico. Son hipótesis de diagnóstico |
| [prices.jsonl](prices.jsonl) y [upgrades.jsonl](upgrades.jsonl) | Coste acumulado dentro del juego y tiempos por mejora. El sufijo `Fixed` conserva el coche rival de serie |
| [catalogue.jsonl](catalogue.jsonl) | 63 modelos elegibles de serie para Lagos en esta versión, con los tiempos de Club y Experto por recorrido |
| [field-fuji-lake.jsonl](field-fuji-lake.jsonl) y [field-norway-eight.jsonl](field-norway-eight.jsonl) | Prueba con semillas nuevas, rival original y grupos alternativos por puntos o tiempo |
| [summary.json](summary.json) | En cada mejora se dan victorias, ahorro mediano de segundos, derrotas convertidas en victorias y victorias convertidas en derrotas. Los ensayos de grupo incluyen diferencias de hasta 1 o 3 s, diferencias de más de 10 s, mediana de distancia temporal absoluta y duelos con contacto |
| [loan-pools.jsonl](loan-pools.jsonl) y [pool-summary.json](pool-summary.json) | Comparación de los grupos de ocho y dieciséis en las 60 decisiones, con un control de cada Silver sin sus piezas |
| [validation16.jsonl](validation16.jsonl) y [validation-summary.json](validation-summary.json) | Prueba posterior con los contadores de carreras 300 a 331. Dieciséis semillas por circuito, tres habilidades y dos modelos. Las variantes con piezas solo se aplican al Silver. La IA siempre es de nivel Club. El campo `early` cuenta los duelos con primer contacto dentro de los cinco primeros segundos |
| [isolated-upgrade.jsonl](isolated-upgrade.jsonl) y [isolation-summary.json](isolation-summary.json) | Las 96 condiciones del Silver de la segunda muestra, con el mismo rival y su mismo coche. Se comparan serie, Motor Sport y Motor Pro con Transmisión Corta, conservando o suprimiendo la adaptación del nivel rival |
