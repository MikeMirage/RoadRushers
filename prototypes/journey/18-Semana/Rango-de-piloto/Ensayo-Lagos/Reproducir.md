# Reproducción del ensayo de Lagos

La [revisión del juego](https://github.com/MikeMirage/RoadRushers/commit/10c1e80f9e8d782fade970715fcca4e2c996a101) y la rama local probada corresponden al mismo árbol de Git `3630a0411043274e2c8b4db48a99c33523d43537`. Las pruebas se ejecutaron en Node 24.24.0. El simulador toma la lógica de `docs/economy/first-week.mjs` del proyecto. Se cargan los instrumentos de observación y las variantes en memoria. Los archivos originales del juego permanecen intactos.

## Qué se mantiene fijo

- Se programan ocho ventanas de D0 a D7. Cada perfil tiene minutos, estilo y habilidad definidos por el simulador. Cada salida consume 15 segundos de menús más su duración simulada. Con menos de 45 segundos restantes se cierra la sesión. Si el reloj se agota en pista se conserva una entrada pagada sin conceder el premio de llegada.
- El itinerario elige entre las acciones disponibles y conserva el garaje entre visitas. La rama de rally corto opcional se mantiene desactivada para comparar con el ensayo anterior. Los perfiles que vuelven lo hacen por programación. Cada versión puede cambiar la cantidad de carreras, el saldo y la elección siguiente.
- En la versión de referencia, un duelo de Lagos cuesta 400 CR y devuelve 800 CR si el jugador gana. Las variaciones de IA cambian únicamente las decisiones del rival en `fuji-lake` y durante el duelo de Lagos. El controlador del piloto de prueba se crea antes y se comprueba que mantiene su perfil. Se interpolan reacción, paso por curva, margen de frenada, precisión, adelantamiento y defensa.
- Además de repetir semanas completas, se guardaron las llegadas de referencia de Fuji y se volvieron a simular con las mismas semillas, ajustes, nivel de coche y rivales. Las 30 llegadas contienen 12 semillas distintas. Cada una de las 24 combinaciones diferentes de semilla, habilidad y mejoras pesa una vez en la comprobación sin duplicados.
- El ensayo de cuatro vehículos se hizo con otras 12 semillas que corresponden a 100, 102, …, 122 carreras previas. Se usaron los mismos rivales con ambos perfiles y los cuatro coches, excepto en la variante monomarca. Cada cruce también se corrió en Ocho Boreal forzando las mismas semillas para conservar los rivales. Esta comparación no sigue el orden normal de la rotación de pistas.

## Archivos

| Archivo | Contenido |
|---|---|
| [weeks.jsonl](weeks.jsonl) | Cien semanas con sus sesiones y llegadas |
| [paired.jsonl](paired.jsonl) | Las 30 carreras de Fuji y su resultado con cinco niveles de IA. Las posiciones se ordenan de Club a Novato |
| [grid.jsonl](grid.jsonl) | Mismos 30 duelos con la salida habitual, la invertida y las dos variantes monomarca |
| [control.jsonl](control.jsonl) | Cuatro modelos, dos habilidades y 12 semillas. Cada línea incluye cuatro ensayos en Fuji |
| [norway.jsonl](norway.jsonl) | Réplica de la parrilla base de los cuatro modelos en Ocho Boreal |

## Ejecución opcional

Desde la raíz de la revisión indicada y con las dependencias de juego disponibles, esta secuencia guarda la nueva ejecución en una carpeta temporal vacía. La variable `ensayo` señala la carpeta que contiene este documento y los seis scripts.

```sh
ensayo="$PWD/prototypes/journey/18-Semana/Rango-de-piloto/Ensayo-Lagos"
salida="$(mktemp -d)"
node "$ensayo/fuji.mjs" "$salida"
node "$ensayo/slots.mjs" "$salida"
node "$ensayo/control.mjs" "$salida"
node "$ensayo/norway.mjs" "$salida"
(cd "$salida" && node "$ensayo/aggregate.mjs" && node "$ensayo/report.mjs")
```

El resumen legible se basa en `study.json`. Las partidas son locales y sintéticas. Se omite el identificador de intento aleatorio del archivo de duelos entregado, ya que no interviene en el resultado.
