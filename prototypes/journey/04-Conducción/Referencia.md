# Conducción · La referencia es el Sáhara

[Comparar los 100 modelos](Comparar.html) · [Inventario de reglas externas](Reglas.md) · [Mediciones por coche](Comparativa.csv) · [Código medido](https://github.com/MikeMirage/RoadRushers/commit/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69) · [Pruebas de regresión](https://github.com/MikeMirage/RoadRushers/blob/1664cda7580c471ff2f57f8e2d7c78e3d6c11d69/tests/rally-sahara-grip.test.js)

En las tres salidas de Brasil, los 100 modelos igualaron al oasis con el mismo clima en los cuatro valores registrados. Se compararon el 0–50 km/h redondeado a milésimas, la velocidad a los tres segundos redondeada a centésimas, el agarre de salida y la velocidad objetivo. **300 de 300 comparaciones coinciden**. La curva y la velocidad máxima alcanzada en un tramo completo aún dependen de su trazado.

| Coche de serie · Río de barro | 0–50 antes | 0–50 ahora | Velocidad a 3 s antes | Velocidad a 3 s ahora | Punta antes | Punta ahora |
|---|---:|---:|---:|---:|---:|---:|
| Silver S15 | 7,050 s | 2,263 s | 22,16 | 63,73 | 103,48 | 121,90 |
| Borough K | 7,290 s | 2,750 s | 21,97 | 53,70 | 97,18 | 108,42 |
| Evo Rally | 2,838 s | 1,772 s | 52,51 | 77,24 | 114,40 | 126,23 |

Las velocidades son km/h. Un mismo parámetro de suelo conserva las diferencias de potencia y tracción entre modelos. El S15 en el oasis conserva sus 2,263 s. El S15 en Fiordo de invierno con cielo despejado conserva 3,286 s. En el enlace de práctica el fiordo puede añadir nieve atmosférica.

## Qué ha cambiado

En los tramos mixtos de Brasil, Suecia e Islandia, la tierra, la grava y el barro usan el agarre y la velocidad objetivo de la calzada del Sáhara. La física del Sáhara usa los valores de asfalto con clasificación de terreno suelto para los neumáticos. Los materiales y las salpicaduras continúan representando el destino. Se evita aplicar por segunda vez el freno regional de barro, agua y charcos sobre el nuevo contacto. La IA calcula sus distancias de frenada con esta misma referencia.

Las condiciones globales de lluvia, la nieve, el hielo, el asfalto ordinario, las pendientes, los contactos, los rescates y el daño se mantienen. El antiguo estudio de Reunión permanece fuera del cambio. Los fantasmas, las marcas de vuelta por configuración y sus categorías se separan de los anteriores en las rutas afectadas. No se han borrado progresos ni se han retocado los objetivos de las pruebas.

## Qué implica para la dificultad

Con el piloto de prueba Club, la vuelta del Silver S15 en Río de barro baja de 74,142 s a 47,545 s. De la selva al mar pasa de 181,625 s a 138,867 s. Velo de agua pasa de 138,017 s a 94,683 s con tiempo despejado. Son tiempos de un piloto automático que también adapta la frenada. Los objetivos y medallas de esos tramos merecen una revisión tras validar el tacto en teléfono.

**Prueba de sensaciones.** Repetir Vuelta al oasis, Río de barro y Fiordo de invierno con el mismo coche de serie. Comparar la salida desde parado, la recuperación al soltar el freno y la posibilidad de corregir una curva. Repetir con el segundo coche inicial. Probar después una transición de seco a grava en una prueba mixta y la lluvia de Velo de agua. Separar el efecto del cambio de cámara o climatología.

## Método y reproducción

La tabla se generó con el motor de rally del juego a 120 Hz, una salida sin giro a fondo y una segunda pasada independiente con piloto Club sin tráfico. Las 800 salidas cubren 100 coches y ocho trazados. Las 24 pasadas completas cubren tres coches y los mismos ocho trazados. Todas llegaron a meta sin penalización. Las columnas de vuelta se dejan vacías cuando se midió solo la salida. El ajuste posterior de Reunión no modifica ninguno de estos ocho trazados.

La [referencia anterior](Banco.md) y el [panel de 6.293 casos](Rendimiento.html) conservan el diagnóstico histórico. La hipótesis de tracción parcial del panel es anterior a la decisión de copiar el Sáhara. Para regenerar los resultados con ambas ramas disponibles, usar la raíz del juego con las dependencias instaladas como directorio de trabajo y apuntar al script de la copia de prototipos.

```sh
node "$CARPETA_PROTOTIPOS/journey/04-Conducción/Ensayo/sahara.mjs"
node "$CARPETA_PROTOTIPOS/journey/04-Conducción/Ensayo/comparar.mjs"
```

El ensayo escribe Comparativa.csv junto al panel. Las mediciones no estiman preferencias de conducción o retención de usuarios.
