# Fabricantes ficticios para PRL

Selecciona una marca en la [galería](index.html) para ver su cartel y sus modelos. **Firmas completas** muestra las 18 composiciones. La vista **En juego** muestra la firma a 105 × 30 px y los anagramas a 20 y 24 px. El botón circular cambia el fondo.

[Galería en escritorio](Marcas.png) · [Galería en móvil](Marcas-390.png) · [Tamaños de juego](Juego-390.png) · [Comparación de trazados](ensayo.png)

La propuesta es provisional. Conserva los 100 identificadores y nombres de [Campaña](../03-Campaña/catalogo.json). Reutiliza denominaciones de la colección cuando dan una identidad clara a la familia. Los 18 símbolos y los 18 rótulos se dibujaron con geometría propia. Se mantienen los nombres de la primera propuesta.

## Criterio gráfico

El emblema identifica al fabricante en una posición estrecha de la parrilla. La firma combina ese mismo trazado con letras hechas a medida para el espacio de una ficha. Ambos se imprimen a una tinta.

- KAZE se reconoce por los cortes adelantados en la K y el rótulo inclinado. MIDORI usa una hoja en tres piezas y letras redondeadas en minúscula.
- BOREAL emplea una rosa de los vientos con el centro abierto. MONTANE conserva el perfil de montaña. REDMESA usa un bisonte de frente.
- CROWNE y FIERA contrastan el símbolo anguloso con remates de tipografía clásica. INGOL invierte las letras dentro de una placa. LEVANTO gira tres álabes alrededor de un eje.
- El cartel de color cambia al elegir marca. Los colores del muestrario son orientativos y no se imponen a los SVG.

Queda pendiente comprobar la disponibilidad comercial de los nombres.

## Cómo presentarlos

- En una carrera con el mismo modelo para todos, muestra el símbolo junto al nombre requerido. Para Silver S15 corresponde KAZE. La regla `same-model` sigue exigiendo ese coche concreto.
- Una prueba abierta a todos los KAZE admitiría Silver S15, Hakone R34, Kaze 240 y Hako 71. Para habilitarla haría falta una regla de fabricante separada y comparar los identificadores de marca conocidos. Dos respuestas `null` jamás habilitan una inscripción.
- El patrocinador identifica al organizador comercial del evento. Puede acompañar a la marca en un espacio distinto, sin condicionar la elegibilidad.
- Si ya se lee el nombre al lado del símbolo, envuelve el SVG en un elemento con `aria-hidden="true"` para evitar anunciarlo dos veces.

## Integración

Carga [marcas.js](marcas.js) como script clásico. No requiere ninguna otra descarga.

```js
const marca = window.prlMarca('fairwind', 24)
if (marca) {
  icono.innerHTML = marca.svg
  fabricante.textContent = marca.name
}
```

Devuelve `{id, name, svg, firma}` o `null`. El parámetro de tamaño controla solo el anagrama, cuyo valor predeterminado es 24 px. Para la firma horizontal usa `marca.firma`, con `viewBox="0 0 210 60"` y clase `prl-firma`. Al escalarla con CSS conserva la proporción de 3,5 a 1. El SVG usa `currentColor`, contiene un título accesible y carece de identificadores internos. Se pasa el ID de guardado. Para Silver S15 se admite además `s15`, alias de `fairwind`.

## Decisiones de catálogo

- STERN agrupa Stern GTR, Stern A45 y Stern GL 63. Hay que revisar por separado el origen de `boxer` en `vehicleOrigin`, que figura como japonés. `boxer-s` es el Boxer STI de BOREAL.
- PRISMA reúne tres prototipos de distintas procedencias, Volt N, Iska RS y Prisma 74. El fabricante ficticio es independiente del país de cada coche.
- El [CSV](asignaciones.csv) relaciona los 100 modelos y sus identificadores de guardado y malla con el fabricante. El [JSON](fabricantes.json) permite consultar en ambos sentidos. Hay [símbolos](simbolos/) y [firmas](firmas/) en SVG individual.

## Revisiones

Edita las listas de `familias` en [marcas.js](marcas.js). La propuesta se mantiene fuera del guardado y los datos de campaña. Para regenerar la hoja y las exportaciones, ejecutar desde esta carpeta con Node.

```sh
node generar.mjs
node --test marcas.test.mjs
```

Con Playwright y Chrome instalados, `node vista.mjs` comprueba las 54 muestras, los botones y la maquetación en ocho anchos. Acepta la ruta del módulo de Playwright como primer argumento y `CHROME_PATH` para otro ejecutable de Chrome.
