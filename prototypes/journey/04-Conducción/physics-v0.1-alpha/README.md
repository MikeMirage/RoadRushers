# physics v0.1 alpha

[Versión de juego congelada](https://github.com/MikeMirage/RoadRushers/tree/benchmark/physics-v0.1-alpha) · [Código exacto](https://github.com/MikeMirage/RoadRushers/commit/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69) · [Comparador HTML para abrir en local](../Comparar.html?view=fisica) · [Banco](Banco.csv) · [Brasil](Brasil.csv)

Esta referencia de desarrollo fija la conducción de rally en la revisión `1664cda7580c471ff2f57f8e2d7c78e3d6c11d69`. La calzada del Sáhara define el contacto de la tierra, el barro y la grava de los rallies mixtos de Brasil, Suecia e Islandia. El cielo, la madera, el hielo, los sectores pavimentados, los saltos y la salida de pista mantienen sus reglas. La etiqueta de Git `benchmark/physics-v0.1-alpha` conserva la versión aunque avance la rama de trabajo.

## Lo que se siente en Brasil

El ensayo del Silver S15 de serie mide por separado la salida a fondo y la distancia recorrida al pisar el freno desde 80 km/h. El cronómetro de cada maniobra empieza al dar la orden. El clima natural de la práctica libre es el que aparece al abrir el circuito.

| Salida de pista | Clima | 0–50 km/h | A los 3 s | 80–0 km/h | Hasta parar |
|---|---|---:|---:|---:|---:|
| Vuelta al oasis | Despejado | 2,263 s | 63,73 km/h | 22,53 m | 1,85 s |
| Río de barro | Despejado | 2,263 s | 63,73 km/h | 22,53 m | 1,85 s |
| De la selva al mar | Despejado | 2,263 s | 63,73 km/h | 22,53 m | 1,85 s |
| Velo de agua, control | Despejado | 2,263 s | 63,73 km/h | 22,53 m | 1,85 s |
| Velo de agua, práctica | Lluvia | 3,609 s | 42,32 km/h | 31,21 m | 2,61 s |

Los 100 modelos coinciden con el Sáhara en las tres salidas de Brasil en seco, en las cuatro medidas y a la precisión guardada. Al activar la lluvia global, el agarre de la calzada se multiplica por 0,64. En el S15 la salida tarda un 59,5 % más y la parada exige un 38,5 % más de espacio. Las rutas pueden volver a diferenciarse después de la salida por su geometría y los cambios de material.

## Qué gobierna la aceleración y la frenada

| Variable | Aceleración | Frenada |
|---|---|---|
| Fuerza y masa | El cociente entre fuerza de motor y masa determina el empuje disponible. El juego calcula la fuerza de serie a partir del 0–100 de diseño, la punta y una corrección de salida por modelo. | La fuerza de freno de serie se crea multiplicando la masa por un factor que depende de la punta o de la familia raid. El cociente entre fuerza y masa rige la deceleración antes del agarre y del reparto. |
| Peso del coche | A igualdad de fuerzas, aligerar mejora ambas maniobras. En el catálogo la masa escala también las dos fuerzas. El peso por sí solo tiene poco valor para ordenar los coches de serie. | En el ensayo aislado del S15, restar un 10 % de masa manteniendo las fuerzas deja la parada en 20,88 m en lugar de 22,53 m. |
| Punta y ritmo | A fondo, el empuje cae aproximadamente con 1 − (velocidad / objetivo)². El objetivo depende de la pista, el ritmo y el modelo. | La velocidad de entrada cambia mucho la distancia. El S15 necesita 9,72 m desde 50 km/h, 22,53 m desde 80 y 33,88 m desde 100. |
| Tracción | AWD usa 1,25 por el agarre del suelo. Tanto FWD como RWD usan 1,9 por la carga **trasera** y por el agarre del suelo. Ambos cálculos tienen un máximo de 1. Los seis modelos FWD merecen revisión. | Los dos ejes frenan. Cambiar solo el tipo de tracción en línea recta deja igual la frenada. |
| Reparto, batalla y altura del centro de gravedad | La aceleración transfiere peso hacia atrás. La batalla y la altura del centro de gravedad regulan cuánto se traslada. La carga cambia también al volver a acelerar justo después de frenar. | Al frenar pasa carga hacia delante. Se aprovecha la parte de la fuerza asignada a cada eje que permite su carga actual. |
| Agarre | En recta importa el contacto del suelo, incluidas las gomas y el clima. El agarre propio del coche interviene en la trayectoria lateral. Una vez saturada la tracción, aumentar el agarre de suelo puede dejar igual la salida. | La fuerza se multiplica por el agarre del suelo y el del coche, con techo de 1,15, antes de aplicar la eficiencia de los ejes. |
| Presión y gas | Cualquier freno corta inmediatamente el gas. Al soltarlo se recupera el acelerador automático con los botones. Sin gas ni freno actúa una retención progresiva. | La presión sube como 1 − exp(−3,8 × segundos) a pedal completo. Alcanza el 50 % en unos 0,18 s y el 90 % en unos 0,61 s. Soltarlo reinicia la presión. Pulsar a ráfagas reduce la capacidad de frenar. |
| Giro, derrape y carretera | Girar y deslizar lateralmente consumen avance. La pendiente suma o resta velocidad. Un salto corta la tracción. Los márgenes reducen el gas y añaden resistencia. | El giro y la pendiente cambian la trayectoria y la distancia. En vuelo no hay frenada normal. La comparación numérica de recta excluye la maniobra en curva. |
| Daño y choques | El daño grave quita hasta un 12 % de empuje y un 6 % de velocidad objetivo. Un contacto puede reducir hasta un 74 % el agarre al inicio, con recuperación progresiva. | El daño mecánico conserva la fuerza de los frenos. La pérdida temporal de contacto sí alarga la parada. |

En esta versión, las marchas automáticas y las revoluciones se actualizan después del paso físico. El número de marchas y el sonido de cambio carecen de un corte de empuje asociado en rally. El valor de transmisión del taller añade fuerza a lo largo de la aceleración. Los indicadores del garaje son estimaciones. El motor de las pruebas GP emplea otro modelo.

## Qué se gana en el taller

Ensayo del S15 con una sola pieza en su grado máximo salvo en las filas de conjunto. Neumáticos de serie salvo indicación. Todas las filas usan la calzada del Sáhara, cielo despejado y ritmo Ágil.

| Preparación | Cambio aplicado | 0–50 km/h | 0–100 km/h | 80–0 km/h |
|---|---|---:|---:|---:|
| Serie | Referencia | 2,263 s | 5,902 s | 22,53 m |
| Turbo de pista | +4 % de empuje | 2,176 s | 5,665 s | 22,53 m |
| Motor Élite | +2,5 % de empuje | 2,208 s | 5,752 s | 22,53 m |
| Capó V8 | +1,5 % de empuje | 2,229 s | 5,811 s | 22,53 m |
| Caja secuencial | +1 % de empuje | 2,240 s | 5,841 s | 22,53 m |
| Escape cuádruple | +1,5 % de punta | 2,259 s | 5,811 s | 22,53 m |
| Diferencial | +2,5 % de agarre del coche | 2,263 s | 5,902 s | 22,15 m |
| Alerón doble | +6 % de agarre y −1,5 % de punta | 2,267 s | 6,003 s | 21,62 m |
| Carbonocerámicos | +7 % de fuerza de frenado | 2,263 s | 5,902 s | 21,47 m |
| Suspensión, kit o llantas | Cambia la respuesta al giro | 2,263 s | 5,902 s | 22,53 m |
| Offroad | +12 % de agarre en suelto | 2,257 s | 5,810 s | 20,95 m |
| Todo con tope 2 | Restricción de Club | 2,176 s | 5,665 s | 21,76 m |
| Todo con tope 5 | Gomas de serie | 2,076 s | 5,394 s | 20,21 m |
| Todo con tope 5 | Offroad | 2,071 s | 5,330 s | 19,93 m |

La mediana de la mejora relativa por coche con tope 5 y neumáticos de serie es del **8,25 % en el tiempo de 0 a 50** y del **7,91 % en la distancia de 80 a 0**. Con tope 2 se reduce al 3,84 % y 3,58 %. Cada mediana usa los 100 coches y su propio resultado de serie. El turbo y el capó están disponibles en 63 modelos. Los conjuntos respetan esa restricción. Las pruebas prestadas y homologadas pueden excluir el equipamiento personal.

La tierra mojada de Velo de agua clasifica la goma como suelta. En la recta equivalente, el S15 con Offroad para en 28,65 m frente a los 31,21 m de serie y los 31,95 m del compuesto de lluvia. En asfalto mojado las gomas de lluvia sí acortan la distancia a 29,04 m. La elección depende del material bajo las ruedas además del clima.

## Qué probar después

1. **Respuesta del pedal.** Con el S15, empezar con el freno completamente cargado reduce la parada de 22,53 a 17,61 m. Es un extremo de diagnóstico. Aislar una curva de presión más rápida antes de aumentar la fuerza de todas las piezas.
2. **Tracción delantera.** Mantener motor, reparto y neumáticos fijos. Comparar el cálculo del eje motriz con el actual, especialmente al salir de una horquilla con el Borough K.
3. **Progresión.** Comparar la preparación de serie y la máxima en tiempos de sector y salidas de curva. El porcentaje de reducción de distancia o de tiempo no equivale por sí solo al porcentaje de potencial del coche.

Estas tres líneas quedan pendientes de decisión. No se ha modificado la versión de referencia.

## Repetir y comparar

La referencia contiene **5.926 combinaciones de banco** y **500 ensayos de pista** para 100 coches. Cada combinación de banco reúne maniobras independientes. Se emplea el motor del juego sobre una geometría recta controlada, sin tráfico, contactos ni entrada de dirección. Cada ensayo de pista carga la geometría real al inicio del circuito. Se prueba el Sáhara y Brasil despejados y se añade Velo de agua con su lluvia natural. Son ensayos deterministas y no telemetría de usuarios.

El 0–50 y los demás pasos por velocidad se interpolan entre dos pasos de física. La parada termina en el primer paso a velocidad cero. La distancia de parada se mide en el plano horizontal. La recuperación de 35 a 80 parte del primer paso a 35 km/h o menos al frenar desde 80. La columna de inicio de recuperación guarda la velocidad exacta. La hipótesis de reacción añade 0,2 s manteniendo la velocidad inicial. La prueba de daño aísla solo la merma mecánica. La cifra de agarre de un compuesto no predice un cambio porcentual idéntico en el tiempo.

Para contrastar otra revisión se usa el mismo [medidor](medir.mjs) y la misma [captura](referencia.json). Desde la raíz de la versión del juego a evaluar, con sus dependencias disponibles, ejecutar el medidor de esta carpeta. En la copia local autónoma los comandos funcionan directamente desde la carpeta descomprimida.

```sh
node --test tests/rally-sahara-grip.test.js
node medir.mjs
node medir.mjs --diferencias cambios.json
```

Si el medidor está en otra carpeta se sustituye `medir.mjs` por su ruta. La comparación incluye las características de fábrica y los resultados redondeados a 0,0001 s, 0,001 m y 0,001 km/h. Al detectar diferencias termina con código 1. La opción de diferencias crea el archivo indicado solo cuando encuentra cambios y protege archivos existentes. Una diferencia invita a revisar la decisión de diseño. Se conserva siempre la captura original.

Fuentes de la versión fija · [Física longitudinal](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src/physics.js#L107-L176) · [Motores y frenos](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src/powertrain.js#L114-L154) · [Contacto](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src/rally-drive.js#L125-L166) · [Piezas y gomas](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src/car-progression.js#L44-L92) · [Límites de reglamento](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src/economy-config.js#L58-L85) · [30 reglas externas](../Reglas.md)
