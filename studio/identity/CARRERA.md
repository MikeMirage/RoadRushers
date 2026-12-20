# Pocket Racing League · Sprint

Los archivos PRL-Azul.svg y PRL-Nocturno.svg son los originales para fondo claro y oscuro. Las letras están trazadas, incluido el nombre inferior. Los colores y el fondo de presentación de cada variante figuran en index.html. PRL-Tinta y PRL-Nieve son las versiones monocromas.

## Película

La fuente chicane-3d.js construye dos Evo Rally reales de studio/p2 con ruedas, matrícula y materiales independientes. El reloj de la pista comienza en cero. Los primeros 3,2 s se filman en tiempo negativo, con objetivos ajustados a rueda, óptica y zaga. Después de la carrera, la cámara se eleva hasta el encuadre del SVG. Los carriles determinan el instante de emisión por celda y el derrape en la L lanza las últimas filas hacia el remate. Un fondo blanco y las tintas aplanadas cierran el plano.

La mezcla combina dos voces de motor y neumáticos del banco de PRL con síntesis, golpes de cubo y la firma estéreo C2. El vídeo incluye la mezcla.

## Reconstrucción

Usa las dependencias del repositorio y las de prototypes/rally-nocturno/preview. Los scripts buscan Chrome en la ruta habitual de macOS. CHROME_PATH permite seleccionar otro ejecutable con WebGL 2 y codificación WebCodecs de AVC y AAC. Para cambiar la carpeta de pistas temporales define PRL_CACHE. Desde la raíz del repositorio ejecuta en este orden

```sh
node studio/identity/render-carrera.mjs
node studio/identity/audio-carrera.mjs
node studio/identity/mp4-carrera.mjs
node studio/identity/revisar-carrera.mjs
node studio/identity/build.mjs
```

La exportación usa exactamente 480 fotogramas a 50 fps y 450 paquetes AAC de 1024 muestras por canal a 48 kHz. La composición MP4 está dimensionada para esta cadencia y duración. Si cambian, revisa el intercalado y el retardo del codificador. El script de revisión decodifica sonido y fotogramas del archivo terminado. El último paso sincroniza la galería local del atlas. No modifica el arranque del juego.
