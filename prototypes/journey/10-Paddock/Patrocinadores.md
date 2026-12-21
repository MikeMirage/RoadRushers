# Patrocinadores de competición

[Vista compacta](./Patrocinadores-390.png) · [Muestras a escala real](./Patrocinadores.html) · [Script para integrar](./patrocinadores.js)

Las cinco marcas forman parte de la familia de automoción del catálogo de PRL en `src/advertising-brands.js`. GRIPZEN ya aparece en el montaje de rally de `src/rally-event-kit.js` y en las banderas de `src/feather-flags.js`. Las versiones de competición tienen letras y símbolos dibujados en SVG para que la marca se reconozca en horizontal y a una tinta. La asignación a cada prueba es una propuesta para el prototipo.

| SVG | Símbolo | Copas y torneos |
|---|---|---|
| [GRIPZEN](./patrocinador-gripzen.svg) | Doble huella de neumático | Club, Montaña y Rally Mundial |
| [PISTORA](./patrocinador-pistora.svg) | Pistón | Bosque y Japón |
| [RIMNEX](./patrocinador-rimnex.svg) | Llanta de cinco radios | Lagos y Mundial |
| [TORQIVA](./patrocinador-torqiva.svg) | Cubo de transmisión | Desierto, Brasil y Club Open |
| [BRAKVOLT](./patrocinador-brakvolt.svg) | Disco de freno y rayo | Invierno y Rally Internacional |

## Uso

Incrustar `patrocinadores.js` como script clásico. La función pública `window.prlPatrocinador('cup-club')` devuelve el SVG con nombre accesible y tamaño inicial de 100 × 22 px. Se pueden definir el color y ancho por CSS con `.prl-patrocinador`. Mantener la altura proporcional. Una prueba desconocida devuelve la cadena vacía. Los logotipos son transparentes y usan `currentColor`, sin fuentes, dependencias de red ni identificadores compartidos.

## Comprobaciones

Las 16 pruebas locales cubren las 12 asignaciones, la coincidencia con el calendario y el catálogo de marcas, la unicidad y el manejo de referencias no válidas. Chrome comprobó los límites de los cinco rótulos y 20 representaciones, incluidas las tres escalas de competición de 90 × 20, 100 × 22 y 110 × 24 px.

```sh
node generar-patrocinadores.mjs
PRL_CODIGO=/ruta/al/checkout PRL_CAMPANA=../03-Campaña/campana.mjs node --test patrocinadores.test.mjs
node vista-patrocinadores.mjs /ruta/a/playwright/index.mjs
```
