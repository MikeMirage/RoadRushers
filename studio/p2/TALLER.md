# Taller de rally

Abre `/studio/p2/?panel=skins` con Vite o el archivo `index.html` del visor portátil.
La entrada de tres cuartos mira al morro con el portón del valle a la derecha.
Para empezar con más suelo y techo visibles usa `?panel=skins&vista=nave&ampliar=1`.
También puedes elegir **Nave** en el selector de cámara.
Para revisar el bastidor, los brazos articulados y los muelles, abre `?car=velo&vista=bajos` o `?car=raptor&vista=suspension`. La segunda vista permite comprobar los anclajes en movimiento.

El botón de sol o luna alterna **Día** y **Noche** sin mover la cámara ni modificar las piezas del coche. La elección se guarda en el navegador. Abre `?ambiente=noche&panel=tune&pieza=neon&neon=1` para previsualizar el neón azul o `?ambiente=dia` para revisar la pintura con luz natural. Los enlaces permiten probar un ambiente sin sobrescribir tu preferencia. En el juego, el mismo botón está junto al título **Personalizar**. Las miniaturas, el fondo liso, las carreras y la comparativa conservan su iluminación.

- Arrastra sobre la imagen para girar alrededor del coche. Usa dos dedos, la rueda del ratón o los signos menos y más para variar el zoom.
- El porcentaje recupera la vista de tres cuartos. El icono de la nave alterna entre taller y fondo liso. La comparación con fotografía conserva la proyección ortográfica.
- Puedes probar piezas sin escribir la partida. Confirma con **Instalar gratis**. Cada adquisición se registra por coche. **Equipar** recupera una pieza ya instalada sin repetir el montaje. Al confirmar, el coche recupera su aspecto anterior hasta que los mecánicos montan la pieza. Los escapes laterales y las piezas integradas en la carrocería se ajustan en el sitio.
- Los kits que cambian ruedas, carrocería y mecánica tienen una única parada con cuatro mecánicos. El equipo cambia los frenos con la rueda desmontada y el resto del kit aparece al encajar las ruedas. Para otras selecciones múltiples se da prioridad a la última pieza nueva. **Omitir** completa el montaje al instante. La compra se guarda al confirmar aunque salgas a mitad de la animación.
- En **Equipo**, selecciona una operación y arrastra la barra para revisar sus poses. Si intervienes durante un montaje automático, el visor respeta la cámara manual al terminar.
- El garaje 3D del juego carga el mismo escenario al pulsar **Personalizar**. La vista 2D utiliza las miniaturas.

## Cámara de cine

En **Personalizar**, pulsa **Cine**. En **Garaje** las siete cámaras recorren el coche aparcado y puedes cambiar la luz de la nave. En **Pista día** y **Pista noche**, el coche recorre una vuelta de 512 m en 22,8 s. La dirección, las ruedas, los frenos y la carrocería siguen el trazado. Se conserva el coche que estás probando, incluso si aún no has comprado las piezas.

- Cambia entre día y noche en pista para ver el mismo instante con otra iluminación. La selección se recuerda en este navegador.
- Toca el rótulo o el escudo para elegir escudería, emblema y visibilidad. El nombre del piloto viene del perfil local. Si no hay perfil, puedes escribir un alias para Cine. El rótulo se guarda aparte de la partida.
- Toca la imagen para ocultar o recuperar los controles. Pausa, salta de plano o pulsa la cruz para salir. Arrastrar sobre el coche devuelve el control manual. En teclado usa espacio, flecha derecha y Escape.
- En pista se desenfoca el entorno con el movimiento. Pulsa la nota musical para añadir el corte de *Golden Apex* al motor, los neumáticos, el viento y los pasos junto a los muros. La mezcla de pista sigue la cámara, las revoluciones, el motor, el turbo y el escape. El garaje se graba en silencio.
- En **Guardar**, elige una foto del plano actual o una vuelta completa en vídeo. En pista se incluye la mezcla con o sin música según la selección. Si el dispositivo no admite capturar sonido junto a la imagen, puedes guardar una foto. La grabación empieza en el primer plano y respeta la visibilidad del rótulo. Mantén el visor abierto y la orientación fija hasta poder revisar la toma y descargarla. Se ofrece MP4 o WebM según el navegador. Sin captura de vídeo sigue disponible la foto.

En el visor, usa `?vista=cine&ubicacion=noche`, `?vista=cine&ubicacion=dia` o `?vista=cine&ubicacion=garaje&ambiente=noche` para elegir la entrada. Con la reducción de movimiento del sistema, pulsa **Cine** para iniciar la secuencia.

## Acabado anime

