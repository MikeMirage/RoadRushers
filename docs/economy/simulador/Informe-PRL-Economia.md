# Pocket Racing League · Informe de traspaso a Cloud

**Miquel · RoadRushers · Economía, conducción y experiencia del jugador**

El desbloqueo por cartas ya está en la rama principal. El problema que queda es la velocidad de adquisición. Con ocho carreras diarias, el recorrido de referencia alcanza 87 coches de 100 en D90. El objetivo de diseño ronda los 10 en ese momento, con margen para seguir coleccionando entre seis y doce meses. La primera prueba recomendada es comparar dos formas de repartir las mismas cartas, B y F. Los nuevos costes siguen en estudio.

## 1. Qué está integrado y qué se probó aparte

- **Código cotejado.** [main en f9f91e7](https://github.com/MikeMirage/RoadRushers/commit/f9f91e7e6ca3b2b9b20edc2e0e205ef8f855316b), tras las PR #47 a #50. La [PR #47](https://github.com/MikeMirage/RoadRushers/pull/47) ya permite canjear un modelo al reunir sus cartas. En esta revisión volví a probar un guardado sintético con solo Club abierto, sin finales válidos, XP ni CR. Coda pasó de 13 a 3 cartas y Woking F1 de 40 a 0. Ambos seguían en propiedad tras recargar, con Mundial cerrado. La procedencia de las cartas puede restringirse sin bloquear el canje.
- **Rama de estudio.** [a7ceb78](https://github.com/MikeMirage/RoadRushers/commit/a7ceb785bfa40299091375d70dbdc77710ec09d3), en `fix/garaje-desbloqueo-por-cartas`, parte de `734a32e`. Se probaron 1.956 tests, compilación para Pages y entrega del coche en Chromium con pantalla de iPhone 13 emulada. El simulador elige explícitamente el coche más cercano al cambiar de objetivo. Evitar fusionar la rama entera sobre #47. El estudio y la verificación móvil emulada pertenecen a esa revisión.
- **Material de diseño.** [Índice de 18 áreas, plan y prototipos](https://github.com/MikeMirage/RoadRushers/tree/88dace499a7c83e96d2b0862f1fda29aab05fda0/prototypes/journey). Incluye panel de conducción, garaje, campaña, identidad visual, pase, resultados y pruebas de la semana. Sus notas sobre mínimos de carreras son anteriores a #47. Las hojas de 38 y 54 coches han quedado obsoletas. El estudio usa 100 modelos, 22 de serie, 49 especiales y 29 icónicos, distribuidos en nueve ligas.

## 2. Conducción y primera semana

**La conducción tiene prioridad.** [Physics v0.1 alpha y banco de mediciones](https://github.com/MikeMirage/RoadRushers/blob/88dace499a7c83e96d2b0862f1fda29aab05fda0/prototypes/journey/04-Conducci%C3%B3n/physics-v0.1-alpha/README.md), referencia `1664cda`. Se aplicó la respuesta del Sáhara a la tierra, el barro y la grava de rally mixto. En seco, los 100 modelos igualaron al Sáhara en las tres salidas de Brasil en las cuatro medidas guardadas. En el Silver S15 de serie, el 0–50 tarda 2,263 s y el 80–0 ocupa 22,53 m. Con lluvia en Velo de agua son 3,609 s y 31,21 m. Persisten diferencias de clima, trazado, hielo, saltos y fuera de pista. Antes de reajustar IA y tiempos, contrastar en teléfono real las salidas de curva y las transiciones con Silver S15, Borough K y Evo Rally.

[Probar Río de barro](https://mikemirage.github.io/RoadRushers/?track=brasil-lama&play=practice&vista=libre&v=physics-v01-alpha) · [De la selva al mar](https://mikemirage.github.io/RoadRushers/?track=brasil-costa&play=practice&vista=libre&v=physics-v01-alpha) · [Velo de agua](https://mikemirage.github.io/RoadRushers/?track=brasil-quedas&play=practice&vista=libre&v=physics-v01-alpha). Pages sirve la versión publicada en cada momento. El código de referencia queda fijado por el commit.

**Recorrido que preservar.** Progresión en rally, duelo sencillo, parrilla de ocho, elección Silver S15 o Borough K, entrega dibujando el logo, copa inicial, primera mejora, superdeportivo prestado y Open. Reinicio desde Perfil y repetición de la entrega. Comprobar cierre y reanudación tras cada premio. En parrilla, piloto, emblema y rango a la izquierda, coche y puntuación a la derecha. Mantener nombres sobre los coches, vueltas, récords y tiempos rivales. Se prepararon ocho encuadres de vehículo y composiciones de varios coches.

En el [ensayo previo con 20 perfiles](https://github.com/MikeMirage/RoadRushers/blob/88dace499a7c83e96d2b0862f1fda29aab05fda0/prototypes/journey/18-Semana/Cierre-semana.md), 18 alcanzaban Aficionado 4 o más en D7 y 19 tenían segundo coche. El horario estaba impuesto. Sirve para detectar un avance rápido. La retención exige observar si las personas vuelven por iniciativa propia.

## 3. Dirección acordada y prototipos pendientes de integración

- **Carrera y Perfil.** Se exploraron Inicio separado y Carrera unificada con agenda, progreso y pase en un banner. Falta cerrar la navegación. Conservar Garaje y Tienda completos, sobres y oferta diaria. XP acumulativa, emblema de rango asociado provisionalmente a XP, récords, historial y escudería visibles. Reservar Elo para el competitivo. El emblema de equipo es la base de futuros clanes.
- **Diarias y campeonatos.** Un duelo, dos carreras y dos cronos por tanda, un sobre al cerrarla y hasta tres tandas al día. Una copa temática y un torneo simultáneos. Selección lateral con la siguiente ficha asomando, inscripción única, abandono explícito, etapas, clasificación y puntos. Abrir la ficha cuesta cero. Copa orientada al coche y torneo a CR y XP. Probar premio bruto de victoria de 1.500 por 500 CR de entrada. El calendario de copas se abriría por XP y resultados anteriores.
- **Premios.** Racha con XP diaria, gemas y sobre desde D7, coche en D15 y algunos sobres premium después. Pase ascendente con coche y gemas gratis. Turbo añade piezas, diseño y más gemas al mismo coche. Recoger todo, mejorar a Turbo y respetar recompensas ya entregadas. Secuencia de resultado, premios logrados y perdidos, animación por tipo, XP y accesos al final. Tarjeta centrada que se recoge al tocar o cinco segundos después de revelarse. Falta validar una sola concesión persistente ante cierres y doble toque.
- **Taller.** CR y cartas del coche para motor, transmisión y turbo. CR para el resto del rendimiento. Gemas para estética. Cada pieza debe tener un único lugar. Resolver duplicidades y el bonus económico del aura. Neumáticos alternativos por terreno con equipamiento automático entre los comprados. El objetivo del 40–60 % de potencial requiere definir qué se mide. En el ensayo de Lagos la preparación ahorró 0,242 s de mediana, pero dejó solo 0,011 s de margen adicional cuando el rival también mejoró. Repetir con IA fija.
- **Competitivo futuro.** Misma entrada para ambos, resultado, saldo y Elo inmediatos con rivales humanos, fantasmas o IA identificados. Probar mínimos por liga y escalones de riesgo. Una carrera gratuita permite recuperar CR al quedarse corto. Con entrada F y premio bruto 2F, el cambio neto esperado contra un rival simulado es (2p − 1) × F. Entre dos humanos, antes de bonos, se transfieren CR sin crearlos. Los préstamos homologados deben admitir récords oficiales. Quedan abiertos Keys, reglas de licencias especiales, clanes y eventos de marca, potencia, drift y gymkhana.

## 4. Qué dicen las simulaciones

Repetí el recorrido predeterminado de `docs/economy/rally-journey.mjs` en la revisión de main citada. Para el estudio ejecuté además 36 recorridos en la rama separada, con tres ritmos, dos preferencias de colección, seis modelos y seis cortes por recorrido. Se conciliaron 216 saldos de cartas y de CR. Las cifras siguientes incluyen el coche regalado.

| Versión y perfil | D1 | D7 | D30 | D90 | D180 | D365 |
|---|---:|---:|---:|---:|---:|---:|
| main · casual | 1 | 2 | 11 | 31 | 48 | 77 |
| main · activo | 1 | 15 | 45 | 87 | 100 | 100 |
| main · intensivo | 4 | 26 | 71 | 100 | 100 | 100 |
| A · activo, más cercano | 1 | 16 | 45 | 87 | 100 | 100 |
| B · activo, más cercano | 1 | 3 | 6 | 10 | 16 | 26 |
| C · activo, más cercano | 1 | 3 | 5 | 8 | 11 | 19 |
| D · activo, más cercano | 1 | 3 | 6 | 10 | 15 | 25 |
| E · activo, más cercano | 1 | 3 | 7 | 13 | 22 | 29 |
| F · activo, más cercano | 1 | 3 | 6 | 10 | 15 | 25 |
| F · activo, busca icónicos | 1 | 3 | 5 | 7 | 10 | 18 |
| F · casual, más cercano | 1 | 2 | 3 | 5 | 6 | 8 |
| F · casual, busca icónicos | 1 | 2 | 3 | 5 | 5 | 6 |
| F · intensivo, más cercano | 3 | 4 | 7 | 14 | 24 | 36 |
| F · intensivo, busca icónicos | 3 | 4 | 6 | 10 | 17 | 30 |

**Supuestos.** El casual corre tres veces los lunes, miércoles y viernes. Activo e intensivo corren ocho y dieciséis veces al día respectivamente. Se alterna derrota y victoria en duelo, se acaba tercero en copas posteriores a la bienvenida y solo se usa recuperación con saldo insuficiente. Se canjean juegos completos y se incluyen calendario y trofeos del simulador. Se excluyen abandono, compras, anuncios, cobro del pase y gasto opcional en mejoras. En el estudio se conserva el objetivo hasta completarlo. Esa elección del simulador difiere de main. Son escenarios deterministas, sin telemetría ni estimación de LTV.

| Modelo | Cartas de serie / especial / icónico | Reparto por llegada válida tras el segundo coche |
|---|---|---|
| A | 10 / 20 / 40 | Dos al objetivo |
| B | 300 / 600 / 1.200 | Dos al objetivo |
| C | 300 / 600 / 1.200 | Una al objetivo y otra rotativa |
| D | 200 / 600 / 1.200 | Una al objetivo y otra rotativa |
| E | 200 / 600 / 1.200 | Una al objetivo y otra al proyecto secundario más cercano |
| F | 300 / 600 / 1.200 | Mismo reparto que E |

El segundo proyecto de E y F elige otro modelo disponible, de serie o especial, al que falten menos cartas. Si no queda ninguno, la segunda carta rota. Los dos iniciales conservan el umbral de 10 y el primero se regala. **Los umbrales de B a F son experimentales.**

**Por qué probar F.** Al buscar icónicos, C y F dan al activo el primero en D119 y tres en un año. Con C pasan 103 días entre el quinto coche y el primer icónico. F intercala tres entregas en D38, D74 y D111. El intensivo llega al primer icónico en D70 y el casual que lo persigue no llega en el primer año. Hace falta medir si esa distancia resulta aceptable y si los préstamos sostienen el interés.

**Tres riesgos antes de adoptar la curva**

1. Los contratos que completan todas las cartas restantes crecen con el coste. En F el activo consigue Evo Rally en D2 y Stingrai GT en D9. En D90, A emite 2.510 cartas y consume 1.830, frente a 3.680 y 3.010 en F. Probar un premio fijo frente a uno proporcional con tope, respetando los coches prometidos.
2. En F el activo que completa el más cercano abre Invierno en D7 y Mundial en D30 con seis coches. En D90 suma 720 carreras, 692 duelos y 15 recuperaciones. Ingresa 2.819.991 CR en premios y 4.680 en bonos, paga 2.811.200 en entradas y conserva 13.471. Bajar el ritmo de coches deja intacto ese saldo frente a A. Simular el taller, el pase y los anuncios antes de cerrar las tarifas.
3. En A, un sobre de 1.250 CR con 20 cartas del mismo modelo cubre la mitad de un icónico si acierta. Suponiendo 29 icónicos equiprobables, tiradas independientes y partida desde cero, completar cualquiera requiere de media 7,43 sobres. Para uno concreto son 58 sobres o 72.500 CR de media y 112 sobres en el percentil 90. El conjunto real puede cambiar. Mostrar las opciones y medir cartas útiles por coche antes de ampliar catálogo.

Reproducción en el commit del estudio con Node 24 o posterior y dependencias del proyecto. Ejecutar `node /ruta/banco.mjs 1 figura doble` desde la raíz. Perfiles 0, 1, 2. Preferencias `cerca` y `figura`. En orden A a F, parámetros `10`, `300`, `reparto`, `ajuste`, `paralelo`, `doble`. El banco sustituye reglas solo en su proceso y mantiene la partida en memoria.

## 5. Qué transferir del mercado

Las cifras de terceros corresponden a las versiones documentadas. El coste en cartas solo es comparable al tener en cuenta el tipo de carta, la frecuencia de entrega y la posibilidad de elegir.

| Referente y evidencia | Aplicación a PRL |
|---|---|
| [Clash Royale](https://supercell.com/en/games/clashroyale/blog/news/coming-in-the-next-update/) pide para nivel 16 hasta 7.500 copias comunes o 20 legendarias y 120.000 de oro. La [tabla de cofres](https://supercell.com/en/games/clashroyale/blog/news/clash-royale-chest-info-2/) permite medir la parte del coste cubierta. | Mostrar para cada premio cuánto queda para canje o mejora. Medir por separado escasez de cartas y de CR. |
| [Kingshot Data](https://kingshotdata.com/database/hero-shards/), fuente comunitaria, recoge 10, 40, 115, 300 y 600 fragmentos por estrella. Las dos últimas absorben el 84,5 % de los 1.065 de ascenso. La [ruleta](https://kingshotdata.com/events/hero-roulette/) añade hitos. | Ensayar una parte mayor del coste en preparación avanzada y un mínimo de progreso garantizado. |
| [Brawl Stars](https://support.supercell.com/brawl-stars/en/articles/brawler-blast.html) escala de 160 a 5.500 créditos compartidos según rareza. | Una economía con cartas por modelo necesita proteger al jugador de la dispersión de premios al ampliar catálogo. |
| [Marvel Snap](https://marvelsnap.com/snap-packs-are-here/) presentó paquetes de colección, de temporada y carta destacada por 4.000, 5.000 y 6.000 fichas. [También revisó los duplicados](https://marvelsnap.com/patch-notes-jan-14-2025/). | Comparar un sobre amplio, otro dirigido y una garantía. Evitar convertir excedentes en premios sin uso. |
| [Golf Clash](https://playdemic.helpshift.com/hc/en/6-golf-clash/faq/444-how-do-i-earn-more-coins/) combina entradas, premios y recuperación. Permite [reciclar cartas al máximo](https://playdemic.helpshift.com/hc/en/6-golf-clash/faq/1290-how-do-i-trade-in-my-club-cards/). | Medir la duración de la recuperación y el saldo tras una mala racha. |
| [Asphalt, base comunitaria](https://asphalt9.info/asphalt9/tuning/blueprints/) registra 5 planos para Lancer, 60 para Chiron y 85 para Pur Sport. Hay [eventos con préstamo](https://asphaltlegends.com/fr/news/bugatti-chiron-special-event-and-epic-prix). | Separar poder pilotar, poseer y preparar. Dar acceso a la competición homologada con un coche prestado. |

En [Top Eleven](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0186407) el experimento de saldo inicial encontró ganancias relativas de retención D7 del 6,9 % y 7,7 % al pasar de 40 a 80 o 120. La diferencia entre 80 y 120 y la de conversión diaria carecían de significación. En cambio, la [lectura de Liquid & Grit sobre Pass Royale](https://www.liquidandgrit.com/may-2023-core-report/) describe una subida mensual de ingresos coincidente con debilidad de actividad. Esta observación por sí sola no identifica la causa. Para PRL conviene contrastar la reserva inicial y el valor del pase midiendo juntos retorno y gasto.

## 6. Orden de trabajo recomendado

1. **Conducción y fiabilidad.** Validar en móvil el banco de Brasil y una mejora con IA fija. Recorrer desde reinicio de Perfil hasta primer Open, incluyendo cierre durante la entrega, saldo insuficiente, excedente de cartas y recuperación del guardado.
2. **Economía.** Repetir A, B y F sobre la misma base de main. Aislar el efecto de los contratos y añadir gastos del taller, diarias, pase, anuncios y distintos porcentajes de victoria. Simular 100 y más modelos. Conservar propiedad, cartas y derechos adquiridos si se llegaran a migrar costes.
3. **Primera semana.** Medir D1 y D7 reales, sesiones hasta el segundo coche, carreras para volver a pagar la entrada, tiempo hasta la primera mejora apreciable, días sin progreso útil y abandono por paso. Revisar la duración del pase a tres tandas diarias. Separar gratuito, comprador de Turbo y coleccionista. Los precios en euros y el LTV siguen abiertos.

Este traspaso documenta resultados y propuestas. No autoriza cambiar el balance, integrar ramas ni publicar.
