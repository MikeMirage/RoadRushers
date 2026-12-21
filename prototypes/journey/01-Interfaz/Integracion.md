# Pocket Racing League · Navegación móvil

[Abrir Inicio](./index.html) · [Explorar las 9 copas](./index.html?vista=copas) · [Diarias](./index.html#diarias) · [Torneos](./index.html#torneos) · [Perfil](./index.html?vista=perfil) · [Tienda](./index.html#tienda) · [Pase](./index.html#pase)

El prototipo funciona sin conexión. Las carreras, saldos, tiempos y compras son simulaciones locales. El juego y sus partidas quedan intactos.

## Nuevas pantallas

[Comparar con Carrera](../11-Carrera/Carrera.md) · [Pase isométrico](../14-Pase/Pase.md) · [Cámaras del garaje](../17-Miniaturas/index.html) · [Bono diario](../13-Rutina/Rutina.md) · [Entrega de premios](../16-Recogida/Recogida.md) · [Resultados](../15-Resultados/Integracion.md)

## Tres formas de probar

- **Inicio** conserva el progreso de la demo en `localStorage` bajo `prl-redesign-nav-5`. Arranca con la inscripción de Copa Club pagada y la segunda manga pendiente. Solo se muestra la copa en curso hasta terminar o confirmar el abandono. La misma regla se aplica por separado a los torneos.
- **Explorar las 9 copas** usa `?vista=copas` y su propia sesión en `sessionStorage` bajo `prl-escaparate-copas-1`. Ofrece 6500 CR y acceso libre a las copas, sin inventar victorias. Aceptar una inscripción fija la plaza incluso al recargar. Para volver a ver las nueve, termina o abandona la copa. El acceso libre y el saldo especial se limitan a esta sesión.

- **Paneles de muestra** permiten ver la [Copa Club](./index.html?vista=paddock#copas) en la segunda manga con 9 puntos y [Club Open](./index.html?vista=paddock#torneos) tras pasar el corte. Comparten dos inscripciones pagadas en una sesión independiente con clave `prl-paddock-1`. Restablecer esta demo recupera las dos plazas iniciales.

Desliza sobre las tarjetas o usa las flechas. Las fichas de copa combinan el escudo del destino, el coche anunciado y el trofeo 3D con su emblema en relieve. En Torneos, Club Open usa el desierto, Rally Internacional las cataratas brasileñas y Rally Mundial el paisaje boreal. Las etapas de Fuji muestran una vista aérea del monte. Al activar movimiento reducido, el trofeo se queda quieto. Si el navegador no admite WebGL, la ficha conserva su emblema.

## Panel de cada inscripción

Retomar desde Inicio abre el panel de carrera. Toca cualquier etapa para consultar su trazado, las condiciones o un resultado anterior. La clasificación de una copa suma puntos y tiempos. Un empate a puntos se resuelve por tiempo total y luego por el último puesto. En el torneo la columna «Corte» muestra el registro clasificatorio y «Semi» la llegada de semifinales.

En la previa puedes simular varios puestos. Cada salida usa un identificador de intento que impide liquidarla dos veces. Al ganar, perder o quedar eliminado se guarda una copia del resultado. Puedes consultar la última clasificación en Inicio y recuperar las anteriores en Perfil → Historial. Se conservan hasta 50 clasificaciones de la demo.

[Panel de Copa](./Copa-activa-390.png) · [Panel de Torneo](./Torneo-activo-390.png) · [Detalle de etapa](./Detalle-de-etapa-390.png) · [Copa final](./Copa-final-390.png) · [Eliminación](./Eliminacion-390.png)

## Qué comprobar

1. **Copa Club.** Inscribirse cuesta 100 CR. Ganar entrega 300 CR brutos, con 200 CR netos. Las nueve copas aplican el mismo multiplicador ×3 y cada torneo conserva su tabla.
2. **Premio del coche.** La primera finalización completa las cartas que faltan para el Borough K. Si ya hay 8 de 10, entrega 2 y consume 10 para desbloquearlo. Si ya estaba en propiedad y quedaban 4 cartas, suma 10 de mejora hasta 14. Repetir la copa conserva el saldo y la unidad del coche.
3. **Recuperar una carrera.** Prueba Serie, Offroad y Automático antes de la manga de nieve. La elección manual dura una manga. Inscríbete también en Club Open por 300 CR y falla el corte. Conservas la copa y puedes reintentar el corte sin pagar. Abandonar no devuelve la cuota.
4. **Pase.** El banner de Inicio abre el Pase. Con dos carreras que dan premio se pueden recoger dos cartas de Badlands R. Los cronos y las clasificatorias quedan fuera del contador. Garaje y Perfil muestran los saldos por modelo, incluidos los coches pendientes de desbloqueo.
5. **Diarias.** El emblema de prueba distingue el duelo, la carrera y el crono. Un segundo escudo identifica el entorno. El contrato de Campaña usa un mismo modelo en toda la parrilla. Hay dos coches en el duelo, cuatro en la carrera y uno en el crono. La ficha, la previa y el resultado repiten el orden y los colores de la parrilla. Completa cinco para ganar un sobre y renovar. Tras tres tandas queda disponible Carrera libre. En DEMO se puede adelantar el día, probar sin CR o confirmar un reinicio local.
6. **Piloto.** El nombre en cabecera abre Perfil. Los 420 XP de muestra corresponden a Aficionado 4 y al 10 % del tramo de 400 a 600 XP. La insignia de rango y el escudo de la escudería son independientes. La marca de 1:16 en Lago espejo es un ejemplo personal. La posición mundial queda vacía.

## Bienvenida e integración

Tras el duelo, la parrilla de ocho, el revelado del primer coche, la copa gratuita y la mejora guiada, abrir Inicio. Proponer una diaria gratuita y mantener el bono separado. El reto con superdeportivo prestado sería opcional. Si existe una inscripción pagada, reanudarla tiene prioridad. La opción «Ver Inicio tras la bienvenida» permite probar esa transición.

El HTML integra los recursos locales de PRL y los módulos de Emblemas, Destinos, Tienda fondos de Torneos, Etapas, Patrocinadores y Mánager. La navegación usa los datos de catálogo de Campaña. Para el juego quedan pendientes los recibos definitivos de Campaña y Garaje, los ajustes de IA, las reglas de préstamo, la migración y las clasificaciones verificadas. El taller de la muestra limita la compra a dos piezas del Silver S15, con índices ilustrativos. El Pase y la Tienda usan su surtido de prueba. La selección diaria permite renovar manualmente tras 5/5. El modo competitivo y los clanes se reservan para más adelante.

## Comprobación móvil

Chrome emulado a 320 × 568 y 390 × 844. Se revisaron las 38 etapas de las nueve copas y tres torneos en ambos tamaños, los carteles de Club, Bosque, Brasil y Japón, y se verificaron los participantes de las quince diarias. Se probaron el gesto táctil, el centrado de las fichas, inscripciones simultáneas, recarga, abandono, pago, reintento, premio único, Pase, Tienda, 15 diarias, recuperación y Perfil. Queda por comprobar en un teléfono físico con la conducción real.

[Club](./Copas-390.png) · [Bosque](./Bosque-390.png) · [Brasil](./Brasil-390.png) · [Japón](./Japon-390.png) · [Japón en 320 px](./Japon-320.png)

[Diarias en 320 px](./Diarias-320.png) · [Diarias en 390 px](./Diarias-390.png) · [Parrilla](./Parrilla-390.png) · [Rally Internacional](./Internacional-390.png) · [Rally Mundial](./Mundial-390.png) · [Fuji](./Fuji-390.png)

[Inicio](./Inicio-390.png) · [Perfil](./Perfil-390.png) · [Torneos](./Torneos-390.png) · [Pase](./Pase-390.png) · [Tienda](./Tienda-390.png)

## Fuentes

La plantilla editable está en `plantilla.html.in`. El generador `construir.mjs` lee una copia local del juego con sus dependencias y los módulos de esta carpeta de diseño. Para verificar el HTML sin sobrescribirlo, ejecuta `node construir.mjs /ruta/al/juego --check` en esta carpeta. Si omites `--check`, el generador sustituye el `index.html` de la demo.
