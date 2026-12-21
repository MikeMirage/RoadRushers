# Pocket Racing League · Informe de continuidad para Cloud

Corte del 22 de diciembre de 2026. La integración reúne los cambios de taller desde la vista técnica de la PR #41 con el estado del juego hasta la PR #50. Este informe describe el código en este árbol. Para saber qué revisión está desplegada, comprobar el flujo de Pages del commit de main.

## Por dónde empezar

1. Partir de la última revisión de main que contenga este archivo. Consultar primero los cambios posteriores con `git log -10 --oneline`. Los parches históricos de vehículos y las ramas antiguas quedan como referencia. La vista técnica de #41 ya estaba integrada.
2. Usar Node 24, `npm ci` y `npm run dev`. Para probar el taller, elegir Silver S15 y comparar primero el coche de serie con el mismo coche modificado. Para reglas de compra usar un perfil de prueba del jugador. Developer permite probar sin gastar y no reproduce esa transacción.
3. Separar las pruebas del juego base de las de Pages. La edición web aplica cambios de conducción adicionales al compilar. El último apartado detalla la comprobación.

## Taller y vehículos

La parrilla alcanzó 100 coches jugables en #16. La dirección artística prioriza siluetas legibles en móvil, proporciones de juguete, nombres ficticios, ópticas precisas y capós limpios. Para nuevas carrocerías consultar [TALLER](../studio/p2/TALLER.md) y [dirección técnica](../studio/DIRECCION-TECNICA.md). Mantener los identificadores de colección y la compatibilidad con partidas. El modelo visual y la plaza del jugador pueden diferir.

| Área | Estado y decisión | Código de referencia |
| --- | --- | --- |
| Piezas internas | Rayos X y Detalle para las piezas ocultas. El turbo se muestra dentro. Escape y pinzas se inspeccionan desde fuera. | `src/garage-cutaway.js`, `src/garage.js` |
| Silver S15 | Kits Sport, Tramo nocturno y Ataque al crono. Vías ensanchadas, neumáticos escalonados con giro según radio y opción de mantener pintura o usar Sol rojo y Marea. Las ilustraciones vienen con el kit. Se conserva la skin guardada, incluida The Golden Buddha. | `studio/p2/silvia.js`, `fitment.js`, `wheel-motion.js` |
| PRL-ART | SUPABULLISH y Killa33 sustituyen la apariencia del Silver. Al salir se recupera el montaje y las mejoras mecánicas siguen contando. Silver Angel quedó como concepto. | `studio/p2/silver-art.js`, `src/workshop-store.js` |
| Parabrisas | Banda opcional gratuita con piloto, escudería, ambos o sin texto. Permite personalizar emblema y colores. Los rótulos de Cine son independientes. | `studio/p2/windscreen.js`, `src/garage-shop.js` |
| Acabados | Iridiscente, carbono, holográfico y mate. Pegatinas de rayo, doble banda y damero. Faros de color, LED de freno, llantas XL, aro LED y spinners. | `studio/p2/parts.js`, `anime.js`, `src/garage-card-art.js` |
| Habitáculo | Puntos locales en metros, +Z hacia el morro. Asientos, volante, salpicadero, palanca, cabeza y ojos. Se conservan 10 interiores propios, incluidos los monoplazas. Para los otros 90 se genera una malla al inspeccionar la jaula. PRL-ART recalcula las posiciones. | `car.cockpit`, `studio/p2/cockpit.js`, `src/garage-cutaway.js` |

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

- Miquel quiere dejar preparada la posibilidad de ver al piloto del jugador en planos elegidos. Hay anclajes y geometría básica. Los coches cerrados aún tienen paneles opacos detrás de las lunas. Antes de activar la transparencia hay que abrir esos paneles, preservar marcos y banda, evitar duplicar pilotos y medir el coste móvil. Todavía no hay ventanillas animadas ni piloto nuevo en esas cabinas.
- Los kits exagerados y las ediciones PRL-ART se han desarrollado para el Silver. Extenderlos a otros modelos es trabajo futuro. Los vehículos exóticos y Running Hamster siguen siendo ideas. Confirmar prioridades con Miquel.
- La revisión visual específica de esta entrega se centró en el Silver. Hay pruebas automáticas de anclajes para todo el catálogo. Falta revisión visual individual en todos los coches y en dispositivos físicos.

## Comprobaciones al retomar

~~~sh
node --test tests/{cockpit,garage-cutaway,silvia-s15,windscreen,workshop-store,team-workshop,race-damage,mobile-runtime-contract}.test.js
npm test
npm run build -- --config vite.pages.config.js --base /RoadRushers/
~~~

Comprobar el cambio de kit con llantas y alerón montados, la vuelta de PRL-ART al montaje previo, el guardado tras recargar, el cobro único, el nitro al salir de curva y el montaje de la jaula en Detalle. Verificar un supercoche y un eléctrico además del Silver. Comparar un plano de Cine, una carrera y un móvil en vertical.

Si se modifica código del paquete móvil, revisar las diferencias y actualizar solo los hashes afectados en `scripts/mobile-runtime-contract-pins.json`. Si cambia el catálogo de archivos, comprobar el recuento en su prueba. La compilación de Pages aplica el parche web en una copia temporal y falla si cambia su contexto. Validar ambos caminos antes de integrar.
