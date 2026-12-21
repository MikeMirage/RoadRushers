# Los pilotos de la primera semana

[Actualización de la invitación, la parrilla y la llegada](Distribucion/Pruebas.md)

[Probar en el móvil](https://mikemirage.github.io/RoadRushers/?v=5c0e7330) · [Revisión 24](https://github.com/MikeMirage/RoadRushers/pull/24) · [Pruebas en GitHub](https://github.com/MikeMirage/RoadRushers/actions/runs/50700214515) · [Despliegue](https://github.com/MikeMirage/RoadRushers/actions/runs/50700873570)

## Cómo reconocer a un rival

La primera invitación presenta a **NOVA.7**, con el emblema de Fénix. Toca su ficha para comparar ambos coches. En el resto de la bienvenida y en la propuesta principal de la semana, toca **Parrilla**. En los duelos de liga y las copas, la lista aparece en la preparación tras elegir el coche. Se puede consultar sin pagar ni reservar una plaza.

La letra y el número corresponden al coche con las mejoras admitidas en esa prueba. P1, P2 y las demás posiciones indican el lugar de salida. El juego elige entre 16 identidades de rivales locales y las identifica como IA. El jugador ve su propio nombre, emblema y rango. La pintura de las fichas usa el color del piloto sobre el modelo de garaje. El aspecto puede variar con la iluminación, la pintura base, los vinilos y la transparencia en pruebas sin contacto.

## Comprobado en la versión pública

Se usaron perfiles de prueba independientes en Chrome con controles táctiles emulados. La vista de 320 × 568 se ejecutó en 2D con movimiento reducido. La vista de 390 × 844 se ejecutó con WebGL por software y animaciones. Cada recorrido parte de una cuenta nueva o de un guardado preparado para ese paso. No se modificaron cuentas de jugadores.

| Recorrido | Qué se comprobó | Capturas |
|---|---|---|
| Primer duelo | Los dos coches de préstamo se intercambian al cambiar de elección. La ficha y el nombre en la salida corresponden a NOVA.7 | [Ficha](Duelo.png) · [Salida](Salida-duelo.png) |
| Carrera de ocho | La parrilla coloca al jugador en P3 tras una victoria o en P6 tras una derrota. El primer plano de la salida 3D identifica a los dos de delante. El plano alto muestra los siete rivales | [P3](Ocho-P3.png) · [P6](Ocho-P6.png) · [Salida 3D](Salida-ocho.png) · [2D](Salida-2D.png) |
| Copa | Cambiar de coche y volver deja al jugador en la preparación. Los tres rivales de la parrilla aparecen identificados al salir | [Copa](Copa.png) · [Salida](Salida-copa.png) |
| Liga Club | El guardado de ejemplo enfrenta a Álex en un Silver S15 B 289 con LYNX.19 en un Belle 57 C 260. El saldo pasa de 1.760 a 1.660 CR al confirmar | [Preparación](Liga.png) · [Salida](Salida-liga.png) |
| Revancha | El rival del debut vuelve en el mismo modelo que el jugador. La mejora del motor cuenta para la puntuación. Inspeccionar y correr esta final es gratis | [Silver S15](Revancha-Silver.png) · [Borough K](Revancha-Borough.png) |
| Regreso tras el oro | En D7 aparece el reto del oasis y en D8 se ofrece Liga Club. Al volver del selector se conservan los 1.760 CR y la mejor vuelta de 24,54 s | [D7](Oro-D7.png) · [D8](Oro-D8.png) |

## Dos carreras completas en la copia local

Un programa de prueba temporal usó el piloto automático incluido en el juego para girar y frenar en la interfaz de Chrome a 320 × 568. El juego resolvió los tiempos, los puestos y la entrega con la física y el guardado normales. En Pages las pruebas abren la parrilla y comprueban los primeros instantes de carrera sin activar el piloto automático.

1. El Silver S15 termina el duelo en 23,42 s. NOVA.7 hace 31,51 s. El resultado muestra «Ganas a NOVA.7» antes de abrir la clasificación. Se registra P3 para la siguiente carrera, con 0 CR y sin coche propio. [Resultado](Simulacion-winner.png) · [Tiempos](Simulacion-standings.png)
2. El mismo perfil sale tercero y termina primero en 45,64 s. Queda un único Silver S15 en el garaje y el estado de progreso pasa a la entrega del coche. [Parrilla](Simulacion-second.png) · [En pista](Simulacion-drive8.png) · [Meta](Simulacion-winner8.png)

## Alcance de la comprobación

Pasaron **1.853 pruebas locales**. Los archivos integrados en main coinciden con los probados en la rama. El sitio servido cargó `main-tv2G_lyP.js`. No se ha verificado Safari en un iPhone físico. La simulación valida recorridos del juego. La retención real a siete días sigue sin medirse.

[Estudio de eventos, créditos y progresión de 20 perfiles](../Eventos-y-progreso.md)
