# Taller de vehículos · Pocket Racing League

[Abrir los cuatro modelos en paralelo](../../../artifacts/taller-vehiculos/index.html) · [Lámina de fábrica](../../../artifacts/taller-vehiculos/referencia.jpg) · [Los doce bocetos](../../../artifacts/taller-vehiculos/coleccion.jpg) · [Ficha y comprobaciones](FICHA.md)

## Los cuatro patrones jugables

El selector cambia la cámara de los cuatro coches a la vez. Una foto abre la toma a tamaño completo. **Taller 3D** abre el modelo con el render del juego. **Conducir** aparece en la vista móvil.

| Modelo visual | Qué tomar como referencia |
|---|---|
| Evo Rally · apex | Altura de berlina, ópticas integradas, relámpagos azules y amarillos y continuidad entre techo y capó. |
| Orbite HF · stratos | Cuña corta, parabrisas envolvente, retráctiles y franjas que se reconocen desde arriba. |
| Cobra 427 · velo | Aletas altas, morro largo, cabina abierta, doble banda y escapes laterales. Revisar especialmente los bajos bajo el habitáculo. |
| Badlands R · raptor | Ruedas altas, recorrido de suspensión, barra de focos y repuesto. Su plaza inicial es coda. |

Hay 16 vistas por coche. Incluyen garaje, chapa, luces, frenos, bajos, suspensión, dos familias de pintura, Cine y una captura en Sáhara B. Las capturas salen de los visores P2 y Atlas. Los bocetos están identificados aparte.

## Colección de Nano Banana

[Archivo de la colección](../../../artifacts/production-week/iteration-21-northstar/coleccion.html) · [Fichas visuales en el comparador](../../../artifacts/taller-vehiculos/index.html?conceptos=1)

| Lámina | Diseños recuperados | Lectura de la colección |
|---|---|---|
| P1 · Ligera | Borough Cooper, Käfer 63, Truck Classic, Hachiro 86 | Compacto de rally, clásico de techo redondo, pickup de caja abierta y cupé de derrape. |
| P2 · Sport | Evo Rally, Orbite HF, Cobra 427, Badlands R | Cuatro patrones 3D de esta revisión. |
| P3 · Alta | Rosso 40, Enduro 40, Stingray GT, Volt N | Superdeportivo de los ochenta, resistencia clásica, gran turismo americano y eléctrico. |

La clasificación de estas láminas es artística. La clase jugable la determina vehicle-regulations.js. El archivo coda.jpg de Truck Classic comparte nombre con la plaza inicial de Badlands R. Reservar otra plaza para ese diseño cuando llegue al taller.

**Primera elección de Miquel** · [Stingray GT amarillo, basado en el C7](../../../artifacts/stingray-gt/index.html). Integrado en la plaza c7-sport con la segunda revisión de ópticas. De los doce bocetos hay cinco coches jugables y siete diseños pendientes de modelo propio en esta línea.

**En el taller** · [Silvia S15 Spec-R](../../../artifacts/silvia-s15/index.html) de calle en blanco perla, con llantas bronce y alerón bajo.

**Siguientes ideas de Miquel** · Porsche 911 Carrera para un perfil europeo de techo curvo y BMW Serie 4 para turismos. Ninguno aparece como tal en estas doce láminas. El Hachiro 86 es otra silueta japonesa y el Neun Turbo del catálogo antiguo toma como referencia el 930. El C7 conserva c7-sport y el Corvette clásico mantiene stingray. Para diversificar la parrilla también quedan por diseñar un buggy de ruedas expuestas y un camión de carreras de cabina alta. Las generaciones y el orden quedan abiertos.

## Repetir la revisión

Desde una copia completa de RoadRushers con sus dependencias, Playwright en prototypes/rally-nocturno/preview y Chrome con WebGL 2, ejecutar lo siguiente.

```sh
node studio/p2/referencias/generar.mjs
```

El proceso compila los dos visores portátiles, captura el motor y decodifica 336 WebP de los cuatro modelos. Busca los originales en artifacts/production-week/iteration-21-northstar/coches. Si faltan los bocetos puede producir la comparativa 3D igualmente. Como primer argumento se admite otra carpeta con Playwright instalado. La opción --lamina recompone las hojas a partir de las capturas existentes.

Tras aplicar el [paquete del C7](../../vehiculos/stingray-gt/README.md), usar --c7 para generar su galería aparte. Las dos tomas de antes/ conservan la geometría inicial para comparar ópticas con la revisión de Miquel.
