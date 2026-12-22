# Carteles con QR

[Abre el generador en Pages](https://mikemirage.github.io/RoadRushers/compartir/), elige pista y salida y, si quieres, escribe un tiempo. Puedes guardar un PNG de 1080 × 1440, copiar la invitación o entrar en la prueba. El código abre el modo y el sector elegidos. El tiempo es texto del cartel y del mensaje. La invitación no sube el fantasma, la identidad ni el guardado. No incluye recompensas por invitación.

## Trabajar desde Cloud

Desde la raíz, `node studio/qr/generar.mjs` crea `artifacts/qr/PRL-Compartir.html`. Es un HTML autónomo con las miniaturas, mapas y matrices QR. Se puede abrir sin red para preparar carteles. Jugar desde el enlace requiere acceso a la web de PRL.

La compilación de Pages genera `dist/compartir/index.html` por separado. El juego y el paquete móvil no cargan el generador. Comprueba el catálogo con `node --test tests/qr-share.test.js`.

## Fuentes

- `template.html` contiene la interfaz y el diseño del cartel.
- `all-choices.json` conserva los nombres, modos, sectores y destinos del prototipo. Hay 49 circuitos y 270 salidas, incluidas 87 de sector.
- `paths.json` contiene los mapas vectoriales por identificador. Las portadas se leen de los recursos del juego.
- `all-routes-qr.json` guarda cada matriz bajo su URL. Reordenar o traducir las opciones mantiene la relación entre el cartel y su código. Si añades una URL, incluye su matriz binaria cuadrada con un módulo blanco de margen y comprueba que al escanearla devuelve el enlace completo. Se conserva el generador original de Core Image en `catalogue-all.swift` para regenerar y verificar el conjunto en macOS. El catálogo incluido funciona en Cloud con Node.
