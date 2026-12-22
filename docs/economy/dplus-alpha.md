# Economía D+ v0.1 Alpha

[Laboratorio](https://mikemirage.github.io/RoadRushers/economy.html) · [Informe de los 20 perfiles](https://mikemirage.github.io/RoadRushers/economy.html#informe)

## Uso

1. En Precios, elige categoría y métrica. Toca un nombre para inspeccionar su coste. Cambia los multiplicadores de Ajustar economía y compara la curva con la publicada.
2. En Balance elige piloto, corte y escenario. Simula ese piloto o todos. La simulación se ejecuta en el dispositivo y se puede cancelar. Cada pareja cerrada sustituye ambos escenarios del piloto. Los demás conservan la base publicada.
3. En 20 perfiles comprueba el efecto en el garaje, saldo y primer coche adquirido. Exporta el CSV de trayectorias y los ajustes JSON por separado. La semilla permite variar las tiradas. En Sobres puedes comprobar la saturación del garaje sin adquirir modelos entre aperturas.
4. En Developer, Economy Lab abre una copia local de la partida. Los ensayos no conceden recursos. Los cambios del laboratorio no se envían a ningún servidor ni modifican la partida o las reglas publicadas.

## Balance de referencia

Semilla 421, 365 días, 20 perfiles ficticios, cada uno con y sin una hipótesis de pase. Media al año de 22,7 coches gratuitos y 29,1 con el pase. En D7 tienen al menos dos coches 13 de los 20 gratuitos. Max, con 8.490 salidas, llega a 46 modelos y 6 MAX, o 60 y 8 con el pase. El objetivo individual de 15 MAX con pase solo lo cumple Alex. Sira, Leo y Lia mantienen más de un 30 % de los ingresos al final en el escenario gratuito. El 30 % es una señal de revisión, no una prueba de inflación.

Prioridades para la siguiente iteración

- Revisar la primera adquisición en sesiones cortas y el exceso de CR al avanzar de licencia.
- Medir la proporción real de préstamos y de compras de taller. Probar recompensas de mejoras del pase antes de cambiar los precios globales.
- Obtener varias semillas y contrastar con sesiones reales antes de usar estas proyecciones como objetivos comerciales. Se omiten anuncios, ingresos monetarios, desgaste opcional y demanda de cosméticos.

## Fuente y reproducción

Con Node 24, ejecuta `node scripts/lab-validate.mjs` para regenerar `src/lab-baseline.json` y después `npm test`. La compilación de Pages se realiza con `npm run build -- --config vite.pages.config.js --base /RoadRushers/`. La simulación invoca las transacciones de carrera, sobres, temporada gratuita y compras del juego. En memoria se omiten la persistencia, la clonación defensiva y el historial de recibos. `src/lab-workshop.js` estima compras según presupuesto, sin simular conducción. Los tiempos se simplifican y los pilotos no reproducen toda la diversidad de elecciones humanas.

- `src/dplus-settings.js` contiene los multiplicadores. Para adoptar un experimento, revisa los parámetros exportados, separa la semilla y actualiza los valores base en una rama de prueba. Regenera la simulación y revisa migraciones, saldos y huellas de la compilación móvil antes de integrar.
- `src/dplus-catalog.js` contiene precios por clave de guardado y reparto por componente. Cartas para motor, transmisión y turbo. Las ruedas se compran como alternativas. Los presupuestos de MAX excluyen neumáticos. Los canjes antiguos de tuning se conservan, pero ya no se vende el sobre que evitaba los costes por vehículo.
- `src/dplus.js` implementa suministro de cartas, apertura, adquisición y mercado. Hasta seis ofertas por día según modelos conocidos con cartas útiles. La primera compra fija la lista del día. Un modelo con suficientes cartas se aparta de las tiradas hasta que se compra. Las recompensas de contrato y tutorial son excepciones explícitas.
- `src/driver-rank.js` define la curva, con migración proporcional por tramo. Los guardados v2 anteriores conservan los coches y el saldo. Para coches pendientes se conserva la fracción de adquisición, más el excedente previo. Las cartas de coches propios se mantienen en unidades. El coste en CR se aplica a nuevas adquisiciones.
- `src/lab-sim.js` y `src/lab-profiles.json` definen hábitos, probabilidad de ganar, políticas de compra y pase experimental. La temporada gratuita actual dura 28 días. El pase hipotético añadido entrega sobres y CR por ciclos de 20 días. No concede vehículos fuera del catálogo ni simula pagos.
