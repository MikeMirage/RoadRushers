# Pocket Racing League · Dirección técnica de escenarios

La prueba clave es reconocer la curva, la superficie y el límite útil de la pista en el teléfono antes de fijarse en los detalles del paisaje. La imagen de **Reunión A** define cómo iluminar las formas y agrupar el follaje. **Bosque A** define la relación entre asfalto, sombras y vegetación. **Sáhara B** conserva el paisaje de cobre con la arena clara y el relieve de Palmeral. **Noruega A** utiliza la proporción del vehículo de la tercera pasada.

[Comparar las nueve pistas](../artifacts/production-week/iteration-22-rally/overpaint.html) · [Ver las variantes del atlas](../artifacts/production-week/iteration-22-rally/index.html)

## Encuadre y lectura de la pista

- La prueba reproducible usa 390 × 844 puntos, densidad 2, vehículo Raptor a 18 m/s, cámara alta y línea de marcha centrada. La captura del motor mide 780 × 1688 píxeles. Los conceptos tienen otra relación de aspecto. Al comparar, registra el centro de la camioneta y la curva siguiente. Evita estirar la carrocería para compensar un recorte.
- La referencia orientativa sitúa el centro de la camioneta cerca del 61 % de altura. En arena y nieve busca unas cinco o seis anchuras de carrocería a esa altura. Si hay perspectiva fuerte, mide sobre la perpendicular a la pista en el eje trasero. La anchura local predeterminada de ambos tramos es de 12 m.
- La silueta de los árboles puede recortar el borde superior del encuadre. Mantén despejada la visual entre cámara, techo, salida de curva y punto de frenada. Las sombras pueden cruzar la pista. Revisa que siga leyéndose la dirección de la camioneta en la zona más oscura.
- En rally manda una superficie continua. El centro compactado está a 10,5 cm bajo la referencia en arena, 14 cm en nieve y 8,5 cm en barro. La pendiente se suaviza a ambos lados y se rompe de forma irregular. Las rodadas se cruzan y pierden intensidad antes del arcén. El desnivel es transitable. Las bandas de pintura y los pianos pertenecen a los circuitos de asfalto.

## Guía por escenario

Los colores son valores sRGB de entrada a los materiales del estudio, antes de las luces, la niebla y la exposición. La última columna recoge el criterio para revisar cada toma. Los porcentajes indican la posición sobre la vuelta que usa la cámara de prueba.

