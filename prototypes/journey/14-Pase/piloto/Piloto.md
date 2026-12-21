# Silver S15 para la ruta del Pase

[Ver las 21 orientaciones](muestra.png) · [Script incrustable](piloto.js) · [Control de encuadre por ángulo](qa.json)

`window.prlPiloto(grados)` devuelve la URL de datos WebP más cercana. La vista muestra las luces traseras. Cero dirige el morro hacia arriba. Los ángulos negativos avanzan arriba a la izquierda y los positivos arriba a la derecha. Los ángulos se miden en el plano horizontal del circuito. La serie se limita a ±60° en pasos de 6°. Si la tangente de la ruta está expresada en píxeles y avanza hacia arriba, la orientación equivalente antes de redondear se calcula con `Math.atan2(dx * Math.sin(32 * Math.PI / 180), -dy) * 180 / Math.PI`.

La cámara ortográfica está elevada 32°. Las imágenes se renderizaron a 768 × 768 y se exportaron en WebP de 256 × 256 con transparencia y la misma escala. El modelo procede de `buildVehicle` del juego, con el identificador de guardado `fairwind`, chasis `s15`, calidad de Garaje y configuración de fábrica. La sombra de contacto, si se desea, corresponde al fondo de la interfaz. El script solo contiene los 21 WebP y su selector. No necesita WebGL en el dispositivo.

**Comprobaciones.** Las 21 imágenes decodificadas en Chrome tienen al menos 6 píxeles transparentes en cada borde. Los centros de sus siluetas quedan en (128, 128). El script pesa 300.908 bytes y no realiza peticiones de red. `node --test piloto.test.mjs` comprueba el sentido del morro por ángulo, tamaños, canal alfa, correspondencia de los archivos y selección de ángulos. Para regenerar los recursos, ejecutar `node render.mjs` con `PRL_DIR` apuntando a la raíz del juego y `PRL_PLAYWRIGHT` al package.json del entorno con Playwright instalado.
