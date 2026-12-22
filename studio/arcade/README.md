# Lince 27 · Prototipo de Arcade

Esta rama conserva la demo sobre la base `a91dca9` con su V4 y el montaje independiente de la carrocería. El coche se prueba en la demo, fuera del catálogo de 100 y de la partida. Mantener la rama separada de la versión jugable.

Desde la raíz, ejecuta `npm ci` y `node studio/arcade/build.mjs`. Abre `output/arcade/index.html` para probar la versión autónoma, incluso sin red.

Para repetir la comprobación de escritorio y móvil con Chrome y Playwright, define `PLAYWRIGHT_ROOT` como el directorio que contiene la instalación de Playwright y ejecuta `node lab/test-k.mjs`. El directorio `lab` también conserva el recorrido y la cámara de prueba. Los ficheros de salida se regeneran localmente.
