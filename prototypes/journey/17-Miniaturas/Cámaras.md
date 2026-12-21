# Ocho cámaras para PRL

[Comparar los encuadres](index.html) · [Variantes](render/variantes.png) · [Catálogo](render/catalogo.png) · [Garaje de prueba](../11-Carrera/index.html#garaje) · [Parrilla](../11-Carrera/index.html#diarias)

El selector cambia el modelo. Las flechas grandes, el gesto horizontal y las miniaturas cambian el encuadre. Los tres puntos de color cambian el fondo de estudio. Los ejemplos inferiores enseñan el mismo archivo a 48, 84 y 144 píxeles CSS. La galería es de consulta. Ver un coche no modifica la colección.

| Encuadre | Qué destaca | Uso en el prototipo |
|---|---|---|
| Portada | Proporciones y firma frontal | Colección, comparativa y primera carrera |
| Ataque | Rueda delantera y entrada en curva | Duelos, motor y trofeo de Club |
| Recta | Lateral y distancia entre ejes | Primera contrarreloj |
| Fuga | Alerón y salida de escape | Transmisión |
| Vértice | Techo, morro y giro | Cartas del S15 y del Badlands R |
| Horquilla | Dirección de las ruedas y contravolante | Segunda contrarreloj y perfil |
| Salida | Tres cuartos trasero alto | Segunda carrera |
| Pole | Anchura y faros de frente | Previa de una manga |

Cada parrilla muestra el mismo tiro para todos sus pilotos. Se mantiene la cámara entre el listado y el detalle. El catálogo se presenta con una referencia común para poder comparar formas. Las fotos de premio a pantalla completa se conservan en [Estudio](../14-Pase/estudio/muestra.png).

## Entrega para integrar

Cada ruta usa el identificador de guardado del coche y el nombre del ángulo en minúscula sin acentos. Por ejemplo, [render/fairwind/ataque.webp](render/fairwind/ataque.webp). Hay 832 imágenes transparentes de 328 × 198. Son las ocho poses de 100 modelos y cuatro variantes adicionales. El S15 de serie usa fairwind, sus rivales fairwind-r0 a fairwind-r2, y el Karrera de competición gold992.

Los cinco ejemplos principales tienen además 40 vistas de 902 × 545 en [render/hd](render/hd). El visor del resto de modelos amplía la miniatura al mostrar el coche grande. Los coches conservan pintura, llantas y geometría del juego. Las luces corresponden a esta sesión de estudio.

Para reconstruir el índice tras añadir fotos, usar `node 17-Miniaturas/construir.mjs`. El módulo `vistas.test.mjs` comprueba catálogo, tomas distintas, color, márgenes y archivos. El generador de la prueba móvil incorpora una imagen de colección por modelo con tomas adicionales en los espacios que las necesitan.
