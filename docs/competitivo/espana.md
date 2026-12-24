# España · Cobertura municipal de Illes Balears

[spainAt](../../web/daily/spain.js) resuelve en memoria los 67 municipios y 384 núcleos del extracto de Illes Balears. Incluye Mallorca, Menorca, Eivissa y Formentera. Esta entrega limita el tamaño del paquete al archipiélago. La España peninsular, Canarias, Ceuta y Melilla quedan fuera de esta capa municipal.

## Contrato de integración

La función síncrona recibe longitud y latitud en grados y precisión en metros mediante `spainAt({longitude, latitude, accuracy})`. Devuelve `zones` y `labels`. No solicita permiso, no consulta servicios externos y no conserva las coordenadas del dispositivo. Su caché solo guarda vértices del mapa público. Para impedir que una descarga revele el municipio, cargar el mismo módulo para todos antes de leer la ubicación.

| Nivel | Identificador de ejemplo | Nombre |
| --- | --- | --- |
| continent | EU | Europa |
| eu | EU | Unión Europea |
| country | ES | España |
| region | [R348981](https://www.openstreetmap.org/relation/348981) | Illes Balears |
| city · municipio | [R347644](https://www.openstreetmap.org/relation/347644) | Pollença |
| town · núcleo | [N142778723](https://www.openstreetmap.org/node/142778723) | Port de Pollença |

El centro de Pollença pertenece al mismo municipio y usa [N30417672](https://www.openstreetmap.org/node/30417672). En Palma el nombre del municipio y el del núcleo coinciden y sus identificadores son diferentes. El identificador de calle procede del [piloto del Port](geodatos.md). Al combinar capas, comprobar que el núcleo de la calle corresponde al municipio elegido y omitir los niveles no confirmados. Ante una lectura inválida o fuera de cobertura se devuelven dos mapas vacíos.

## Procedencia y tamaño

**[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**. [Base adaptada spain.json](../../web/daily/spain.json) bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Mantener la atribución visible y ofrecer acceso a la base adaptada al distribuirla. Se usó el [extracto público de Geofabrik para Illes Balears](https://download.geofabrik.de/europe/spain/islas-baleares/) con datos del 22 de diciembre de 2026 a las 21 h 21 UTC. La URL de descarga de la última versión cambia de contenido con el tiempo.

| Medición aislada | Bytes | Bytes con gzip nivel 9 |
| --- | ---: | ---: |
| Datos JSON | 139 344 | 94 789 |
| Módulo con datos en Vite 8.3.5, modo biblioteca ES | 164 420 | 97 054 |

El tamaño del juego completo depende del empaquetado. El PBF y las herramientas de preparación quedan fuera del proyecto.

## Cómo se preparó y cómo se resuelve

1. Osmium reconstruyó las relaciones administrativas de nivel 4 y 8. Se asociaron por contención en los polígonos originales los nodos con nombre y etiqueta de ciudad, villa, pueblo o aldea. Los 384 tenían un único municipio.
2. Shapely simplificó cada contorno con conservación de topología, tolerancia de 0,00017 grados en municipio y 0,00036 en comunidad. Se omitieron islotes de hasta 0,000001 grados cuadrados. El conjunto no tenía anillos interiores. Una ampliación que incluya enclaves debe distinguir los huecos antes de reutilizar este lector.
3. Cada relación guarda su código, nombre y anillos. Cada anillo incluye oeste, sur, este y norte, seguidos de una cadena de diferencias con signo en grupos de cinco bits, primero longitud y luego latitud. Las unidades son cienmilésimas de grado. Cada núcleo guarda código, nombre, longitud, latitud y radio en metros.
4. El lector comprueba contención y distancia al borde con un margen igual a la precisión más 23 m en municipio. Si no puede decidir el municipio, prueba la comunidad con la precisión más 45 m. En la costa esto puede omitir niveles incluso en tierra firme.
5. Dentro del municipio, el núcleo más cercano se admite con precisión de hasta 100 m si distancia y precisión sumadas caben en su radio y la ventaja sobre el segundo supera el doble de la precisión más 4 m. Los radios de 1 200, 700, 450 y 200 m para ciudad, villa, pueblo y aldea son aproximaciones. Los nodos OSM no delimitan el casco urbano ni permiten verificar residencia.

## Pruebas

Ejecutar `node --test tests/daily-spain.test.js tests/daily-geo.test.js`. Los 11 casos pasaron. Con precisión simulada de 5 m en los 384 puntos, 379 devolvieron municipio y núcleo correctos, cinco omitieron el municipio y ninguno cambió de municipio. Esta comparación verifica coherencia interna tras la simplificación. Quedan pendientes mediciones de campo con teléfonos y posiciones alejadas de los puntos centrales.
