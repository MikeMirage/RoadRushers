# PRL · Reto mundial

**Diseño jugable para la alfa web · 24 de diciembre de 2026**
Responsables de la revisión conjunta — juego, interfaz, datos y competición

> Puedo ser el 18.402 del mundo y estar a once milésimas de ganar en mi pueblo. Mañana cambia la pista y volvemos a empezar.

Una pista al día para todo el mundo. Cada piloto elige entre los 100 coches. Una sola tanda puede dar el récord en su clase y en la general, tanto en su ámbito local como a escala mundial.

## Una partida en el móvil

1. **Carrera → Reto mundial.** La tarjeta vive antes de Diarias. Las diarias siguen siendo misiones con premios. Aquí el reto es hacer el mejor tiempo. El enlace directo de la alfa es `/alpha/?abrir=mundial`.
2. **Conoce el reto.** La bola del mundo y los coches en órbita identifican el evento. Revisa el circuito, el saldo, la cuenta atrás UTC y el coche elegido. El invitado y el jugador sin inscripción practican en privado al mismo precio.
3. **Elige dónde competir.** Se puede entrar en Mundo sin GPS. En Mi zona y privacidad se pide una única lectura tras tocar el botón. El jugador decide el nivel más preciso. El teléfono calcula los códigos, sin enviar a PRL la posición.
4. **Corre.** Cada salida cuesta 100 CR tras la carga. Puedes repetir mientras tengas saldo. Completa tres vueltas sin tráfico. Cuenta la mejor vuelta válida. Saltarse controles o rescatar el coche invalida esa vuelta. Abandonar consume la entrada y no publica marca.
5. **Busca la siguiente décima.** Una vez confirmado el tiempo vuelve la clasificación. El piloto queda destacado entre cuatro rivales por delante y tres detrás, ajustando la ventana en los extremos. Cuando hay tiempos visibles, el objetivo es vencer al siguiente rival más rápido por una milésima. El botón de reintento queda a alcance del pulgar.
6. **Defiende el récord.** El líder aparece ampliado junto a su coche, la bandera que haya autorizado y el objetivo para superarlo por una milésima. El juego consulta los avisos al entrar al reto y al montar la tarjeta en Carrera. Perder P1 genera un aviso del día con ámbito y clase. Recuperarlo lo retira. No hay notificaciones externas.

### Ejemplo de motivación

| Ámbito | Puesto ilustrativo | Mensaje útil |
| --- | ---: | --- |
| Mundo | 18.402 | Recorta 0,011 s para adelantar |
| Unión Europea | 6.719 | Misma vuelta, distinta clasificación |
| España | 412 | Un objetivo nacional para hoy |
| Illes Balears | 19 | A un puesto de entrar en el grupo de cabeza local |
| Pollença | 5 | Tu posición y alias locales |
| Port de Pollença | 2 | Una plaza hasta el liderato |
| Calle | — | Esperando a cinco pilotos con marca |

Son cifras de diseño. El cliente no rellena tablas con IA. En las zonas pequeñas no se muestran las diferencias exactas frente a otros jugadores. El ejemplo ilustra una sola marca que puede ser competitiva en varias escalas.

## Primer ciclo

| Día UTC | Entorno | Pista | Formato | Habilidad |
| --- | --- | --- | --- | --- |
| 23 dic | Sáhara | Vuelta al oasis | 3 vueltas | Conservar velocidad |
| 24 dic | Noruega | Ocho boreal | 3 vueltas | Controlar el deslizamiento |
| 25 dic | Suecia | Lazos del Aserradero | 3 vueltas | Leer cambios de apoyo |
| 26 dic | Brasil | Río de barro | 3 vueltas | Mantener tracción |

El ciclo inicial repite cuatro circuitos cerrados. La clase es la del garaje. Los coches propios aplican las mejoras y la personalización guardadas. Los demás son préstamos de serie. El reto conserva el historial de Libre, los fantasmas y el equipamiento del jugador.

## Clasificación, garaje y referencias

La cabecera muestra al líder de la tabla y el tiempo a batir. Debajo van los filtros de zona y categoría y la tabla centrada en tu fila. Se puede recorrer toda la clasificación y volver al puesto propio. El pie mantiene a mano el coche, el saldo y la entrada. Tocar el coche abre el garaje. Elegir o cancelar devuelve al reto, conservando los filtros. Solo se cobra la salida al arrancar. Las compras de taller se aplican y cobran por separado aunque se cancele la selección.

