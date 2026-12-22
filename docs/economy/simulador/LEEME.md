# Economía de Pocket Racing League

Abre Economia-PRL.html en un navegador. Los gráficos y las tablas funcionan sin conexión. Los enlaces a fuentes públicas requieren internet.

## Material incluido

- Informe-PRL-Economia.md reúne el estado cotejado con main, los prototipos, los resultados y los próximos pasos comunicados a la sesión de Cloud. La tabla separa el recorrido predeterminado de main de los escenarios ensayados en la rama del garaje.
- PRL-216-balances.csv recoge seis cortes de cada uno de los 36 recorridos. Usa UTF-8 y punto y coma como separador.
- recorridos.json contiene el detalle de los canjes. Cada fila de garage guarda el identificador de modelo, el día, las carreras acumuladas y la rareza.
- banco.mjs reproduce una trayectoria desde la raíz de la rama del juego con Node 24 o posterior. El simulador intercepta los módulos solo en su proceso y mantiene la partida en memoria. Si las reglas esperadas cambian, se detiene.
- Las dos capturas de la carpeta Prueba son de una partida sintética aislada. El Woking F1 se canjeó con 40 cartas y 0 CR, sin carreras registradas y con la liga de procedencia cerrada.

## Reproducción

La referencia de código es MikeMirage/RoadRushers, revisión a7ceb785bfa40299091375d70dbdc77710ec09d3 de la rama fix/garaje-desbloqueo-por-cartas. El informe compara el catálogo de 100 modelos que usa esa revisión. Los cambios experimentales se aplican en memoria en el simulador, sin modificar los requisitos del juego.

Esta rama conserva la base compatible con las simulaciones. Con las dependencias del proyecto disponibles, ejecuta desde su raíz el ejemplo siguiente.

```sh
node docs/economy/simulador/banco.mjs 1 figura doble
```

El primer parámetro admite 0 para casual, 1 para activo y 2 para intensivo. El segundo admite cerca para priorizar el modelo más cercano y figura para preferir icónicos al cambiar de objetivo. La preferencia se mantiene hasta completar el modelo. El tercer parámetro selecciona una variante.

| Plan | Parámetro | Serie | Especial | Icónico | Cartas por llegada válida tras el 2.º coche |
| --- | --- | ---: | ---: | ---: | --- |
| A | 10 | 10 | 20 | 40 | Dos al objetivo |
| B | 300 | 300 | 600 | 1200 | Dos al objetivo |
| C | reparto | 300 | 600 | 1200 | Una al objetivo y otra rotativa |
| D | ajuste | 200 | 600 | 1200 | Una al objetivo y otra rotativa |
| E | paralelo | 200 | 600 | 1200 | Una al objetivo y otra al segundo proyecto |
| F | doble | 300 | 600 | 1200 | Una al objetivo y otra al segundo proyecto |

El segundo proyecto prioriza otro coche disponible sin desbloquear, de serie o especial, al que le falten menos cartas. Si ninguno cumple, la segunda carta rota. Silver S15 y Borough K conservan los umbrales de 10 cartas en todos los ensayos. El primer coche se regala. El resto de los premios se mantiene, incluidos los contratos que completan las cartas de un coche. Por ello la emisión total puede variar.

Los saldos son acumulados. Los gastos en el CSV aparecen como magnitudes positivas que hay que restar a los ingresos. El campo reserva_incluida_en_saldo ya está incluido en cartas_saldo. Los identificadores internos de liga en orden son club, forest, mediterranean, desert, winter, pyrenees, reunion, tokyo y bund.

Las simulaciones usan resultados deterministas y canjean juegos completos. Se alternan derrota y victoria en duelo, se termina tercero en copas posteriores a la bienvenida y se recurre a recuperación si el saldo resulta insuficiente. No incluyen compra de sobres, anuncios, pase cobrado, mejoras opcionales ni abandono. La proyección describe ritmos de adquisición bajo esas condiciones. Para estimar retención, conversión e ingresos hacen falta observaciones de personas reales.
