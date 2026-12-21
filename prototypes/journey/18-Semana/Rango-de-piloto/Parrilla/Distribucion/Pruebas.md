# Una identidad por piloto

[Probar en el móvil](https://mikemirage.github.io/RoadRushers/?v=2a5dfe2b) · [Parrilla](https://github.com/MikeMirage/RoadRushers/pull/26) · [Invitación y llegada](https://github.com/MikeMirage/RoadRushers/pull/29) · [Verificación de GitHub](https://github.com/MikeMirage/RoadRushers/actions/runs/50705541111) · [Despliegue](https://github.com/MikeMirage/RoadRushers/actions/runs/50706411773)

## En la pista

La identidad del piloto queda a la izquierda. El emblema identifica su escudería y el texto inferior muestra la liga. A la derecha quedan el modelo, el coche y su puntuación con las mejoras admitidas en esa carrera. P1, P2 y las demás posiciones corresponden a la salida.

El perfil usa la liga más alta que el jugador había abierto al salir a pista. Cada piloto marcado como IA tiene una liga de presentación fija. Esa liga permite reconocer al rival cuando cambia de coche y se mantiene al cruzar la meta. La dificultad del piloto automático es independiente. La tabla Top 50 conserva sus referencias ficticias.

## Comprobaciones en la web publicada

Se usaron perfiles de prueba aislados en Chrome con controles táctiles emulados. La prueba de 320 × 568 usó el modo 2D con movimiento reducido. La de 390 × 844 usó WebGL y animaciones activadas. Las 24 cargas verificadas recibieron con HTTP 200 el archivo `main-Cfj0FLma.js` del código integrado en `2a5dfe2b`.

| Paso | Qué se comprobó | Capturas |
|---|---|---|
| Invitación | Si eliges el Silver S15, NOVA.7 lleva el Borough K C 248. Al elegir el Borough K, NOVA.7 conduce el Silver S15 B 286. Pulsar la tarjeta abre la parrilla y volver mantiene la elección. | [Silver S15](Primera-invitacion.png) · [Borough K](Otro-prestamo.png) · [320 px](Primera-invitacion-320.png) |
| Bienvenida | La ficha y la parrilla coinciden con los dos préstamos. La partida de prueba con victoria previa sale en P3. | [Duelo](Prestamo.png) · [Otra elección](Otro-prestamo-parrilla.png) · [P3](Parrilla-390.png) · [P3 a 320 px](Parrilla-320.png) |
| Competir | En el perfil probado, Álex usa el Silver S15 B 289 y LYNX.19 el Belle 57 C 260. Consultar la parrilla conserva el saldo. Confirmar una entrada de Club consume 100 CR una vez. | [Club](Duelo-Club.png) · [320 px](Duelo-Club-320.png) · [Cuenta atrás](Rival-en-pista.png) |
| Copa y monomarca | El modelo, la clase y la puntuación se agrupan con la miniatura. Los nombres de la parrilla coinciden con los rótulos al cambiar de plano. | [Copa](Copa-cuatro.png) · [Salida](Copa-en-pista.png) · [Monomarca](Semana.png) |
| Taller | Con siete cartas o 199 CR no se sugiere instalar. Con ocho cartas y 200 CR se puede salir y conservarlos. Al confirmar la instalación se puede probar el segundo coche sin saldo. | [Motor del Silver](Sport-Silver.png) · [B 289](Prueba-Silver.png) · [Motor del Borough](Sport-Borough.png) · [C 251](Prueba-Borough.png) |
| Regreso | Tras el oro, el día 7 ofrece el rally gratuito y el día 8 devuelve al duelo de Club en el perfil con dos coches. Volver desde Modos, selector y parrilla conserva el saldo. | [D7](Dia-7.png) · [D8](Dia-8.png) · [Parrilla](Regreso-Club.png) |

## Carrera completa con el modo de pruebas de Pages

En una sesión aislada de la propia web se activó el piloto de pruebas desde la URL. El juego conserva los resultados de esa sesión en memoria. Se verificó que el perfil guardado permaneció intacto. Desde el rally gratuito de Ocho Boreal, el piloto terminó tercero con 1:37.84. El acceso a **Ver resultados** estaba a la vista al aparecer el premio. Los tres rivales mantuvieron sus nombres y ligas. El perfil de prueba terminó con 150 CR.

[Salida](Salida-Pages.png) · [Tiempo y premio](Resultado-Pages-320.png) · [Tiempos](Tiempos-Pages.png) · [Clasificación](Llegada-Pages.png) · [Continuar](Siguiente-Pages.png)

En una carga a 320 px apareció el nombre del Borough K antes de que se pintara la imagen grande al cambiar el préstamo. La comprobación adicional confirmó que las dos imágenes de 1.080 px se descargan, se decodifican y aparecen al alternar varias veces. [Primer instante](Cambio-en-carga-320.png) · [Coche visible](Borough-320.png)

## Pruebas locales adicionales

- Con el Borough K y una derrota previa, el perfil sale en P6. Los siete rótulos se ven al abrirse el plano. [Parrilla de ocho](Borough-P6-local.png) · [Salida](Borough-IA-local.png)
- En una partida de prueba con dos derrotas y 60 CR, salir durante la vuelta gratuita mantuvo el saldo y las cartas. El piloto de pruebas completó la siguiente salida en Ocho Boreal en 1:37.84, tercero de cuatro. Pasó a 150 CR tras cobrar 90 CR una vez. Mika conservó Liga Bosque en la clasificación, con dificultad Club. [Parrilla](Recuperacion-local.png) · [Llegada](Meta-local.png) · [Pilotos](Resultado-local.png) · [Continuar](Continuar-local.png)
- En 320 × 568, el botón de resultados empezaba en el píxel 479 y la zona visible acababa en el 434. Ahora abarca del 123 al 167. Se comprobaron cuatro títulos y cinco tamaños de pantalla con una lista larga de recompensas. [Antes](Acceso-anterior-local.png) · [Ahora](Meta-local.png)
- Se comprobaron los nombres de los 100 modelos del catálogo de esta revisión con las nueve etiquetas de liga repartidas entre las filas a cinco anchuras. Los coches, los nombres y los índices se mantuvieron dentro de su fila.
- La compilación incluye los cambios de boxes del equipo en la revisión 27 y los paisajes de Mallorca de la revisión 28. La suite local superó 1.896 pruebas.

Son pruebas programadas de interacción y conducción. No se han medido la retención de jugadores reales ni el rendimiento de un iPhone físico.