Cada salida consulta el orden del momento. Desde el puesto 56 se ven los fantasmas 54 y 55 en cian y 57 y 58 en magenta. Sus etiquetas siguen la posición oficial. En empate se usa el orden de recepción para decidir vecinos. Sin puesto se toman las dos últimas referencias disponibles en el extremo de la tabla. Los huecos por falta de grabación o consentimiento se respetan. Los fantasmas recorren cada vuelta sin colisiones y desaparecen al completar su tiempo. El jugador puede competir a solas si la clasificación está vacía.

La participación con trazadas se confirma desde privacidad. Cada mejor vuelta guarda hasta 1.800 muestras de tiempo en milisegundos, coordenadas virtuales en centímetros y ángulos en milirradianes. Solo los vecinos de tabla con consentimiento de ambas partes pueden acceder a la reproducción. En zonas pequeñas el tiempo se puede deducir de la reproducción aunque se oculte en la lista. Retirar el consentimiento elimina la trazada guardada. Antes del lanzamiento público hay que evaluar el riesgo de identificar a alguien comparando trazadas entre escalas, así como aplicar una caducidad automática.

## Cierre y premio

A las 00:00 UTC se cierra el día. Hay que registrar el resultado antes del cierre. El reloj se sincroniza al abrir el reto. La general mundial entrega 25.000 CR y 100 gemas por P1. Cada una de las cuatro clases mundiales entrega 10.000 CR y 40 gemas. Se concede un máximo de un premio diario por piloto, con prioridad para la general. Los empates exactos comparten título y cada colíder cobra. Las clasificaciones geográficas dan reconocimiento, sin saldo adicional. Estas cifras son una propuesta de balance para el piloto.

Los recibos del servidor se consultan al abrir el reto. El juego registra los pagos en la partida. Antes de activar la economía competitiva en público habrá que validar en servidor tanto las entradas de 100 CR como los saldos y la simulación. El prototipo usa la partida del cliente para la contabilidad.

## Qué tomamos de otros juegos

La [comparativa con fuentes primarias](comparativa.md) recoge tanto carreras como retos diarios de otros géneros. Tres decisiones cambian la experiencia de PRL.

- **Disponibilidad.** Una jornada completa permite competir con alguien de otro huso horario sin coordinar una salida en directo.
- **Rival alcanzable.** Tras la meta importa más la marca a una décima que un líder a veinte segundos. Los empates comparten puesto y el siguiente salta las plazas ocupadas. El orden de recepción estabiliza la vista.
- **Identidad local.** Para la prueba interna se usa proximidad geográfica voluntaria. El grupo por invitación que propone la comparativa queda como alternativa para grupos pequeños. No se afirma que alguien resida en la zona.

## Cobertura de la primera prueba

| Escala | Datos disponibles | Límites |
| --- | --- | --- |
| Mundial | Cualquier piloto registrado que active el ranking | No requiere GPS |
| Continente, UE y país | [230 países y territorios de Natural Earth](paises.md) | Se descartan fronteras y costas dudosas. La UE depende del país |
| Región, municipio y núcleo | [Illes Balears](espana.md), 67 municipios y 384 núcleos del extracto | La capa municipal aún no cubre el resto de España |
| Calle | [119 vías del Port de Pollença](geodatos.md) | Se requiere buena precisión y una única vía claramente más próxima |

El mapa se carga al abrir los ajustes geográficos. Una petición idéntica para todas las zonas evita que la URL revele el municipio. El navegador no solicita ubicación hasta que se pulsa el botón. El nombre de la zona se conserva en memoria para el selector. Sin red, el mejor intento pendiente de envío se puede reenviar en la misma sesión hasta el cierre. Este envío se pierde al recargar la página.

## Datos y límites de privacidad

La interfaz geográfica es experimental. En producción, antes de habilitar los niveles pequeños, revisar edad, consentimiento, tratamiento de los datos, retención y riesgo de vincular a un piloto con su ubicación. Para usuarios sin elegibilidad confirmada, la recomendación de lanzamiento es limitar a Mundo. El mínimo de cinco es un umbral de prueba, no una garantía de anonimato. Evaluar veinte para el lanzamiento. Nunca mostrar un mapa de los rivales.

