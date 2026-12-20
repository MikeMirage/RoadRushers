# Lombardia Veloce · Circuito Pro

Esta rama integra la prueba en el juego web. Para probarla, ejecuta `npm run dev` en la raíz y abre [la parrilla local](http://127.0.0.1:5174/?vista=libre&track=prl-lombardia-v1&play=race&ia=3) en el puerto que indique Vite. El enlace abre Developer y deja la progresión intacta. También puedes entrar desde la sección «Circuito Pro · Italia» de Developer. El selector de carrera personalizada incluye «Circuitos Pro · Boxes».

![Parrilla generada dentro del juego](../../public/assets/prl/courses/prl-lombardia-v1.webp)

## Cómo correr

* **Parada**. Pulsa B o toca Boxes antes del cartel de entrada. Una segunda pulsación cancela la solicitud. La entrada se activa al cruzar hacia delante, 285 m antes de meta. El control asistido frena, toma el carril derecho y limita la velocidad a 60 km/h. El tiempo en boxes cuenta para la vuelta. Un empujón que te haga cruzar la entrada también cuenta.
* **Reparación**. Cuatro mecánicos atienden el coche entre 2,5 y 8 segundos según el daño. Con contactos activos, los coches se ordenan en la entrada y cada piloto tiene su propio cajón. Si el carril de paso está ocupado cuando termina la reparación, el equipo espera un hueco y el indicador muestra «Cediendo paso». El cajón está 12 m antes de la línea de cronometraje. El coche recupera potencia, velocidad máxima y agarre al salir del cajón. El juego devuelve el control 265 m después de meta si la carrera sigue en curso.
* **Daños**. Los impactos se valoran por la velocidad perpendicular al contacto. Las pilas de neumáticos amortiguan el golpe. Las ruedas que salen despedidas son efectos visuales. La hierba y la grava reducen el agarre y frenan el coche. Con un daño del 70 % o más al pasar la entrada sin parada solicitada, el piloto queda eliminado. La IA pide servicio a partir del 45 %.
* **Progresión**. Carrera gratuita puntuable con las reglas habituales de una vuelta y cuatro coches. En Grand Prix Masters y Masters Invitational, la segunda manga de carreras de las nuevas inscripciones usa el trazado largo, con P3 a tres vueltas. Los torneos conservan las clasificatorias. El acceso Pro sigue requiriendo 850 XP y un podio en Sport Touring Series. La eliminación consume el intento y conserva la fase y la entrada pagada. El resultado fallido no genera premios. Se conserva la versión compacta para competiciones guardadas con el calendario anterior.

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
node studio/circuitos-reales/prueba-pro.mjs
npm run build -- --config vite.pages.config.js --base /RoadRushers/
npm test
```

La prueba de parrillas ejecuta seis sesiones, desde carrera libre de una vuelta hasta 16 coches, con una carrera bajo lluvia y una clasificatoria. La prueba de tráfico envía 16 coches a boxes en dos filas, comprueba sus separaciones a 120 Hz y exige una parada por coche. La prueba geométrica recorre ambos bordes cada 25 cm para detectar pliegues y comprueba el agarre parcial al pisar grava.

Con Vite ejecutándose en localhost, Chrome y Playwright Core disponibles, se puede repetir la revisión del navegador con `node studio/circuitos-reales/prueba-chrome.mjs`. Se puede indicar el puerto con `PRL_PORT`, el archivo de entrada local de Playwright Core con `PRL_PLAYWRIGHT` y una carpeta de capturas con `PRL_CAPTURES`. El ensayo usa perfiles temporales y prepara un impacto antes de boxes. Verifica teclado, pantalla táctil simulada, reintento y el paso de la segunda a la tercera manga de Grand Prix Masters con puntos y XP.

[La ficha](../../src/lombardia.js) define las distancias en metros y los lados con desplazamiento positivo a la izquierda. [El muestreador](../../src/pro-circuit.js) alimenta la calzada, la IA, la física y la vista previa. [El kit visual](../../src/pro-venue.js) comparte la geometría con [la lógica de superficies y boxes](../../src/pro-course.js). El límite de daño debe explicarse en la ficha, en el HUD y en el resultado. Mantener aislada la contrarreloj verificada. Antes de replicar el kit conviene medir tiempos de fotograma en un móvil físico y revisar las zonas con ancho o relieve desconocidos.

## Resultado de la revisión web de 4a9aee3

Los seis escenarios de `prueba-pro.mjs` produjeron 48 llegadas de 48 salidas, incluyendo clasificatoria. Se comprobó el control de boxes en la compilación web con base `/RoadRushers/` y en la salida de `node scripts/build-mobile-web.mjs` servida en localhost. En ambos casos se abrió la carrera y la práctica en Chrome. El ensayo del campeonato utilizó un perfil desechable de desarrollo con una primera manga ya completada. La carrera de Lombardia otorgó 60 XP y dejó 19 puntos acumulados.

El empaquetado web para móvil y `node scripts/build-mobile-web.mjs --verify-only` verificaron 3.984 archivos. La auditoría estática resolvió 3.791 referencias sin fallos. Las dos verificaciones del reglamento de contrarreloj dieron coincidencia. El empaquetador conservó los recursos de entorno por la diferencia con el inventario de fuentes revisado. La batería global pasó 1.373 de 1.383 pruebas. Las diez pendientes pertenecen a las pruebas de ese inventario y del perfil móvil reducido. Las huellas y reglas de la rama de referencia se mantienen intactas. La validación en Android o iOS físicos sigue pendiente.
