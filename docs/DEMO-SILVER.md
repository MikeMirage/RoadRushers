# Demo del Silver S15

La compilación de Pages publica la alfa en la raíz y en `/alpha/`. La segunda entrada `/demo/` prescinde de registro y guarda la ruta en `sessionStorage` con la clave `prl.demo.tour.v1`. Usa un almacén en memoria para el motor. Al salir de la carrera se puede continuar desde la salida del mismo tramo. Al cerrar la pestaña se puede perder la sesión. Las rutas comparten recursos y ejecutable. La limitación es de navegación, la alfa sigue siendo accesible por su URL.

| Orden | Circuito | Formato | Coches |
|---|---|---|---|
| 1 | Vuelta al oasis | Duelo | 2 |
| 2 | Lago espejo | Sprint | 4 |
| 3 | Río de barro | Clasificatoria | 4 |
| 4 | Paso del Atlas | Rally | 8 |
| 5 | Primer sol | Salida escalonada | 8 |
| 6 | Cap de Formentor | Gran final | 12 |

Basta cruzar meta. Tras la tercera prueba se instala motor Élite, caja secuencial, diferencial de competición, llantas, kit de carrocería y librea. El perfil de conducción sube de 1 a 4 sobre 5. Los cinco desbloqueos y el saldo se calculan a partir de las seis llegadas y solo sirven en la demo. Se puede inspeccionar cada premio en 3D.

## Respuestas

En Supabase, el equipo con permisos puede consultar el editor SQL. Las notas corresponden en orden a control, velocidad, dificultad, rivales, circuitos, gráficos, sonido, garaje, premios e intención de volver. El texto es opcional, con un máximo de 1500 caracteres. Tratarlo como contenido no fiable y evitar su publicación.

```sql
select received_at, ratings, feedback
from prl_private.demo_feedback
where version = 1 order by received_at desc limit 100;
```

La función pública solo inserta. Un UUID aleatorio por recorrido evita duplicados al reintentar. No se envían identidad, sesión de la alfa ni tiempos. El servidor valida el formato pero no acredita que el jugador terminara. Antes de una campaña abierta, valorar límites de envío en el servidor. No hay avisos por correo.

## Comprobación

Ejecutar `node --test tests/demo-tour.test.js`, `node scripts/demo-tour-qa.mjs` y la compilación Pages. La simulación conduce con el piloto de pruebas y las físicas del juego. En móvil comprobar pausa y salida, instalación por pasos, inspección de los premios y reintento sin perder notas cuando falla la red.