| Pista y toma | Silueta y materiales | Tratamiento de luz y criterio de revisión |
|---|---|---|
| [Sáhara B · Cañón de cobre](../artifacts/production-week/iteration-22-rally/overpaint/sahara-v2.png) · 23,5 % | Lecho albaricoque `#FF9C4F`, arena de miel `#FFD58B`, salientes erosionados, yucas y grupos de piedras de tamaños desiguales. Los flancos de cada mesa deben mostrar estratos y pequeñas roturas. | Sol cálido y relleno índigo. El terreno muestra una boca de sombra en un lado y un labio soleado en el opuesto. Al girar, las zonas de oclusión siguen la orientación del terreno. Vigilar las rodadas excesivamente rectas y el polvo que tape la zaga. |
| [Noruega A · Casas del fiordo](../artifacts/production-week/iteration-22-rally/overpaint/norway-v3.png) · 36,3 % | Nieve compactada `#94BCE0`, polvo `#ECF7FF`, tejados ondulados, tablones rojos, pequeños cristales cálidos. En cada abeto, cinco niveles de ramas con puntas de verde visibles bajo la nieve. | Rebote azul y un reflejo suave en el banco exterior. Las ventanas se leen incluso a contraluz. Comprobar en la recta que los surcos se distinguen del tono general y que sigue habiendo espacio para corregir un derrape. |
| [Reunión A · Salto de agua](../artifacts/production-week/iteration-22-rally/overpaint/reunion.png) · 31 % | Barro `#A46139`, musgo `#608333`, hojas anchas, cápsulas florales y helechos. Dos saltos de caudal desigual sobre roca cubierta de musgo, salpicaduras, espuma, poza y fondo de palmeras. | Sol dorado entre las copas. Parches de sombra fría separados por claros. El charco refleja luz de cielo sin borrar la rodada. El salto se reconoce detrás del primer plano y conserva una abertura hacia la poza. |
| [Bosque A · Pinar de mayo](../artifacts/production-week/iteration-22-rally/overpaint/woodland.png) · 6,4 % | Asfalto pizarra `#465267`, coníferas oscuras, robles amarillentos y claros de flores blancas. Alternar ramas pequeñas y grandes masas de copa. | Sol bajo, relleno azul y bandas diagonales sobre el asfalto. Mantener visible el doble cambio de dirección. A velocidad alta, agrupar las flores para evitar destellos aislados. |
| [Gran Premio A · Domingo de carreras](../artifacts/production-week/iteration-22-rally/overpaint/grandprix.png) · 16,9 % | Asfalto `#414950`, graderío con cubierta de lona clara, grupos de público y neumáticos negros con hueco central. Césped más abierto que en el bosque. | Luz de tarde rasante. Separa la sombra de la grada de las filas de neumáticos. La lona debe tener una lectura común y el público aportar variación local. Pendiente de más detalle de estructura y gestos del público. |
| [Amalfi B · Playa de coral](../artifacts/production-week/iteration-22-rally/overpaint/amalfi.png) · 22,5 % | Arena coral `#FFC889`, mar turquesa `#009CAE`, sombrillas a grupos, buganvillas, palmas con hojas curvadas y veleros pequeños. | Sol melocotón y cielo frío. La espuma señala la orilla, la sombra de las palmeras indica profundidad. Conservar claros entre los grupos y comprobar que los mástiles se leen contra el mar. |
| [Tokio A · Distrito eléctrico](../artifacts/production-week/iteration-22-rally/overpaint/tokyo.png) · 78,1 % | Asfalto húmedo `#334566`, acentos `#1CFFFF` y `#F8009A`. La calle se cierra con tiendas, voladizos y fachadas. | El reflejo de los laterales se rompe sobre la calzada. El centro queda suficientemente oscuro para leer los faros. Próximo ajuste de geometría en las esquinas de los edificios, persianas y franjas de luz cálida a pie de calle. |
| [Shanghái C · Perla de neón](../artifacts/production-week/iteration-22-rally/overpaint/bund.png) · 54,4 % | Asfalto `#3C4973`, río `#304CBE`, acentos `#45F1FF` y `#E751F6`. La silueta de las dos esferas debe quedar libre contra el agua. | Cielo violeta y reflejos fríos. Reservar el acento cálido para ventanas y torre. Aún se necesita más separación entre niveles, muelle, edificios y pasarela sobre la pista. |
| [Pirineos B · Puerto de otoño](../artifacts/production-week/iteration-22-rally/overpaint/pyrenees.png) · 76,6 % | Tierra ocre `#E4A433`, asfalto `#5C4B4D`, robles de cobre y abetos de tono tostado. Los cables y cabinas aportan escala frente a las rocas. | Sol anaranjado, sombras violáceas, hojas al borde. Mantener legible el conjunto del teleférico y la señalización durante la curva. Falta enriquecer las laderas y prolongar la lectura de los cables. |

## Cómo se construye la escena

**Terreno.** `src/rally-stage.js` define la elevación transversal que consulta el vehículo. `src/rally-landscape.js` calcula la distancia al borde para cada vértice. El material de arena y nieve reconstruye la orientación transversal en el fragmento, mezcla suelo compacto y suelto, y añade sombra de contacto, cara iluminada y surcos a escala distinta. Los surcos deben desplazarse con el mundo durante la conducción. El relieve físico se mantiene independiente del detalle del material.

