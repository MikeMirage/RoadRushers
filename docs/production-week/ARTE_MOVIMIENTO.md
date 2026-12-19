# Pocket Racing League · Arte y movimiento

## Qué debe entender el piloto

La primera mirada se dirige a la acción que permite avanzar. La segunda encuentra su recompensa y el progreso real. Una invitación puede esperar. La ceremonia del premio funciona aunque el jugador la cierre al instante.

Mantén la pantalla de inicio en azul noche y azul acero. Reserva la superficie lima para la acción principal y las pequeñas señales de objetivo cumplido. El cian indica información o una invitación. El oro aparece en el saldo, los trofeos y los regalos. Muestra nombre, cantidad y condición con texto legible junto a cada ilustración. Ejemplo de mensaje breve para una colección en curso, «Borough Cooper · 8 de 10 cartas. Faltan 2».

## Iconos

Los doce dibujos originales usan siluetas de 48 unidades con caras biseladas, un borde de luz y una sombra corta. Se pueden colocar varias veces en la misma pantalla. El tamaño de 20 a 24 px sirve de apoyo a un texto. A 30 o 40 px acompaña acciones. A partir de 48 px ilustra el próximo objetivo. Un control táctil necesita su propia área interactiva, incluso si su dibujo ocupa poco.

| Nombre en el juego | Identificador | Uso |
|---|---|---|
| Regalo | `gift` | Premio de visita disponible |
| Sobre | `invite` | Invitación opcional a una prueba |
| Copa | `cup` | Victoria o dominio completo |
| Moneda | `coin` | Crédito de juego y movimiento hacia el saldo |
| Bandera | `flag` | Salida, vuelta o meta |
| Candado | `lock` | Requisito pendiente explicado en texto |
| Marca de verificación | `check` | Paso cumplido o premio recogido |
| Cartas | `card` | Progreso del coche indicado |
| Garaje | `garage` | Colección o acceso al taller |
| Estrella | `star` | Hito alcanzado |
| Rayo | `bolt` | Acción inmediata |
| Corona | `crown` | Primer puesto o rango destacado |

## Ritmo de la interfaz

- Al pulsar, el botón cede un 2,5 % durante 60 ms y vuelve en 130 ms. La acción no queda bloqueada durante el efecto.
- Una sección entra en 200 ms con un recorrido de 7 px. La navegación fija conserva su posición. El diálogo aparece en 140 ms.
- El regalo de Hoy puede inclinarse una vez al mostrar una novedad. La casilla del calendario actual se destaca al entrar. Una invitación indica su vigencia en texto.
- Al abrir un premio, el objeto aparece en 430 ms. Una breve ráfaga enmarca el objeto y se disipa. La copa termina su giro a los 820 ms.
- Los créditos salen a partir de 310 ms y llegan al saldo en pequeñas tandas. Las cartas se desplazan a su indicador. El contador de la aplicación se puede sincronizar entre los 450 y los 1050 ms.
- El número de partículas está limitado a siete monedas y cuatro cartas. Las cantidades contables se leen en el saldo y en el premio. Un toque o una tecla interrumpe el efecto.

## Integración y comprobación

`emblem(kind, size)` devuelve un SVG decorativo. Cada control debe tener texto o nombre accesible propio. `animateReward(root, options)` recibe el diálogo abierto, usa el espacio `data-prize-art` y devuelve una función para limpiar la escena. Las opciones son `kind`, `credits`, `cards` y `reduced`. Los destinos opcionales son `data-prize-wallet` y `data-prize-cards`. Para desactivar también la entrada de secciones por preferencia interna, usa `data-club-motion="off"` en el cuerpo del documento.

La copa se construye con geometría de revolución y asas tubulares de Three.js. La proyección, los reflejos y el cálculo de profundidad se dibujan en un lienzo 2D de 192 × 192 sin abrir otro contexto WebGL. La actualización del giro está limitada a unos 30 fotogramas por segundo durante menos de un segundo. Si el lienzo no está disponible queda una copa SVG. La preferencia del sistema para reducir movimiento mantiene la imagen final y suprime el vuelo.

Antes de distribuir, comprueba que el saldo y las cartas se conservan tras cerrar rápidamente, abrir dos premios seguidos, cambiar de orientación, dejar la app en segundo plano y volver. Revisa el texto con movimiento reducido y en pantallas pequeñas. Mide el rendimiento en el teléfono físico.