El visor y el garaje arrancan con **Sombreado anime** y **Rim light anime** activos. En **Estudio → Luces → Anime** puedes regularlos por separado. Los ajustes guardados conservan su selección. Los enlaces admiten `estilo=anime`, `estilo=cel`, `estilo=rim` y `estilo=normal`. Al probar el coche en Sáhara se conservan los dos interruptores. En carrera, el borde usa las normales de la carrocería para evitar una segunda pasada de escena.

Al confirmar una instalación, el destello sigue el instante del montaje. Los kits completos, las carrocerías, las luces y el repintado usan un barrido de 0,83 s. Las piezas individuales restantes usan un reflejo más corto. En **Equipo → Carrocería** puedes arrastrar el tiempo entre 2,93 y 3,76 s para inspeccionarlo. El botón **Omitir** y el movimiento reducido completan la compra sin dejar brillo residual.

## Escenario

`hangar.js` comparte una nave de 20 × 20 m con `src/garage.js`. Los cuatro muros, los lucernarios y el suelo están fijos. La mesa y los carros móviles más cercanos salen del dibujo cuando estorban a una cámara baja. Mantén los objetos de servicio alejados del centro y sus sombras locales en el mismo grupo. La textura del suelo simula la luz del portón. Los ventanales transparentes dan al escenario de `foothills.js`. La explanada, la barandilla, los pinos, el pueblo y las laderas tienen profundidad. La iluminación nocturna combina una luz local en la isla, iluminación calculada sobre los bancos de herramientas y reflejos simulados.

En **Estudio → Luces → Taller**, regula **Desenfoque del entorno** y **Polvo en los haces** de 0 a 100. Los valores iniciales son 64 y 68. Para comparar puedes abrir `?vista=nave&ambiente=noche&enfoque=0&polvo=0`. La luz y las partículas siguen las ópticas, incluidos los faros escamoteables. El modo de movimiento reducido detiene la deriva del polvo.

`bay-optics.js` renderiza la nave con profundidad y reutiliza el resultado mientras no cambien la cámara, el ambiente ni las poses de fondo. El desenfoque crece con la distancia al coche. El equipo de montaje, los contornos anime y la carrocería conservan la resolución del visor. La cámara cenital oculta las cerchas al cruzar la cota del techo.

## Vista trasera

Abre `?car=apex&vista=trasera&ambiente=noche` y pulsa el freno entre la cámara y el zoom. La prueba dura un segundo. Cambia de coche con las miniaturas para mantener el encuadre. En **Estudio** puedes dejar encendido el interruptor **Frenos** y girar libremente la cámara.

La guía de posición, el reflector y las tres zonas de frenada se modelan en `cars.js`. Los materiales **Pilotos** y **FrenoAlto** comparten la señal de frenada. **Posición** mantiene encendida la firma luminosa de cada coche. El halo en tiempo real sigue los vértices de las lentes cuando se abolla la carrocería. Las copias GLB y Blender incluyen la geometría y materiales. Los halos y las manchas de luz del suelo se calculan en el juego.

## Vehículos

El catálogo visual usa cuatro chasis. Evo Rally usa `apex`, Orbite HF usa `stratos`, Cobra 427 usa `velo` y Badlands R usa `raptor`. La partida inicial de la camioneta se guarda con la clave `coda`. Las 50 copias mantienen la clave, los tiempos, las cartas y las prestaciones de la partida. Conserva el orden de `src/catalog-slot.js` al añadir modelos. Cada chasis combina diez diseños de competición y diez ilustrados, además del acabado de serie.

Para incorporar un coche añade su definición y geometría en `cars.js`, libreas en `liveries.js` y los anclajes de piezas en `fitment.js`, `parts.js` y `power.js`. Comprueba el centro y radio de las cuatro ruedas, el giro delantero, el escape y la matrícula. Excluye el repuesto de la rotación. Revisa la miniatura del garaje, la cenital y la máscara de color de cada acabado. El fichero `src/config.js` conserva las reglas físicas de las partidas existentes.

## Equipo

`src/team-character.js` construye el esqueleto de 51 huesos y aplica los tres tonos de la librea. Las animaciones de base del piloto y del mecánico se exportan con `export-team.js` a GLB y se importan con `team-blender.py`. El color se guarda por vértice. Los UV se solapan y habría que desplegarlos antes de hornear texturas únicas. La raíz Hips está a la altura de la pelvis para las animaciones en el sitio.

Las 15 intervenciones completas se ejecutan en `src/team-service.js` con anclajes del vehículo, herramientas, poses, partículas e iluminación. No están horneadas en el GLB individual. Prueba `?panel=team&act=tool&skin=12` y `?panel=team&act=exhaust&exhaust=2`.

Ejecuta `node --test tests/team-workshop.test.js tests/wheel-motion.test.js studio/p2/*.test.mjs` y `node studio/atlas/assemble.mjs` para comprobar y empaquetar el visor.
