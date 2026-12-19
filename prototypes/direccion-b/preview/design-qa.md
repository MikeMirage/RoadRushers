# Revisión visual · PRL · Noche en el puerto

La revisión cubre un prototipo de dirección de arte en vertical. La carrera se resuelve automáticamente para probar el último premio de Club. El saldo y la colección son datos locales de demostración y se reinician al recargar.

## Referencias y evidencia

Los originales de Nano Banana son [B1, inicio y estudio](public/B1-estudio.png), [B2, blíster](public/B2-coleccion.png) y [B3, iconos](public/B3-iconos.png). Cada PNG mide 2048 × 2048. Se comparó el diseño B nocturno elegido con la propuesta de color de la imagen aportada por el jugador.

Se capturó la pantalla en el navegador de Codex a escala 1, con un área útil de iPhone de 393 × 852 píxeles CSS y un escritorio de 1400 × 1200. Se verificaron ambas dimensiones en el elemento de pantalla. La composición ajusta los paneles originales al ancho o alto del teléfono sin deformar el coche. Los recortes del prototipo se inspeccionaron a 393 × 852 y junto a la fuente en el mismo encuadre. La barra del sistema y la zona segura solo se incluyen en la interfaz interactiva.

Las capturas de inspección se mostraron en la sesión. Los enlaces siguientes reproducen las vistas comparadas en el visor local, con los controles activos.

| Vista | Referencia y pantalla | Comprobación |
| --- | --- | --- |
| [Inicio](http://127.0.0.1:5204/?paso=inicio) | [Original B1 y visor](http://127.0.0.1:5204/lamina.html?comparar=inicio) | Puerto nocturno, dorsal, cuatro faros, título legible en una línea, Liga Club, progreso de 8/10 y dos cartas por carrera. |
| [Premio](http://127.0.0.1:5204/?paso=premio) | [Original B2 y visor](http://127.0.0.1:5204/lamina.html?comparar=premio) | El blíster cabe entero. Las diez cartas y Abrir premio explican el siguiente paso. |
| [Estudio](http://127.0.0.1:5204/?paso=estudio) | [Original B1 y visor](http://127.0.0.1:5204/lamina.html?comparar=estudio) | El aro de B2 une ambas vistas. La carrocería ocupa casi todo el ancho sin cortar las ruedas. Hay primer plano de los faros y acceso al garaje. |

## Hallazgos y correcciones

1. P1 resuelto. En la primera captura la tira central del botón imponía una fila de 2252 px sobre un área de 72 px y el amarillo desaparecía. Se fijó la altura de la textura y se solaparon los cortes. En las tres capturas de revisión el amarillo y el texto negro se leen con claridad. Se comprobaron también los botones del regalo y del detalle.
2. P2 resuelto. El logotipo tenía un fondo rectangular visible y el aro del estudio invadía el cierre. Se suavizaron los bordes del logotipo, se centró el aro y se ajustaron tipografía y márgenes. La versión final mantiene el título en una línea y el cierre separado.
3. P1 resuelto. Al enfocar Ver detalle se desplazó la pantalla 211 px y se vio parte del teclado oculto. Se limitó el desplazamiento en la vista fija del juego. Se repitió la prueba y el desplazamiento quedó en 0 px al abrir detalle, garaje y estreno.
4. Se observó una incidencia aislada de MutationObserver en la primera sesión de la lámina, sin archivo de origen indicado. No apareció de nuevo al recorrer las tres comparaciones. Las pruebas de la demo individual y del HTML autónomo no registraron errores de consola. No se apreció impacto en las acciones probadas.

## Decisiones de diseño

- Barlow Condensed Black Italic y DM Sans conservan el contraste tipográfico entre nombre de evento y datos. Se usa el amarillo en el botón, el cian en el estado activo y el fucsia en reflejos y celebraciones.
- Los iconos del casco, cronómetro, trofeo, coche y banderas proceden de B3. El texto se mantiene debajo de cada uno.
- El premio pasa por dos momentos. Primero se completan las cartas y se abre el envase. Después se presenta el coche de B1. Ver detalle abre un recorte ampliado de la carrocería. La imagen prerenderizada carece de rotación 3D.
- La animación de cartas y las monedas son efectos de interfaz. El confeti respeta la preferencia de movimiento reducido.

## Comprobaciones

- Regalo diario de 680 a 760 CR, intento de segundo cobro durante la sesión, tarjetas informativas de los modos y consulta del progreso.
- Correr gratis, entrega de 2 cartas, 10/10, apertura desde el blíster o el botón, estudio, detalle, garaje, Estrenar en Club y Repetir demo.
- Se abrió y recorrió por separado el HTML autónomo mediante un servidor temporal sin archivos auxiliares. No se ha probado la firma de iOS ni el rendimiento en un dispositivo físico.
- Integridad del visor verificada en 28 archivos, compilación correcta y cuatro pruebas de empaquetado superadas.

No quedan incidencias P0, P1 o P2 reproducibles en el recorrido revisado.

final result: passed
