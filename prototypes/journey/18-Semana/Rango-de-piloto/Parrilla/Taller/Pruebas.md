# Del premio a la siguiente carrera

[Probar la versión en Pages](https://mikemirage.github.io/RoadRushers/?v=10c1e80f) · [Cambios en el juego](https://github.com/MikeMirage/RoadRushers/pull/31) · [Pruebas de GitHub](https://github.com/MikeMirage/RoadRushers/actions/runs/50709693774) · [Publicación](https://github.com/MikeMirage/RoadRushers/actions/runs/50710394240)

## Qué pasó al volver al juego

La partida de prueba tiene dos coches, dos derrotas, 60 CR y diez cartas del segundo coche. Un cuarto puesto en el Desafío del Fiordo da 80 CR, dos cartas del modelo y el extra diario de 100 CR. El jugador ya tenía las cartas necesarias. En la [versión anterior](01-Premio-anterior.png) el taller se anunciaba al conseguir las últimas cartas, pero se perdía el aviso al conseguir los últimos créditos.

La llegada ahora calcula si el premio ha permitido pagar la pieza, descontando la entrada al evaluar el incremento de saldo. La devolución de un empate y una pieza que ya era asequible antes de correr no disparan el aviso. El usuario puede continuar en Club, examinar los resultados o abrir la vista previa. Los precios, el reparto de premios y las condiciones de las ligas se mantienen.

| Paso | Saldo del ejemplo | Captura |
|---|---|---|
| Meta | 240 CR y 12 cartas del Silver S15 | [Premio y coste](02-Premio-Silver.png) |
| Revisar el Motor Sport | 240 CR y 12 cartas. Se anticipa el cambio de B 286 a B 289 | [Vista previa](03-Vista-previa.png) |
| Volver por la flecha, el aspa o Escape | Se conserva el premio sin repetir el pago | [Misma llegada](04-Volver.png) |
| Instalar y probar | 40 CR y cuatro cartas tras gastar 200 CR y ocho cartas. La prueba tiene entrada gratuita | [Probar](05-Instalado.png) · [Parrilla B 289](06-Parrilla.png) |
| Acabar la prueba en tercer lugar | 130 CR y seis cartas. La siguiente etapa ofrece Río de barro | [Meta](07-Prueba.png) · [Preparación de rally](08-Rio-de-barro.png) |

Con el Borough K también se probó una retirada antes de completar la carrera gratuita. Los 60 CR permanecieron intactos. Tras volver a correr, el cuarto puesto permitió abrir la pieza y pasar de C 248 a C 251. [Fiordo en 3D](13-Fiordo.png) · [Premio](14-Premio-Borough.png) · [Precio y efecto](15-Precio-Borough.png) · [C 251](16-Borough-C251.png)

## Qué ve el jugador al abrir Parrilla

A 320 × 568, la [pestaña anterior](09-Parrilla-anterior.png) dejaba la primera fila a 490 px del borde superior. Los controles de salida empezaban a 484 px. Había que desplazar el informe para ver a cualquier rival. Ahora, al cambiar de pestaña, el informe se desplaza lo justo para enseñar los pilotos. En esta carrera de cuatro coches se ven NOVA.7, Mika, HACHI y la posición del jugador. Se conserva la liga de cada rival desde la parrilla de salida. [Clasificación](10-Parrilla-visible.png) · [Tiempos de vuelta y marcas personales](11-Vueltas.png) · [Referencias de IA](12-Referencias.png)

## Casos de control

- En ambas partidas se ocultó el aviso a 199 CR con ocho cartas y a 200 CR con siete. Con 200 CR y ocho cartas se pudo instalar el motor. Al gastar el saldo exacto, cerrar durante la cuenta atrás y volver, se conservó la pieza. [Probar con 0 CR](17-Sin-creditos.png) · [Regreso al día siguiente](18-Regreso.png).
- En una comprobación local de la versión empaquetada, un tercer puesto en Ocho Boreal sin el extra diario dejó 150 CR. No se ofreció instalar el motor.
- El duelo de bienvenida prepara con prioridad baja la imagen grande del segundo préstamo. Al invertir tres veces la selección y abrir y cerrar la parrilla, se registró una solicitud de imagen grande por modelo. [Silver S15](19-Silver.png) · [Borough K](20-Borough.png). El beneficio depende de la conexión y de cuánto tarde el jugador en cambiar de coche.

- El día 7, los dos pilotos de prueba pudieron revisar la parrilla de NOVA.7 sin pagar. Una partida con oro vio la invitación del día. El día 8 volvió a Club. Cerrar el selector y la parrilla conservó 1.760 CR y confirmar la entrada dejó 1.660 CR.

## Alcance de la prueba

El 21 de diciembre de 2026 se verificó la [revisión 10c1e80](https://github.com/MikeMirage/RoadRushers/commit/10c1e80f9e8d782fade970715fcca4e2c996a101) en GitHub Pages. Coincidieron el árbol de Git de la revisión probada y el de la versión integrada. Pasaron las 1.903 pruebas de Node y la comprobación de las 462 huellas del paquete móvil. Las 26 cargas del módulo principal comprobadas en Pages devolvieron HTTP 200 y el archivo `main-B3BDLqh_.js` de la compilación local.

Las pruebas se hicieron en Chrome con pantalla táctil emulada a 320 × 568 en 2D y 390 × 844 en WebGL por software. Las carreras de comprobación usaron el piloto automático con la partida en memoria. Las pruebas de recarga usaron el guardado de perfiles de navegador aislados. Los cambios de día se simularon. Quedan por validar el uso en Safari de un iPhone físico y la retención con jugadores reales. La vista anticipada del taller se ha comprobado durante la primera semana y la visibilidad de las cuatro filas corresponde a la carrera indicada.

En la sesión simulada el jugador pasó de Aficionado 4 a Aficionado 5 mientras su liga seguía siendo Club. El ajuste de esta revisión se limita a cómo se presentan la mejora, el resultado y los coches de préstamo. Sigue pendiente calibrar el ritmo de rangos.
