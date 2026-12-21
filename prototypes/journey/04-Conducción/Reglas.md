# Qué afecta a un coche sin cambiar su preparación

[Versión jugable analizada](https://github.com/MikeMirage/RoadRushers/commit/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69) · [Mediciones](Referencia.md) · [Revisión general](../README.md)

Las cifras son parámetros del motor y ensayos controlados. La única decisión nueva sobre física es adoptar la referencia del Sáhara en tierra, grava y barro de rally. El resto de reglas se enumera para su revisión. Las condiciones externas pueden acumularse.

## Aceleración, freno y velocidad

| ID | Regla | Cuándo se nota |
|---|---|---|
| 01 | Material por sector | La superficie puede variar dentro de un circuito. Se consulta el sector de la geometría, después las zonas y finalmente el suelo de la ruta. El modo de prueba puede forzar un material. Las bifurcaciones pueden tener otro suelo. |
| 02 | Objetivo de velocidad | En el rally, el motor se aproxima a la velocidad del terreno multiplicada por el ritmo y por el factor del vehículo. Existe además un corte de velocidad horizontal al 108 % del objetivo en el paso de física. La velocidad alcanzada depende de rectas, pendiente, velocidad de entrada y obstáculos. |
| 03 | Agarre longitudinal | La fuerza para acelerar depende del agarre del suelo dividido por 9,5, del clima y del terreno suelto. El factor tiene un suelo de 0,12. Después se aplica el reparto de carga y la tracción se limita a 1. La fórmula actual usa 1,25 para AWD y 1,9 por la carga trasera para las otras dos tracciones, incluida la delantera. El efecto se da incluso en recta con el acelerador a fondo. |
| 04 | Agarre en frenada | El freno quita gas. La presión sube gradualmente y la desaceleración efectiva depende del agarre y del peso en ambos ejes. Una superficie más resbaladiza puede reducir tanto la salida como la capacidad de detenerse. |
| 05 | Ritmo de la prueba | Paseo multiplica el objetivo por 0,73. Ágil usa 1. A fondo usa 1,20. Las pruebas ordinarias de liga fijan Ágil. El multiplicador no expresa el cambio exacto de aceleración ni de tiempo de vuelta. |
| 06 | Cambios de marcha | En rally las marchas, el régimen y el sonido se actualizan después del paso físico. No se aplica un corte de fuerza por marcha al avance de este modelo. |

### Tabla de terreno

| Contacto | Agarre base | Factor de velocidad respecto al asfalto a igual coche y ritmo |
|---|---:|---:|
| Asfalto de referencia y calzada del Sáhara | 9,50 | 100 % |
| Tierra anterior | 3,40 | 85,7 % |
| Grava anterior | 4,50 | 90,5 % |
| Barro anterior | 2,70 | 78,6 % |
| Tierra, grava y barro de rally en la rama nueva | 9,50 | 100 % |
| Hielo de sector | 1,25 | 76,2 % |

En los sectores equiparados se usa el mismo contacto que en el desierto. Deja de acumularse la pérdida regional por agua, charcos, orilla, hojas, piedra y material suelto de la ruta. El dibujo del suelo, las salpicaduras, el sonido y el reconocimiento de terreno suelto por los compuestos permanecen. La nueva regla se aplica a los tramos pertinentes de Brasil, Suecia e Islandia. El material original de las demás modalidades permanece disponible.

## Entorno, clima y lugar

| ID | Regla | Aplicación |
|---|---|---|
| 07 | Clima general | Despejado y atardecer multiplican agarre por 1. Niebla por 0,88, nieve por 0,72 y lluvia por 0,64. Es una capa independiente del agua regional. |
| 08 | Condición de la prueba | Una carrera normal del calendario pide cielo despejado y material por sector. El enlace de práctica directa usa el clima de la pista. Por eso Velo de agua puede tener lluvia global en práctica. La prueba comparativa fija despejado en todos los sectores. |
| 09 | Agua regional | La zona y el tiempo del tramo determinan el agua simulada, aunque aparezca despejado. En los suelos que conservan este efecto el agua reduce agarre en proporción a su presencia, hasta 13 % general, 18 % en tierra o barro y 31 % en madera. En un charco u ola activa se multiplica además por 0,77. Un techo puede proteger la zona. |
| 10 | Brasil | Río de barro usa 0,49 de agua sin lluvia local. Velo de agua pasa de 0,84 a 1. De la selva al mar cambia con la tormenta y el progreso. La tierra, grava y barro equiparados al desierto omiten el descuento regional. Las partes pavimentadas y de madera siguen sus reglas propias. |
| 11 | Suecia y Japón | En Suecia el agua aumenta entre los segundos 60 y 118. El Paso del arce tiene lluvia local desde la salida. Los demás destinos japoneses mantienen calzada seca. Puede haber hojas cerca de los márgenes. |
| 12 | Islandia y Mallorca | Viento lateral según exposición y rachas, agua, espuma, adoquines o piedra, túneles y zonas protegidas. El viento altera la velocidad lateral. El hielo conserva sus reglas. |
| 13 | Nieve compacta | En el fiordo el agarre de la nieve compactada se limita a 7,45. Placas localizadas, entre ellas la del puente, pueden bajarlo hasta 2,80. La capa de nieve cambia también la adherencia lateral delantera y trasera, el inicio del derrape y la recuperación. El hielo de sector es otra superficie. |
| 14 | Bordes y bifurcaciones | En el modelo regional original la orilla de la carretera reduce agarre gradualmente. Hojas, arena de playa y piedra pueden aplicar pérdidas extra. Madera, cubierta, carriles alternativos y charcos hacen que dos trazadas difieran. |
| 15 | Clasificación del contacto | El juego clasifica el terreno como seco, mojado o suelto para lo que ya está montado. Sáhara y nieve se reconocen como sueltos. En pavimento pueden intervenir lluvia o charcos. No se compra ni cambia una pieza en este ajuste. |

## Curvas, colisiones y control

| ID | Regla | Aplicación |
|---|---|---|
| 16 | Dirección | La velocidad de giro aumenta al arrancar. Se suaviza por encima de 108 km/h. El hielo de sector la multiplica por 0,85 y en vuelo queda en un cuarto de la normal. |
| 17 | Curva y derrape | La rotación y la velocidad lateral consumen avance. La transferencia de peso y la combinación de frenada o gas con giro alteran el apoyo. El derrape se acumula y se recupera progresivamente. |
| 18 | Desnivel y peralte | Las subidas restan avance y los descensos pueden aumentarlo. El peralte puede empujar lateralmente en los entornos de bosque. Las laderas fuera de pista tienen su propio cálculo de gravedad y deslizamiento. |
| 19 | Saltos | Al perder contacto se corta la tracción normal. En el modelo base un aterrizaje puede restar hasta un 4 % de velocidad. Taludes, saltos fallidos y vuelcos tienen recuperación específica. |
| 20 | Fuera de pista | Se acumula resistencia según distancia y duración. El gas permitido puede bajar hasta el 66 %. Al regresar se recupera progresivamente. La progresión por el trazado se suspende durante la excursión. |
| 21 | Rescate | Una salida ordinaria de más de tres segundos puede recolocar el coche con tres segundos de espera. Hay un tratamiento propio para agua, vuelco y rescate manual. Estos tiempos afectan al resultado aunque el motor rinda igual. |
| 22 | Contacto | Otros coches transfieren impulso en carreras con contacto. Un choque puede reducir brevemente el agarre hasta un 74 %. Los fantasmas no empujan. Rocas, troncos, taludes y, en circuitos cerrados, barreras pueden frenar o desviar el coche. |
| 23 | Daños | En rally, por encima de 0,53 de daño acumulado se puede perder progresivamente hasta un 12 % de fuerza de motor y un 6 % de factor de velocidad, con menor estabilidad y vibración. La suciedad visual del garaje funciona por separado. |
| 24 | Controles | Con botones se da gas automático. Pulsar ambos lados frena. La dirección digital parte del 42 % y llega al giro solicitado en 0,48 s. El mando usa gatillos analógicos y zona muerta. Mantener el freno en reposo durante 0,32 s puede seleccionar marcha atrás. |
| 25 | Lugar de salida | Posición de parrilla, tráfico, rumbo y distancia de arranque cambian el primer parcial. En entrenamientos de sector se puede arrancar lanzado o con el reloj del entorno adelantado. |

## Modalidad y percepción

| ID | Regla | Aplicación |
|---|---|---|
| 26 | Reglamento | El tope de nivel y el grado admitido por la prueba pueden neutralizar piezas instaladas. La bienvenida usa tope 2. Un préstamo corre de serie. Clasificatorias y retos pueden omitir el kit personal aunque se tenga el mismo modelo. |
| 27 | Rivales | Dificultad, semilla, tráfico y nivel admitido cambian la parrilla y las decisiones de IA. La IA puede copiar el nivel efectivo del jugador dentro de la categoría. El tiempo propio puede mejorar sin ganar margen. No se ha identificado un freno al jugador por ir primero ni una penalización de motor por XP o saldo. |
| 28 | Cronos | Un crono de campaña y una contrarreloj homologada tienen reglamentos distintos. Las homologadas usan coche certificado, controles cuantizados y excepciones de daño, viento y nieve local. La revisión de rally separa fantasmas y comparaciones de vuelta afectados y conserva los registros anteriores. |
| 29 | GP y Pro | En la compilación web con circuito Pro el avance usa potencia y resistencia aerodinámica. Pianos, grava, hierba, daños, tráfico y límite de boxes tienen otra implementación. Estas reglas no gobiernan los rallies del calendario. |
| 30 | Reloj, cámara y sonido | La física avanza en pasos de 1/120 s y toma como máximo 0,25 s por fotograma. Un bloqueo más largo puede hacer que el juego quede por detrás del tiempo real. Cámara, velocidad de animación, vibración y audio cambian la sensación sin cambiar por sí mismos los datos físicos. |

## Trazabilidad

Consultar en el código de la [rama del juego](https://github.com/MikeMirage/RoadRushers/tree/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/src) los módulos `config.js`, `physics.js`, `rally-drive.js`, `rally-stage.js`, `snowpack.js`, `sweden-stage.js`, `brasil-stage.js`, `iceland-stage.js`, `mallorca-stage.js`, `race.js`, `race-driver.js`, `race-damage.js`, `time-attack-driving.js`, `economy-config.js`, `timing.js` y `main.js`. Las diferencias de la compilación Pro están en [la integración de Pages](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/studio/circuitos-reales/integracion-web.patch).
