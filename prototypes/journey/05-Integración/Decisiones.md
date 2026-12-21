# Revisión de diseño de Pocket Racing League

> **Prioridad actual de conducción** · [Prueba del Sáhara y resultados de la rama jugable](../04-Conducción/Referencia.md). Este documento conserva los ensayos y propuestas anteriores.

[Plan y demostraciones](../index.html) · [Trabajo por responsable](../Plan.md) · [Banco de conducción](../04-Conducción/Rendimiento.html)

Se tomó como referencia el árbol del juego de c21ea04. El ensayo abarca 100 modelos y 23 tramos de rally. Son propuestas locales con resultados simulados. La física candidata, el taller y los nuevos premios se prueban por separado. No se han publicado ni migrado partidas.

## Decisiones que merece la pena validar antes de integrar

1. **Brasil.** Con el Silver S15 en Río de barro, alcanzar 50 km/h lleva 7,05 s, frente a 2,26 s en el oasis. Cambiar solo el límite baja el tiempo de Brasil a 6,89 s. El primer ajuste a probar es la tracción longitudinal a baja velocidad. [Pruebas y método](../04-Conducción/Banco.md).
2. **Colección.** Desbloquear al completar el número de cartas. Solo motor, transmisión y turbo piden cartas además de CR. Las demás piezas funcionales cuestan CR y los acabados se pagan con gemas. La demanda de cartas de mejora pasa de 22.712 a 5.556. El objetivo del 40–60 % necesita una medida común de potencial y una prueba de tiempos con rivales de referencia. [Propuesta de taller](../02-Garaje/Garaje.md).
3. **Ritmo.** Una tanda diaria otorga un sobre al completarla. Con racha de un año y una tanda diaria se emitirían 4.222 cartas antes de tener en cuenta los modelos elegibles. Si el catálogo permanece en Club hay riesgo de acumular sobres que aún no se pueden abrir. Verificar el volumen de cartas por zona y el destino de los duplicados. [Escenarios](../03-Campaña/Racha.md) y [tiempos de la primera semana](Siete-dias.csv).
4. **Pase.** El recorrido actual se completa con 30 carreras en una temporada de 28 días. Quien haga tres tandas diarias puede alcanzar la meta el cuarto día solo con diarias. Probaría objetivos opcionales de dominio después del coche y mediría el día de finalización antes de cambiar umbrales. [Valor y condiciones](../14-Pase/Pase.md).
5. **Campaña y perfil.** Mantener un único rango asociado a XP. La habilidad competitiva queda pendiente. Cada plaza, copa o torneo, tiene su propia cuota y clasificación. El coste de entrada y la recompensa de victoria deben leerse juntos. [Comparativa de navegación](../11-Carrera/Carrera.md).

El siguiente paso de integración sería conectar el guardado a los recibos, el motor de carrera a los resultados y el taller a los modelos reales. Para validar la experiencia hacen falta sesiones en móvil físico y datos de retorno. Ni las simulaciones ni las pruebas automatizadas estiman por sí mismas la retención.
