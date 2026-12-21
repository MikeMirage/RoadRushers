# Conservar Garaje, Tienda y Pase

**Decisión de integración.** Conservar los módulos originales completos y enlazarlos desde la nueva navegación. Cambian los criterios de compra y mejora en el prototipo separado de [Garaje](../02-Garaje/garaje.mjs). La referencia conserva las reglas anteriores, incluidos los bloqueos por carreras. Es útil para comparar las pantallas y el contenido antes de integrar los cambios.

## Verificación de los enlaces reales

| Ruta del juego | Resultado en Chrome móvil emulado a 390 × 844 |
|---|---|
| [Garaje](http://127.0.0.1:47683/?abrir=garaje) | `garage → collection`. 100 fichas, 100 contadores de cartas y 100 estrellas. Abrí Badlands R en el taller, con 100 coches en el selector, 12 familias de rendimiento, 16 de personalización y botones de luces y cine. |
| [Tienda](http://127.0.0.1:47683/?abrir=tienda) | `store`. Diez sobres, oferta diaria y enlaces al taller de piezas y vinilos. |
| [Pase](http://127.0.0.1:47683/?abrir=pass) | `pass`. Ocho hitos de la ruta gratuita y Turbo Pass bloqueado con «Próximamente». El parámetro es `pass`. |

Pruebas de navegación con Playwright sobre el juego compilado de referencia de c21ea04. Usé tres contextos de navegador temporales independientes con control táctil. Las tres respuestas fueron HTTP 200, sin excepciones de página, peticiones fallidas ni desbordamiento horizontal en esas vistas. No usé la partida ni el navegador personal de Álex. No compré artículos ni exporté vídeo. Falta validar el tacto, audio, vídeo y rendimiento de un móvil físico.

**Alcance local.** Estos enlaces funcionan en la máquina que ejecuta el servidor de prueba mientras esté activo. El móvil físico interpreta `127.0.0.1` como el propio móvil. Son pantallas interactivas con almacenamiento local. Se abren fuera de la bienvenida y pueden crear una partida en ese origen. Un perfil vacío de la referencia arrancó con Badlands R, Júlia QV, 600 CR, 15 gemas y 0 XP. No importar la partida de Pages. Señalizar el salto a la versión de referencia y permitir volver a la demo.

En `src/main.js`, consultar `portalEntry`, `welcomeEntry`, `destinations` y `navigateJourney`. Con el juego ya montado, usar `navigateJourney('garage'|'store'|'pass',trigger)` y conservar el botón de regreso. En escritorio, `src/game-entry.js` conserva el parámetro `abrir` al crear el marco de 440 × 956. En móvil se conserva el tamaño nativo.

## Lista de regresión de las próximas integraciones

### Garaje completo

- [ ] **Colección.** Comprobar los 100 identificadores únicos y conservar el orden, estrellas, grupos plegados, posición y foco al volver. Sin separar propiedad ni favoritos, las familias reúnen 14 Standard, 41 Sports, 17 Offroad y 28 Supersports. «Favoritos» y «Mis coches» deben reagrupar las tarjetas sin duplicarlas. Revisar nombre, modelo 3D, miniatura, cartas, nivel, puntuación, clase, aura, posesión y objetivo.
- [ ] **Adquisición.** Completar las cartas desde tienda, Pase, copa y primera experiencia. Con las nuevas reglas, el desbloqueo depende de cartas suficientes. Conservar las sobrantes y el coche seleccionado. Reproducir una sola vez la animación del emblema y la aparición del vehículo incluso si se interrumpe y se vuelve a abrir. Un préstamo nunca concede propiedad. Mantener el mismo vehículo al volver a una manga pagada.
- [ ] **Taller y rendimiento.** En Badlands R comprobar motor, transmisión, diferencial, suspensión, neumáticos, turbo, escape, alerón, kit de carrocería, capó, frenos y llantas. Respetar la compatibilidad de cada modelo. Comparar antes y después, precio, saldo, cartas, inventario, instalación, reequipamiento gratuito, animación y efecto en pista. Con el nuevo contrato, solo motor, transmisión y turbo gastan cartas además de CR. Los otros componentes de rendimiento gastan CR. Permitir alternar neumáticos ya adquiridos y comprobar la selección por superficie sin compras automáticas.
- [ ] **Personalización.** Revisar llantas, vinilos, pintura, cristales, neumáticos, matrícula, alerón, kit, frenos, capó, turbo, escape, neón, llamarada, rótulos y detalles. Separar la variante visual del efecto mecánico aunque compartan nombre. Previsualizar, cancelar, comprar, quitar, volver a equipar y cambiar de vehículo. Preservar pinturas propias, valores de fábrica, inventario, escudería y librea. No descontar gemas ni piezas al explorar.
- [ ] **Cámaras.** Girar, acercar y enfocar la pieza. Abrir y cerrar la bandeja, cambiar día y noche, volver a la vista completa, redimensionar y salir sin dejar controles bloqueados. Probar las siete vistas de carrera y su persistencia. Hay tres cenitales a 1×, 1,2× y 1,4×, tercera persona, tercera persona cenital, Rally y Helicóptero.
- [ ] **Cine.** Entrar y salir desde Garaje, Pista de día, Pista de noche y Pollença Chill. Probar pausa, plano siguiente, día y noche, desenfoque, sonido, música, edición del rótulo y bandera. Guardar y cancelar foto y vídeo, incluida la alternativa de solo foto. Comprobar la preferencia de movimiento reducido y liberar cámara y audio al volver.
- [ ] **Lavado.** Acumular polvo o nieve con un coche propio. Cancelar sin coste, lavar una sola vez por 5 CR, omitir la animación, recargar y comprobar limpieza. Verificar saldo insuficiente y vehículo ya limpio.

Los puntos de entrada de estas pruebas están en `src/garage-order.js`, `src/garage-shop.js`, `src/car-progression.js`, `src/workshop-store.js`, `src/car-wash.js`, `src/camera-views.js` y `studio/p2/{hangar,cinema,film-card,fitment}.js`.

### Tienda

- [ ] Recorrer los diez sobres. Revisar precio, moneda, modelos compatibles, cartas útiles por modelo y extras disponibles. Un sobre VIP exige cinco modelos distintos. Si falta saldo o inventario elegible, impedir el cobro. Impedir otra adquisición de un extra pendiente. Verificar una única entrega por compra, animación, recibo con el saldo final y vuelta al mismo coche.
- [ ] Confirmar que la oferta diaria de Badlands R da cuatro cartas por 120 CR, una vez al día y solo con espacio útil para las cuatro. Revisar el cambio de día y una segunda pestaña con la oferta antigua.
- [ ] Entrar por «Piezas» y «Skins» y volver sin perder el modelo ni el estado del taller. Mantener los productos futuros inactivos. Los importes de referencia son virtuales.

### Pase gratuito

El ciclo se calcula por bloques de 28 días civiles locales. `src/season.js` define los premios. `src/paddock-ui.js` dibuja los estados y `positionPass` centra o conserva el desplazamiento.

| Carreras válidas | 1 | 2 | 4 | 7 | 10 | 15 | 21 | 30 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| CR | 50 | — | 100 | — | 200 | — | 300 | 500 |
| Cartas de Badlands R | — | 2 | — | 4 | — | 6 | — | — |
| Gemas | — | — | 5 | — | 10 | — | — | 15 |

- [ ] Llamar a `recordFinish` una sola vez por resultado válido confirmado, dentro de la misma transacción de liquidación. Conservar el criterio de `src/league.js` y `src/rally-welcome.js`. Cuentan duelos, mangas de copa, rondas de torneo, el Open pagado de bienvenida y las libres válidas. Una libre válida usa rally autorizado, cuatro coches, una vuelta, ritmo normal, anchura original, superficie del circuito y tiempo despejado.
- [ ] Evitar que prácticas, cronos, clasificatorias, primera copa gratuita de bienvenida, abandonos, pantallas abiertas, repeticiones o XP concedida incrementen el Pase. El nuevo diario contiene dos cronos. Con estas reglas, sus cinco pruebas pueden aportar tres avances de Pase si las dos carreras y el duelo son elegibles.
- [ ] Mostrar progreso, días restantes, siguiente objetivo, premio disponible, cobrado y bloqueado. Comprobar el marcador y el botón que regresa al progreso actual. Limitar la recogida al periodo y jugador correctos. Verificar que al cambiar de periodo se reinicia solamente el Pase. Mantener Turbo bloqueado.

**Ensayo realizado en memoria con la lógica original.** Tras 30 libres válidas se pudieron cobrar los ocho hitos. La suma fue 1.150 CR, 12 cartas y 30 gemas. Repetir la liquidación o el cobro no duplicó premios. Una recarga conservó los ocho hitos cobrados, dos favoritos y Sports plegado. El periodo siguiente empezó sin cobros. Si Badlands R agota sus cartas útiles, `League.addCards` reparte los excedentes dentro de la misma rareza antes de llevarlos a la reserva.

## Partidas y recuperación

| Datos que hay que conservar | Comprobación después de volver a abrir |
|---|---|
| `prl.league.v2` y original `prl.league.v1` | Validar versión, revisión, saldo, gemas, XP, historial de transacciones, identidad, récords y estadísticas. No sobrescribir un original incompatible. A 420 XP se muestra Aficionado 4 con su emblema. |
| `owned`, `cards`, `levels`, `components`, `claims`, `reserve`, `focus`, `equipment`, `finishes`, `packItems`, `packDay` | Comparar por identificador de guardado. Por ejemplo, `fairwind` identifica la partida del modelo 3D `s15`. Mantener piezas compradas aunque estén desmontadas. |
| `carStyle`, `styleDefaults`, `carDust`, `carSnow`, `prl.p2.garage.1.<id>`, `roadrushers.customization.v1` | Comparar montaje, variantes, acabados y suciedad por vehículo. Un error de instalación debe devolver coche y saldo al estado anterior. |
| `season.{id,races,claimed}`, `validFinishes`, `boxIndex`, `pending`, `run`, `welcome` | Conservar el Pase y el próximo premio, reanudar el intento y el Open pagado incluso aparcado. Evitar doble inscripción y doble liquidación después de recargar. |
| `prl.garage.favorites.v1`, `prl.garage.collapsed.v1`, `prl.garage.light`, `prl.cinema.v1`, `prl.driver.livery.v1`, `roadrushers.playground.v1`, `roadrushers.preferences.v1` | Comprobar selección y preferencias con almacenamiento disponible y bloqueado. Conservar la posibilidad de volver y cancelar sin perder compras. |

- [ ] Repetir con perfiles sintéticos nuevos, antiguos, al máximo, sin saldo, con una prueba pendiente y con dos pestañas. Comparar antes y después de cada acción. Impedir compras desde una revisión caducada o sin almacenamiento y conservar el último estado válido.
- [ ] Al conectar Campaña, guardar sus dos plazas junto con la misma revisión de Garaje y Pase. La integración efectiva con el guardado del juego sigue pendiente.

**Alcance de la verificación automática.** En el árbol de referencia pasaron 143 pruebas de 24 archivos de juego, además de la navegación móvil emulada y del ensayo en memoria descritos arriba. Las casillas son la lista de regresión para la futura integración. El siguiente comando reproduce la selección de pruebas en la carpeta de la referencia con Zsh o Bash.

```sh
node --test tests/{award-workshop-ui,camera,car-progression,car-wash,cinema,club-workshop,collection-identity,currency-shower,game-entry,garage-developer,garage-framing,garage-inventory,garage-optics,garage-progression,meta-leagues,paddock,season,team-workshop,vehicle-collection,wash-audio,wash-service,workshop-impacts,workshop-performance,workshop-store}.test.js
```
