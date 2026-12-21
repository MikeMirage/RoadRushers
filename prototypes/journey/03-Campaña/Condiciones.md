# Qué indica la ficha de carrera

[condiciones.json](condiciones.json) contiene los 23 trazados de rally. `meters` expresa la longitud de un recorrido en metros redondeados. `route` usa `playerCourses().pointToPoint` para distinguir los 12 tramos y los 11 circuitos, incluso si una prueba limita las vueltas a una sola. El lugar se obtiene del catálogo por el mismo identificador.

**Firme y entorno.** Las columnas de [Superficies.csv](../04-Conducción/Superficies.csv) distinguen catorce recorridos íntegramente de asfalto y nueve con varios materiales, marcados como «Mixta». El fiordo tiene una base de asfalto y una capa de nieve. Tampoco se convierte la arena del entorno del Sáhara en el firme de la carretera.

**Clima y luz.** Las etiquetas resumen la escena y sus transiciones. El clima se marca como «Variable» cuando empieza a llover o cesa la lluvia durante una partida. La intensidad por sí sola no cambia la categoría. La luz es una etiqueta visual aproximada. Los cambios relevantes de recorrido llevan una nota breve. Las referencias siguientes corresponden a `src/` en el árbol de c21ea04.

| Zona | Qué ocurre y dónde comprobarlo |
|---|---|
| Sáhara | Tarde por el tema de las 16 h de `environment-config.js` y el sol cálido de `rally-landscape.js`. |
| Noruega | `environment-look.js` aumenta la nevada y lleva Cascada del día a la noche según avance. Primer sol tiene luz de amanecer y nieve en el descenso tras el salto según `winter-pass.js`. El túnel oscurece temporalmente el coche. |
| Suecia | `sweden-stage.js` activa lluvia tras 60 s. En `swedish-forest.js`, el bosque se oscurece progresivamente y el aserradero empieza con el ocaso al 93 %. Una vuelta breve puede terminar seca. |
| Japón | `fuji-lake.js` dibuja el amanecer del lago. `fuji-scene.js` aplica lluvia y niebla en altura al puerto y una intensidad nocturna de 0,89 al tren durante la hora azul. |
| Brasil | En `brasil-stage.js`, Costa recibe un chubasco que cesa al 54 % de recorrido. `brasil-scene.js` aplica el ocaso entre el 61 y el 94 %. Quedas recibe lluvia continuada y Lama mantiene humedad sin precipitaciones. |
| Islandia | `iceland-stage.js` y `iceland-scene.js` diferencian lluvia en Arenas, niebla en Valle, luz diurna en Lava y noche en Aurora. Aurora tiene dos sectores de hielo en un recorrido mixto. |
| Mallorca | `mallorca-stage.js` y `mallorca-scene.js` mantienen Palma con luz diurna y un chubasco entre los segundos 34 y 114. Tramuntana se vuelve más cálida sin llegar a la noche. En Formentor el ocaso precede a la noche y se suma lluvia desde el 72 % del recorrido. La ficha destaca la tormenta nocturna final. |

**Antes de integrar.** La referencia fija `weather:'clear'` en algunos lanzamientos de `main.js`, y el indicador de carrera lee ese dato global. Los efectos locales de escena y de agua en pista siguen su propio reloj o el progreso del piloto. Unificar el indicador con la situación en pista sin aplicar dos veces la humedad a la física. Este mapa es descriptivo.

**Verificación.** `node --test condiciones.test.mjs` coteja el CSV y el catálogo. `node comprobar-condiciones.mjs /ruta/al/juego` contrasta los 23 trazados con `Circuit`, el tipo de recorrido y los controladores de lluvia, nieve y luz. También se ejecutaron las 36 pruebas originales de `brasil`, `fuji`, `iceland`, `mallorca`, `sweden` y `winter-pass`.
