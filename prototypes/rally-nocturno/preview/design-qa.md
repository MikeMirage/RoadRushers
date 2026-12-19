# PRL · Rally nocturno

## Alcance y referencias

Maqueta vertical con entrega de cartas, apertura de un coche, vista de detalle y estreno en Club. Se mantuvo intacto el juego y la versión B. Se interpretó DR como DiRT Rally. El propósito era transmitir derrape y peso en una escena nocturna de puerto.

- [Referencia nocturna anterior](public/B1-estudio.png), [blíster](public/B2-coleccion.png) e [iconos](public/B3-iconos.png).
- [R1, parque de asistencia](public/R1-puerto.png), dos paneles en 2048 × 2048. [R2, derrape](public/R2-curva.png), fotografía de fondo de 1530 × 2720.
- [Lámina de las tres pantallas exportada desde la maqueta](../PRL-Rally-caja-grande.jpg), 1865 × 1326. El exportador usa una densidad de 1,5 y omite las partículas transitorias y el marco del dispositivo.
- [Comparación de portadas](http://127.0.0.1:5206/lamina.html?comparar=inicio), [premio](http://127.0.0.1:5206/lamina.html?comparar=premio) y [entrega](http://127.0.0.1:5206/lamina.html?comparar=estudio). Las dos vistas se revisaron juntas, de frente, en un navegador de 1400 × 1200. Se midieron 393 × 852 píxeles CSS en la pantalla del iPhone simulado y se revisaron recortes directos de 393 × 852 a escala 1. El panel anterior aparece sin barra de estado.

## Historial de revisión

1. El primer render conservaba el encuadre y la posición casi frontal de la referencia. Se produjo una segunda toma del coche en derrape para el inicio y se conservó la escena de asistencia del primero.
2. P2 corregido. La foto del techo incluía un aspa impresa bajo el cierre interactivo. Se restringió el recorte del techo y se verificó un solo cierre en las vistas de premio y entrega. Se ajustó la silueta del envase en la parte superior.
3. En la revisión final se ven el dorsal, cuatro faros auxiliares y las ruedas sin cortes. Se reposicionó el título blanco en dos líneas sobre cielo oscuro. Liga Club y 1 vuelta preceden al coche. El progreso, las dos cartas de recompensa, los iconos y la acción amarilla conservan la jerarquía anterior.
4. Se comprobó el paso de ocho cartas a diez, la apertura del premio, el detalle, la entrada al garaje, el coche equipado y el reinicio. El desplazamiento del teléfono después del recorrido fue de cero píxeles. Las partículas y la lluvia respetan la preferencia de reducir movimiento.
5. Se revisó la exportación JPG mediante el visor y se abrió el archivo guardado. Se registró una excepción aislada de MutationObserver sin origen indicado en la primera carga de la galería. No se repitió al probar el recorrido ni impidió la exportación. Compilación, integridad de los 28 archivos del visor y cuatro pruebas de empaquetado superadas.

## Ampliación del blíster

[Comparación exportada de la caja](../PRL-Caja-antes-y-ahora.jpg) en una lámina de 1251 × 1326. Se conservan los renders originales. La comparación del premio ahora contiene dos vistas interactivas con el mismo encuadre.

En la revisión de 1220 × 1080, con el iPhone simulado a 393 × 852, la caja pasó de 305,9 × 315,3 a 373,3 × 384,9 píxeles CSS. Se ganó un 49 % de superficie. El alcance vertical del botón se mantuvo en 68 px. La pestaña de cartón, el envoltorio y el saldo de diez cartas quedan visibles. Se probó abrir tocando la caja y mediante Abrir premio, y se confirmó la entrega y la selección del coche. Revisión del JPG individual y del conjunto de tres pantallas completada.

El visor volvió a registrar dos mensajes sobre MutationObserver sin archivo de origen. No se detectó impacto en la apertura, el equipamiento ni la exportación.

## Límites

El prototipo usa renders fijos con efectos animados. Correr gratis simula el final de la prueba para evaluar las recompensas. Se verificó en el visor de iPhone del navegador. La conducción, el giro del modelo 3D y el rendimiento en hardware físico quedan fuera de esta revisión.

final result: passed
