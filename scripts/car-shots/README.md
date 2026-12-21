# Cámaras de competición

Con `npm run dev`, abre [el visor de banners](http://127.0.0.1:5174/studio/encuadres/). Selecciona un coche o recorre el catálogo con las flechas. Al tocar una tarjeta se amplía su composición. El visor usa un perfil en memoria y permite posar cualquier coche en cualquier prueba. Activa o quita «Rivales» para comparar la composición con los acompañantes de muestra. En el juego se respetan el préstamo de serie, el coche inscrito y la categoría de cada prueba.

## Dirección de arte

- `src/car-shots.js` define las ocho cámaras y su asignación por prueba, etapa de bienvenida y localización de la diaria. La lista y el detalle de una competición comparten la misma cámara. El chasis solo determina la silueta y el ajuste de escala.
- `src/car-shot-studio.js` comparte los parámetros de óptica, iluminación y recorte entre los renders de fábrica y los coches personalizados. Los renders estáticos se sirven desde `public/assets/prl/shots/<modelo>/`. Cada ficha pide únicamente su ángulo. En el duelo de bienvenida se precarga también la otra opción.
- La parrilla usa `ataque` para un duelo y `portada` para más pilotos. Las máscaras se calculan al variar la pintura sin mover la cámara. Las copas muestran un rival y las portadas de torneos muestran dos. Las cronos y las clasificatorias individuales en curso muestran únicamente al protagonista. La portada toma modelos y colores de la parrilla prevista. Una inscripción con semilla guardada mantiene sus rivales. Las máscaras cenitales de la conducción siguen siendo independientes.
- Si un coche lleva un acabado guardado, se conserva una imagen del taller mientras se genera su toma personalizada. En modo plano o con WebGL indisponible la imagen de respaldo puede conservar el encuadre anterior del taller.

## Regenerar imágenes

Con las dependencias del proyecto instaladas, el generador usa una instalación local de Playwright con Chromium. Para usar una instalación externa, `PRL_PLAYWRIGHT` admite la ruta absoluta a su `package.json` y `CHROME_BIN` la del ejecutable del navegador. Estos paquetes de desarrollo solo hacen falta para regenerar el arte.

```sh
node scripts/car-shots/render.mjs fairwind borough
node scripts/car-shots/render.mjs --masks fairwind borough
node --test tests/car-shots.test.js
```

Los argumentos son identificadores de guardado. Por ejemplo, `fairwind` escribe en `s15/`. Sin argumentos se regenera todo el catálogo. Al incorporar un modelo nuevo, revisa las ocho fotos a 320 y 390 px y verifica las dos máscaras de parrilla (328 × 198) y las cuatro compactas de los rivales (164 × 99). Con `--masks` solo se guardan las máscaras. Para ampliar las vistas de alta resolución, añade su identificador en `heroModels` antes de regenerar las fotos.