**Vegetación.** `src/biome-foliage.js` genera una hoja de texturas RGBA de 512 × 512 con celdas de 128 píxeles y mipmaps. Los recortes de ramas, flores, agujas y nieve se pintan con una semilla fija al inicializar. La geometría en abanico tiene curvatura, normales orientadas al cielo, sombras reales y variación de tono por vértice y por instancia. El recorte alfa evita ordenar capas translúcidas a lo largo de la pista. Un abeto completo tiene 156 triángulos, un roble 112, una palmera 70 y una mata 24.

**Colocación.** `src/biome-art.js` coloca los pivotes a la altura interpolada de los mismos triángulos que se ven en el suelo. Mezcla escalas y giros deterministas, verifica la distancia al tramo más cercano y reserva espacio para hitos. El sombreado local se incorpora a los colores del terreno durante la construcción. El resto del fotograma se resuelve con las luces de la escena.

**Hitos.** `src/biome-landmarks.js` agrupa cada modelo con sus piezas en una malla indexada compartida. Las cabañas usan listones con juntas oscuras, ventanas con travesaños y luz mínima cálida, tejados con caída lateral y un manto que redondea los aleros. Las cascadas usan varias láminas curvas de agua, una poza ondulada y gotas animadas en el shader con el reloj compartido del escenario. Las ventanas evitan añadir luces puntuales por edificio.

El juego y el estudio comparten la nueva vegetación y los hitos de seis entornos, además de la roca estratificada del Sáhara. El módulo `src/copper-canyon.js` agrupa las mesas erosionadas, los cantos, los cactus, las yucas y las matas secas en cinco lotes instanciados. La dirección de luz de cada variante y el encuadre de prueba se controlan en `studio/tramos/direccion.js` y `studio/tramos/index.html`. El estudio incluye decorado adicional, presets y un vehículo de referencia. Los overpaints sirven para guiar la comparación. Las imágenes generadas permanecen fuera del render jugable.

## Presupuesto verificado

Conteo de triángulos de decorado para los escenarios de juego con la anchura local inicial, incluidas las instancias y el terreno, antes de la guía de carrera. Los lotes se cuentan como hijos de la escena de decorado. Quedan fuera el coche, el HUD, la carretera adicional, las pasadas de sombra y las piezas exclusivas del estudio.

| Escenario | Lotes de decorado | Triángulos |
|---|---:|---:|
| Sáhara | 11 | 90.745 |
| Noruega | 7 | 94.244 |
| Reunión | 7 | 93.437 |
| Bosque | 9 | 76.444 |
| Gran Premio | 7 | 101.898 |
| Amalfi | 9 | 91.689 |
| Pirineos | 7 | 84.672 |

El conjunto de pruebas existente limita el escenario a 105.000 triángulos y 11 hijos, comprueba datos finitos y lanza rayos entre techo y cámara en 16 posiciones y tres desplazamientos laterales. El conteo de geometría y los pases de Chrome sirven para detectar regresiones. El coste real en iPhone requiere medir tiempos de GPU, consumo térmico, memoria y estabilidad de las sombras con el teléfono físico.

## Repetir la revisión

Con el servidor Vite en el puerto 5217 y el entorno de QA de la estación de trabajo disponible, estos comandos reproducen las tomas y verifican la conducción táctil.

```sh
node --test tests/rally-landscape.test.js tests/rally-stage.test.js
node artifacts/qa-course/ver-tramos.mjs final sahara:b norway:a reunion:a woodland:a grandprix:a amalfi:b tokyo:a bund:c pyrenees:b
node artifacts/qa-course/ver-tramos.mjs play norway:a reunion:a woodland:a grandprix:a amalfi:b pyrenees:b
```

Para aceptar una nueva versión, compara la toma inicial y luego conduce la salida de curva. Busca ramas que atraviesen la cámara, saltos de sombra, paredes que corten una cubierta de nieve, reflejos que viajen con la pantalla y grupos repetidos a intervalo fijo. En rally, prueba ambos hombros y la reincorporación. El aviso de salida y la recuperación deben seguir respondiendo al terreno, incluso con la calidad de los efectos reducida.
