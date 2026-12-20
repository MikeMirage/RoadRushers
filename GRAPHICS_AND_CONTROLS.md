# Gráficos y controles

El botón ⚙ del inicio y «Gráficos y controles» en pausa abren los ajustes. Se guardan de forma independiente a coches, circuitos, récords y progresión.

## Gráficos

Al empezar, el perfil Equilibrado busca 60 fps. La resolución automática se limita a la densidad de la pantalla y solo se ajusta durante la carrera. En una pantalla de 390 × 844 a 3×, por ejemplo, Equilibrado arranca en 780 × 1688 píxeles.

| Perfil | Resolución automática | Suavizado | Sombras |
| --- | --- | --- | --- |
| Fluidez | 1× a 1,5× | Sin MSAA | 1024 px |
| Equilibrado | 1,5× a 2× | MSAA 2× | 1024 px |
| Nitidez | 2× a 3× | MSAA 4× | 2048 px |

El objetivo de 120 fps es opcional. Si el navegador entrega 60 fps estables, el juego mantiene la resolución. Los ajustes de resolución fija admiten 1×, 1,5×, 2× o Nativa. Los ajustes avanzados muestran los píxeles renderizados y permiten cambiar el suavizado, las sombras y los efectos de pista. El MSAA respeta el límite del dispositivo.

Cambiar los gráficos en pausa conserva el coche, la vuelta y el cronómetro. Al cargar una partida anterior se actualiza la configuración gráfica predeterminada de 120 fps sin MSAA. Se respetan las resoluciones fijas, los controles y el sonido.

La vegetación geométrica de respaldo se oculta para dejar paso a los modelos detallados. Las palmeras costeras usan el mismo sistema de assets; las masas de roca mantienen su colocación con geometría más suave y material de roca. Si falla una descarga puede haber menos vegetación; no se recuperan los conos de respaldo.

## Controles táctiles

- Dos zonas: se mantiene el control anterior; toda la mitad inferior izquierda o derecha gira en esa dirección. Ambas frenan progresivamente.
- Trackpad analógico absoluto: toda la anchura de la mitad inferior marca el objetivo de giro. Pulsar en el centro va recto; pulsar en un extremo pide el giro máximo. El primer toque ya fija el giro, sin arrastre previo. Deslizar cambia el objetivo según la posición horizontal, con una zona muerta central de 3 px.
- Sensibilidad precisa, equilibrada o rápida: cambia la curva de respuesta sin acortar la zona útil; los dos extremos siempre permiten el giro máximo. Una guía transitoria de ancho completo muestra el centro y el punto de giro mientras se mantiene el dedo.
- Un segundo dedo dentro de la mitad inferior activa el mismo freno progresivo. Al soltarlo se recupera la dirección del primer dedo; si se suelta el primero, el restante controla el giro según su propia posición.
- Salir de la zona, cancelar el toque, perder captura, pausar, rotar o cambiar modo limpia los controles.

El teclado conserva sus controles. El trackpad usa la misma física; no altera velocidad, agarre, récords ni reglas de carrera.