- El GPS queda en memoria durante la consulta. La selección transmite códigos de zona que pueden identificar una calle, aunque el servidor no reciba latitud, longitud o número de portal. [Cobertura y atribución del extracto de calles](geodatos.md).
- Mundo recibe el alias, tiempo, coche y bandera si se comparte país. Ciudad, pueblo y calle muestran seudónimos distintos según el día y el ámbito. La respuesta SQL oculta los tiempos ajenos en esas vistas. Los tableros pequeños requieren cinco cuentas con marca. Una persona puede inferir relaciones al comparar puestos, incluso con estos límites.
- Se permite una elección de zona por día UTC y la retirada inmediata. El modo privado borra los códigos y oculta los tiempos. El historial de resultados sigue en la base y volver a participar puede hacer visible la marca del día. No se verifican domicilio, edad ni autenticidad del GPS.
- El esquema usa tablas privadas de preferencias, marcas, avisos y premios y un catálogo geográfico privado con RLS y procedimientos autenticados. El catálogo valida 801 códigos y sus relaciones. Una calle debe pertenecer al núcleo elegido y cada país a su continente. La prueba contrasta el SQL con los mapas mediante `scripts/daily-world-zones.mjs`. `daily_profiles` conserva la última preferencia y la fecha del último cambio. `daily_world` guarda una fila por cuenta, clase y fecha con tiempo entero en ms, fecha de mejora y semilla de seudónimo. Los resultados desaparecen al borrar el perfil. La migración no instala una purga automática. Antes de abrir al público conviene acordar y aplicar una ventana de conservación de 30 días para marcas provisionales.
- La UE es una clasificación adicional para países miembros. Europa y Unión Europea son tableros distintos. Puede faltar un nivel por cobertura o precisión. No se asigna a nadie una calle solo por estar en el mismo municipio.

## Integridad y operación

**Estado actual — piloto local.** El cliente valida controles y rescates. La base comprueba identidad, consentimiento, jornada, pista, vehículo e intervalo de tiempo. Solo sustituye la mejor marca cuando mejora. El servidor recibe un tiempo declarado. Un cliente modificado puede mentir. Las recompensas de prueba y los tiempos provisionales quedan aislados de producción.

**Antes de abrir la competición oficial**

1. Publicar una revisión de reglas por evento con coche, condiciones, semilla y versión de física. Iniciar el intento con un comprobante del servidor ligado a cuenta y jornada.
2. Capturar entradas y controles con el paso fijo de simulación. Adaptar el [verificador existente](../../server/time-attack-verifier.mjs) a los cuatro circuitos. Reproducir en servidor y calcular el cruce de meta allí. Comprobar paridad por plataforma y versión.
3. Separar provisional, confirmado, rechazado y en revisión. Limitar solicitudes por cuenta, conservar trazabilidad de decisiones y permitir reclamaciones. Proteger los niveles locales contra cuentas múltiples. No usar el GPS para certificar tiempos.
4. Solo entonces entregar una insignia competitiva. Evitar ventajas mecánicas. Medir el coste de descargar y reproducir cuatro trazadas simultáneas con redes móviles lentas.
5. Medir intentos por piloto, porcentaje válido, diferencia entre primer y mejor tiempo, repeticiones tras una mejora y retorno al día siguiente. Registrar únicamente eventos consentidos y agregados. Excluir ubicación, alias y texto libre de la analítica.

## Cómo revisarlo

Compilar con la configuración de Pages, servir el directorio dist y abrir la ruta indicada. La modalidad de práctica funciona sin Supabase. Para un entorno de prueba propio se necesita el esquema de pilotos y la [migración del reto](../../supabase/migrations/20261223225721_daily_world.sql). Usar el mismo proyecto para la sesión y las llamadas a la base. No incluir claves administrativas en el cliente.

La prueba SQL aislada se activa con `PRL_TEST_POSTGRES=1 node --test tests/daily-world-sql.test.js` y requiere las herramientas de PostgreSQL en PATH. Las pruebas de conducción usan progresos controlados con reloj de juego. Validar además con conducción humana completa, dos teléfonos y varias cuentas de prueba antes del despliegue. La aplicación permite practicar cuando falla la conexión. Un tiempo privado nunca se publica retroactivamente.
