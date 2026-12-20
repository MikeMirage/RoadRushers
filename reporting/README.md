# Parte diario de RoadRushers

El panel local se abre directamente en artifacts/diario/index.html. Los MP4 y JSON deben permanecer junto al HTML. La automatización de Codex de este Mac se ejecuta a las 19:00 locales. Necesita el equipo disponible, conexión, gh autenticado, Google Chrome, Node 24 o superior y la voz sintética Mónica de macOS. No depende de APIs de pago ni usa el perfil de juego del propietario.

## Generar un parte

Desde la raíz del clon completo, instalar una vez con `npm ci --prefix reporting`. Después:

```sh
node reporting/tag.mjs --crear
node reporting/daily.mjs artifacts/guion.json
node reporting/daily.mjs --panel
```

El último comando solo reconstruye el HTML. Sin archivo de guion, el segundo comando hace una grabación general del garaje con recuento automático. Usar [el primer guion](estreno.json) como modelo para comentar cambios concretos. Indicar el SHA de main, título y siguiente prueba. Cada escena contiene título, locución, lista de clics [segundos desde inicio de escena, x, y] y texto que debe aparecer al final. La captura empieza en el garaje móvil de Pages a 414 × 800 y continúa sin reiniciar entre escenas. No usar acciones de pago, cuentas reales ni formularios externos. La voz se sintetiza localmente a 162 palabras por minuto.

El primer parte cubre desde medianoche local. Los siguientes cubren los commits alcanzables desde origin/main que faltaban en el último parte. No incluyen carpetas de Drive, ramas sin integrar ni cambios sin commit. Se consulta el flujo de Pages antes y después de grabar. Si la revisión publicada no está verificada, se interrumpe el proceso. Repetir fecha y SHA conserva el vídeo existente. Un día nuevo sin commits tiene parte de continuidad. El panel filtra por autor, asunto o SHA y enlaza las pruebas de GitHub. El control de alcance de servicios es editorial y debe revisarse al habilitarlos.

El dashboard y sus datos quedan en artifacts, excluido de Git. Conservar una copia de esa carpeta si se migra de equipo. Las etiquetas se crean localmente. Véase [la guía de colaboración](../CONTRIBUTING.md).
