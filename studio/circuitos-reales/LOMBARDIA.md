# Lombardia Veloce · Circuito Pro

En la [zona de pruebas de Pages](https://mikemirage.github.io/RoadRushers/test/) elige una salida de Lombardia Veloce. [Developer](https://mikemirage.github.io/RoadRushers/?abrir=developer) ofrece práctica, carrera a tres vueltas y clasificatoria sin premios. [Carrera rápida](https://mikemirage.github.io/RoadRushers/?play=quick&track=prl-lombardia-v1) abre la selección de coche en el juego principal. Confirma «Correr gratis» para competir por premios. El selector de carrera personalizada incluye «Circuitos Pro · Boxes».

Para probar esta edición localmente, ejecuta `npm run dev -- --config vite.pages.config.js` en la raíz y abre [la parrilla local](http://127.0.0.1:5174/?vista=libre&track=prl-lombardia-v1&play=race&ia=3) en el puerto que indique Vite.

![Parrilla generada dentro del juego](../../public/assets/prl/courses/prl-lombardia-v1.webp)

## Cómo correr

* **Parada**. Pulsa B o toca Boxes antes del cartel de entrada. Una segunda pulsación cancela la solicitud. La entrada se activa al cruzar hacia delante, 285 m antes de meta. El control asistido frena, toma el carril derecho y limita la velocidad a 60 km/h. El tiempo en boxes cuenta para la vuelta. Un empujón que te haga cruzar la entrada también cuenta.
* **Reparación**. Cuatro mecánicos atienden el coche entre 2,5 y 8 segundos según el daño. Con contactos activos, los coches se ordenan en la entrada y cada piloto tiene su propio cajón. Si el carril de paso está ocupado cuando termina la reparación, el equipo espera un hueco y el indicador muestra «Cediendo paso». El cajón está 12 m antes de la línea de cronometraje. El coche recupera potencia, velocidad máxima y agarre al salir del cajón. El juego devuelve el control 265 m después de meta si la carrera sigue en curso.
* **Daños**. Los impactos se valoran por la velocidad perpendicular al contacto. Las pilas de neumáticos amortiguan el golpe. Las ruedas que salen despedidas son efectos visuales. La hierba y la grava reducen el agarre y frenan el coche. Con un daño del 70 % o más al pasar la entrada sin parada solicitada, el piloto queda eliminado. La IA pide servicio a partir del 45 %.
* **Progresión**. Carrera gratuita puntuable con las reglas habituales de una vuelta y cuatro coches. En Grand Prix Masters y Masters Invitational, la segunda manga de carreras de las nuevas inscripciones usa el trazado largo, con P3 a tres vueltas. Los torneos conservan las clasificatorias. El acceso Pro sigue requiriendo 850 XP y un podio en Sport Touring Series. La eliminación consume el intento y conserva la fase y la entrada pagada. El resultado fallido no genera premios. Se conserva la versión compacta para competiciones guardadas con el calendario anterior.

## Velocidad en la edición Pro

[Practicar con el Júlia QV](https://mikemirage.github.io/RoadRushers/?play=practice&track=prl-lombardia-v1&coche=julia) abre una sesión de Developer sin modificar el garaje. El indicador «Punta» registra la velocidad máxima desde la salida o el último reinicio. Si hay daños, el indicador da prioridad a la potencia disponible y a la entrada de boxes.

[El cálculo](../../src/pro-speed.js) mide cada 4 m la curvatura y el ancho de pista. Suma las rectas de radio superior a 500 m, une la recta de meta a ambos lados del origen y reduce la distancia útil si el ancho baja de 10 m. Toma el tramo continuo más largo. Para circuitos cerrados el presupuesto de longitud nunca excede media vuelta. Los umbrales son decisiones de PRL. La primera franja de 80 m conserva el ajuste compacto. Para el tramo restante se estima la velocidad alcanzable con la mitad de la aceleración media de 0 a 100. El límite es el menor entre esa velocidad y la del modelo. El coche necesita espacio para acelerar. Al entrar en una curva no se fuerza una pérdida de velocidad. La IA mira hasta 800 m por delante y anticipa la frenada según curvatura, agarre y frenos.

La orientación inicial de cada coche apunta a su propio carril 420 m después de la meta. Esto evita que la tangente de la unión del trazado desvíe una salida recta. Solo se orienta el coche al colocarlo en parrilla. El jugador conserva el control de la dirección desde la salida.

Como referencia, el cálculo detecta unos 967 m útiles en Lombardia y 256 m en la variante compacta. Solo está activo en el piloto Pro. Las marchas, los daños y el taller usan la física del coche. El ritmo «A fondo» añade empuje y respeta la punta nominal de serie. Los tiempos y fantasmas de Pro llevan una nueva revisión para distinguirlos de las vueltas previas.

Para el Júlia se toman como objetivos los [307 km/h y 3,9 s de 0 a 100 de la versión de 510 CV](https://www.media.stellantis.com/es-es/alfa-romeo/press/nuevo-alfa-romeo-giulia-quadrifoglio-con-transmisi-n-automatica-de-8-velocidades). El empuje cae con la velocidad por encima de 94 km/h. Se contrastó la curva con la [prueba de aceleración de Car and Driver](https://www.caranddriver.com/reviews/a15098913/2017-alfa-romeo-giulia-quadrifoglio-test-review/). En el ensayo de PRL en llano el coche de serie hace 0–100 en 3,92 s, alcanza 241,4 km/h en 20,05 s y necesita unos 2.078 m desde parado para llegar a 280 km/h. El piloto automático registró unos 243 km/h en vuelta lanzada antes de frenar para T1. Estos resultados proceden de la simulación. Los otros 37 modelos usan objetivos de equilibrio del juego.

## Fuente y precisión

El [autódromo de Monza](https://www.monzanet.it/en/circuit/) publica 5.793 m, ancho de 10 a 12 m, sentido horario, siete curvas a la derecha y cuatro a la izquierda. El eje de [Tomislav Bacinger](https://github.com/bacinger/f1-circuits) corresponde a la entidad `it-1922`. El identificador refleja el año de apertura. La fecha del levantamiento es desconocida. Se conserva el [aviso MIT](../../public/licenses/f1-circuits.txt). El nombre, las vallas publicitarias y la escenografía son propios de PRL. La publicación comercial requiere revisar la procedencia cartográfica y los derechos aplicables al uso previsto. El nombre ficticio por sí solo no resuelve esa revisión.

* El origen WGS84 está en 9,281223° E y 45,618975° N. Se proyectan las coordenadas geocéntricas al plano tangente con X al este y Z al sur. Las rectas se subdividen cada 25 m como máximo. No se ha ajustado la escala para hacer coincidir la longitud.
* El motor mide 5.792,03 m sobre la curva cerrada. La diferencia de 0,97 m es una comprobación global de escala. La precisión local de cada curva requiere otra medición.
* Se estima un ancho variable de 10 a 12 m por tramos, una rasante plana inclinada hacia el norte con unos 14,1 m de desnivel y estaciones de curva aproximadas. Las escapatorias, el peralte, las protecciones, la parrilla, la entrada y las dimensiones de boxes son decisiones de diseño. No hay mediciones topográficas de esos elementos. Las puertas de vuelta son las del juego.
* No se incorporan mapas gráficos oficiales, publicidad real, licencias deportivas ni recursos de videojuegos ajenos.

## Comprobación y kit

Desde la raíz de la rama se puede verificar el trazado sin red. Opcionalmente, añade la ruta del GeoJSON original a la primera orden para comparar cada control. La copia utilizada de `f1-circuits.geojson` tiene la huella SHA-256 `71b8ca6b456994c34320f39c1f5682a09cab87f632e4eb3f5b318106ba609c63`.

```sh
node studio/circuitos-reales/comprobar-lombardia.mjs
node --test tests/lombardia-pro.test.js
node studio/circuitos-reales/prueba-pro.mjs --garaje
npm run build -- --config vite.pages.config.js --base /RoadRushers/
npm test
```

La prueba de parrillas ejecuta seis sesiones, desde carrera libre de una vuelta hasta 16 coches, con una carrera bajo lluvia y una clasificatoria. La prueba de tráfico envía 16 coches a boxes en dos filas, comprueba sus separaciones a 120 Hz y exige una parada por coche. La prueba geométrica recorre ambos bordes cada 25 cm para detectar pliegues y comprueba el agarre parcial al pisar grava.

Con Vite ejecutándose en localhost, Chrome y Playwright Core disponibles, se puede repetir la revisión del navegador con `node studio/circuitos-reales/prueba-chrome.mjs`. Se puede indicar el puerto con `PRL_PORT`, el archivo de entrada local de Playwright Core con `PRL_PLAYWRIGHT` y una carpeta de capturas con `PRL_CAPTURES`. El ensayo usa perfiles temporales y prepara un impacto antes de boxes. Verifica teclado, pantalla táctil simulada, reintento y el paso de la segunda a la tercera manga de Grand Prix Masters con puntos y XP.

[La ficha](../../src/lombardia.js) define las distancias en metros y los lados con desplazamiento positivo a la izquierda. [El muestreador](../../src/pro-circuit.js) alimenta la calzada, la IA, la física y la vista previa. [El kit visual](../../src/pro-venue.js) comparte la geometría con [la lógica de superficies y boxes](../../src/pro-course.js). El límite de daño debe explicarse en la ficha, en el HUD y en el resultado. Mantener aislada la contrarreloj verificada. Antes de replicar el kit conviene medir tiempos de fotograma en un móvil físico y revisar las zonas con ancho o relieve desconocidos.

## Integración y revisión de Pages

La variante web se activa en [vite.pages.config.js](../../vite.pages.config.js), incluidos los trabajadores de simulación. Los módulos de geometría, boxes, daños y escenario están en `src`. Los cambios necesarios para conectarlos a los quince módulos comunes están en [integracion-web.patch](./integracion-web.patch). [El preparador](./fuentes-web.mjs) utiliza Git para aplicarlos a copias temporales, comprueba el contexto y elimina esas copias al terminar. Los ensayos de Node y el juego de Pages usan el mismo resultado. El arranque normal de Vite sin esta configuración, la aplicación nativa y el paquete móvil mantienen su versión anterior. La prueba en un navegador de teléfono usa la versión web.

Si otro cambio toca las mismas líneas, la compilación indica el archivo afectado y se debe actualizar el parche conservando ambos cambios. Para integrar más adelante el piloto en todas las versiones, tras revisar el paquete móvil se puede incorporar el parche a las fuentes comunes, retirar el preparador y sus importaciones y repetir las pruebas de cada destino. El inventario de fuentes móvil y la contrarreloj verificada siguen intactos.

Tras compilar, `node studio/circuitos-reales/prueba-pages.mjs` comprueba los cuatro accesos del portal y la tarjeta de Developer en Chrome con perfiles desechables. Añade `--publicado` para comprobar el dominio público. El ensayo respeta el marco vertical de escritorio, el selector de coches y la guía inicial. Se puede definir `PRL_PLAYWRIGHT` como en el ensayo de desarrollo.

La revisión local con la progresión de `5acb908` pasó las 1.404 pruebas, incluidas 16 de Lombardia, y obtuvo 48 llegadas en seis parrillas. El ensayo de Grand Prix Masters otorgó 60 XP y dejó 19 puntos acumulados. La reparación, la eliminación y el reintento se comprobaron en Chrome con teclado y controles táctiles simulados. Falta medir el rendimiento en dispositivos físicos.
