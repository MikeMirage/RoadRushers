# Quién lleva cada parte de PRL

PRL-BRAIN es el punto de entrada. Mantiene la visión de conjunto, decide quién ejecuta cada parte y comprueba el resultado en el juego. La asignación depende de la experiencia demostrada en entregas recientes. Si el usuario elige otra sesión para un trabajo concreto, se respeta su elección.

## Especialidades

| Si la petición trata de… | Responsable habitual | Experiencia que conviene aprovechar |
| --- | --- | --- |
| Conducción, físicas, accidentes, rivales, salidas, metas, fantasmas y reglas de carrera | PRL-BRAIN | Simulación, colisiones y tiempos, repeticiones, pruebas de eventos y conexión entre sistemas. |
| Interfaz, navegación, gestos, tutorial, cartas, HUD, cámaras de conducción y minimapa | PRL-UI | Experiencia móvil vertical, iOS, pausa, opciones, legibilidad y accesos de Developer. |
| Modelos, acabados, interiores, piezas, mecánicos, mejoras y prestaciones | PRL · TUNING | Taller del Silver, PRL-ART, reglajes, nitro, compatibilidad del catálogo y visualización del montaje. |
| Biomas, arquitectura, costa, iluminación, materiales, partículas y sonido físico | PRL · ENVIROS | Pollença, Es Colomer, faro, huellas por superficie y reflejos en mojado. También conoce la construcción de vehículos, la transmisión y el audio de motor y taller. |
| Desbloqueos, progresión, premios, precios y balance | PRL · Lead ECONOMY | Reglas de cartas, ligas, ritmo de adquisición y simulación de costes. UI presenta y TUNING aplica las piezas. |
| Circuitos de referencia, trazado, escala, boxes y edición Pro | PRL · Circuitos reales 1:1 | GP Pocket, Lombardia Veloce y diferencias entre la compilación web y la móvil. |
| Cine dentro del juego y experimentos interactivos | PRL · LAB | Pollença Chill, rutas de cámara, montaje reproducible, audio y exportación MP4. El módulo AR fue retirado. |
| Tráilers, tomas promocionales y montaje fuera del juego | PRL · VIDEOGRAPHER | Planificación de tomas, montaje musical y vídeos de progreso. Las tomas personales quedan fuera del repositorio. |

Para shaders, sombras, LOD, instancias o rendimiento, recurrir al perfil de arte técnico disponible junto al dueño de la escena. Medir el mismo plano antes y después. Los hilos históricos del editor, audio, controles, optimización, modelos, versiones y empaquetado sirven como consulta. La versión vigente se determina por el código, las pruebas y las decisiones más recientes del usuario.

## Cómo se coordina una petición

1. PRL-BRAIN concreta el resultado observable, identifica la base y elige una sesión responsable. Si afecta a varias áreas, separa los cambios por archivo o por función y deja claro quién integra.
2. La sesión recibe el objetivo, el contexto imprescindible y cómo probarlo. Trabaja sobre una copia aislada si hay ediciones simultáneas. Devuelve una rama, un commit o un diferencial y las limitaciones conocidas.
3. PRL-BRAIN comprueba la entrega contra el estado actual. Revisa especialmente los cruces en `src/main.js`, las huellas móviles y el parche de circuitos Pro. Prueba la experiencia completa y actualiza el [informe de continuidad](INFORME-CLOUD.md) cuando cambie el estado compartido.
4. Si el usuario ha pedido subir el trabajo, una sola sesión coordina la publicación y distingue rama subida, integración en `main` y Pages verificado. La respuesta al usuario incluye el acceso y cualquier pendiente real.

En Cloud, si una sesión del Mac no está disponible, usa el informe, la rama y las pruebas para continuar con la especialidad equivalente. Conserva el trabajo local que ya haya en la sesión. El acceso a los hilos depende del entorno y de los permisos de la cuenta.

## Ejemplos de reparto

- **Reaparición tras un vuelco.** PRL-BRAIN resuelve el tiempo y los contactos por pareja. UI revisa el aviso y el movimiento reducido. ENVIROS comprueba los efectos de la superficie.
- **Reto por QR con recompensa.** PRL-BRAIN se ocupa del enlace, el modo y la validación del resultado. UI prepara la invitación y ECONOMY define el crédito y la protección frente a duplicados. El prototipo actual solo comparte la salida y el objetivo escrito.
- **Un coche nuevo para un tráiler.** TUNING prepara el vehículo y valida sus anclajes. ENVIROS aporta materiales y sonido. LAB graba desde el juego y VIDEOGRAPHER monta la pieza.

## Identidad de portada

Usar studio/identity/PRL-Oficial.svg sobre blanco para la firma completa y P-Oficial.svg para iconos. Ambos comparten el degradado diagonal de 130 grados.
