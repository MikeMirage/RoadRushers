# Ubicación local del reto diario

**Piloto limitado al Port de Pollença, Mallorca.** El teléfono sugiere la zona donde se juega. Un acierto no demuestra el domicilio ni impide simular una ubicación. Este piloto de calle geográfica es distinto de la propuesta de grupo privado por invitación de la [comparativa](comparativa.md).

## Uso y privacidad

Invocar `await locate()` de [geo.js](../../web/daily/geo.js) en el propio manejador del toque, antes de esperar otras operaciones. Importar el módulo no solicita permiso. El módulo comprueba la activación del usuario cuando el navegador la expone. En los demás navegadores la interfaz debe mantener la misma condición. Se necesita un contexto seguro y permiso para [getCurrentPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition). Se solicita una lectura nueva de alta precisión con un límite de 12 segundos para la adquisición. El navegador decide qué sensores o servicios utiliza.

El módulo resuelve la lectura en memoria sobre un extracto fijo. No inicia seguimiento, escribe registros, guarda la posición ni envía coordenadas. El proveedor de ubicación del dispositivo puede usar su red. La aplicación recibe `zones` con los códigos y `labels` con nombres para mostrar. Si falta cobertura devuelve ambos objetos vacíos. Si falta permiso, falla la lectura o se agota el tiempo, rechaza la promesa con un mensaje local. Mantener el modo mundial disponible en todos los casos.

Presentar los niveles disponibles antes de confirmar. Enviar al guardar únicamente los códigos elegidos y los superiores aceptados. Un código OSM de calle es público y permite reconstruir la vía aunque no se envíen coordenadas. Explicar esa precisión antes de compartir, permitir descartarla y evitar que el código llegue a telemetría, URL, fantasmas o perfiles públicos. La lectura en sí no guarda la elección.

## Qué se puede resolver

- El extracto cubre de 3,065 a 3,102 grados este y de 39,889 a 39,916 grados norte. Solo se aplica si el radio de precisión más cinco metros cabe dentro. El rectángulo es el área de trabajo del piloto, incluye parte de la bahía y no equivale a un límite administrativo.
- El área admite Europa, Unión Europea, España e [Illes Balears R348981](https://www.openstreetmap.org/relation/348981). Los dos primeros campos usan EU con claves distintas. Fuera del área se omiten todos los niveles, incluso en otras partes de Mallorca.
- [Port de Pollença N142778723](https://www.openstreetmap.org/node/142778723) es un núcleo de población representado por un punto. Se propone como `town` con precisión de hasta 80 m, margen de 40 m al borde y una distancia a la vía urbana más próxima que, sumada al radio de precisión, no supere 100 m. Se omite `city`. La proximidad es una aproximación y puede fallar en playas y periferia.
- Para `street` se exigen precisión de hasta 10 m, distancia al eje más radio de hasta 18 m y ventaja sobre el segundo nombre superior al doble del radio más 4 m. En un cruce se omite la vía dudosa. La distancia se mide al segmento más próximo en un plano local aproximado en metros. Las vías auxiliares también pueden impedir una coincidencia. Los umbrales son conservadores y requieren mediciones sobre el terreno.

## Datos y atribución

**[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**. El [extracto adaptado zones.json](../../web/daily/zones.json) se distribuye bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Mantener este crédito enlazado junto al selector y facilitar el acceso al JSON al distribuir el piloto. Vite incorpora la geometría al módulo compilado. El JSON original se puede ofrecer aparte.

El [extracto de la API de OpenStreetMap](https://api.openstreetmap.org/api/0.6/map.json?bbox=3.065,39.889,3.102,39.916) se obtuvo durante el desarrollo. El cliente no consulta esa URL. Se conservaron las líneas públicas de vías con nombre y las vías principales sin nombre para detectar ambigüedad, excluyendo áreas y accesos declarados privados. Cada línea de `streets` en `lines` contiene pares de longitud y latitud en grados. Las geometrías originales pueden prolongarse fuera del recorte.

Hay 119 nombres seleccionables que empiezan por carrer, passeig, avinguda o plaça. Para reunir varios tramos homónimos se usa el menor identificador de vía del grupo dentro del extracto. Por ejemplo, [Passeig Saralegui W50894046](https://www.openstreetmap.org/way/50894046) reúne tres tramos. El código identifica una vía representativa. Antes de ampliar la cobertura, separar nombres por núcleo, revisar homónimos y mantener las equivalencias existentes cuando OSM divida una vía.

## Verificación

Ejecutar `node --test tests/daily-geo.test.js`. Las pruebas usan puntos públicos y un navegador simulado. Verifican el permiso, el error, la cobertura, el cruce, las precisiones, el agrupamiento y la atribución. Queda pendiente comprobar posición y permisos en un móvil físico.
