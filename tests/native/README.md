# Smoke test iOS independiente

Este harness contiene únicamente un target XCUITest. Su bundle y sus productos son distintos de `dev.roadrushers.prototype`; no incluye un target, dependencia, copia ni referencia al proyecto productivo del juego. La fase de preparación solo compila el runner en una carpeta nueva bajo `/tmp`.

Usa APIs públicas: `XCUIApplication(bundleIdentifier:)`, consultas de accesibilidad, `tap()`, esperas de XCTest y capturas adjuntas del propio app. Según [la documentación de Apple](https://developer.apple.com/documentation/xcuiautomation/xcuiapplication/init(bundleidentifier:)), si el scheme/productos no proporcionan una app con ese identificador, se lanza la instalación existente. No usa CUA, AppleScript, coordenadas deducidas, JavaScript inyectado ni APIs privadas.

## Preparar sin ejecutar

```sh
node scripts/ios-smoke-test.mjs --prepare
```

Genera un proyecto aislado, `DerivedData`, `build-for-testing.log`, `harness.json` y `.xctestrun`. La preparación no instala el runner ni interactúa con el juego. Puede necesitar permiso de acceso a las cachés de Xcode. No requiere cuenta Apple ni firma de distribución.

Preparación comprobada el 30/11/2026: **TEST BUILD SUCCEEDED**, Xcode 26.3, SDK iPhoneSimulator 26.2. Harness compilado en `/tmp/rr-ios-smoke-ItEsbt`. Se compilaron únicamente los productos del runner. Este resultado acredita compilación, no funcionamiento del recorrido UI.

## Ejecutar sobre una snapshot autorizada

Esperar a que el integrador termine de instalar la snapshot final. No correr mientras se cambia branding o se actualiza el `.app`. Proporcionar su SHA-256 de `public/index.html`; una discrepancia detiene el comando antes de la prueba:

```sh
node scripts/ios-smoke-test.mjs --run \
  --harness /tmp/rr-ios-smoke-ItEsbt \
  --simulator 6E76B1F1-05D7-40DF-A154-7234B8BB530B \
  --expected-index-sha256 HASH_FINAL_DE_64_CARACTERES
```

La fase de ejecución instala el runner de prueba y relanza la app ya instalada mediante la API pública. No crea una build del juego ni lo reinstala desde este proyecto. No borra sus datos. Requiere autorización de coordinación para no competir con otra instalación o sesión de QA.

La prueba abre Carrera en el primer óvalo y pulsa «Correr ahora». Comprueba que «Reiniciar intento de contrarreloj» está disponible antes de pausar. Pulsa «Reiniciar sesión», vuelve a comprobar el reinicio rápido y regresa con «VOLVER A CARRERA». Los toques se hacen sobre controles accesibles y habilitados. Si falta alguno se adjunta la evidencia disponible.

Cada espera de elemento está acotada a 20 segundos, el test a 120 segundos y el proceso completo a 240 segundos. La compilación tiene un máximo de 180 segundos. No hay reintentos automáticos. Los [timeouts de XCTest](https://developer.apple.com/documentation/xctest/xctestcase/executiontimeallowance) necesitan `-test-timeouts-enabled YES`; el comando lo incluye y fija también el máximo del test.

## Evidencia y límites

Cada ejecución crea `run-<aleatorio>/` dentro del harness, con:

- `app-before.json` y `app-after.json`: hash de la snapshot instalada y manifiesto del bundle para detectar cambios durante la prueba.
- `test.log`, `Smoke.xcresult`, `test-summary.json` y `result.json`: resultado real del runner; stdout solo muestra metadatos de esta prueba.
- `attachments/`: cinco capturas del propio app y alcance de la observación si se completa el recorrido. Los fallos pueden aportar una captura y las etiquetas de botones del app objetivo, sin inspeccionar otras apps.

Las [capturas XCUITest](https://developer.apple.com/documentation/xcuiautomation/xcuiscreenshot) se conservan como adjuntos de XCTest y se exportan con `xcresulttool`. Revisar los adjuntos y el número de tests antes de atribuir éxito visual. `test-command-passed-review-attachments` significa que el comando pasó y el bundle no cambió, pendiente de revisar esa evidencia.

Esto verifica navegación automatizada y transiciones de estado en WKWebView. No acredita conducción humana, una vuelta completada, precisión del ghost, FPS, latencia de entrada, temperatura ni rendimiento en un iPhone físico. Una compilación o la aparición del splash no sustituyen este recorrido.
