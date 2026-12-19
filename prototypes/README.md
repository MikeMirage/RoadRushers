# Prototipos de Pocket Racing League

[Ver el último diseño de Rally nocturno](rally-nocturno/PRL-Rally-caja-grande.jpg) · [Comparar los dos tamaños de caja](rally-nocturno/PRL-Caja-antes-y-ahora.jpg) · [Jugar a la versión principal](https://mikemirage.github.io/RoadRushers/)

![Inicio, premio y entrega del Borough Cooper](rally-nocturno/PRL-Rally-caja-grande.jpg)

## Probar la entrega de un coche

Las maquetas verticales simulan la carrera para probar el paso de ocho a diez cartas, abrir el premio y equipar el coche. Los datos de prueba se reinician al recargar. El progreso del juego se guarda por separado.

En la raíz del repositorio, con Node.js 24 y npm, ejecuta los siguientes comandos.

```sh
cd prototypes/rally-nocturno/preview
npm ci
npm run dev -- --host 127.0.0.1 --port 5206 --strictPort
```

- [Inicio](http://127.0.0.1:5206/) permite seguir todo el recorrido.
- [Abrir el premio](http://127.0.0.1:5206/?paso=premio) lleva directamente a la caja grande. [Comparar con la anterior](http://127.0.0.1:5206/?paso=premio&caja=anterior).
- [Ver las tres pantallas juntas](http://127.0.0.1:5206/lamina.html).

Para probar [Dirección B](direccion-b/preview/design-qa.md), sigue los mismos pasos desde `prototypes/direccion-b/preview` con el puerto `5204`. Para generar una copia HTML que se pueda abrir sin servidor, ejecuta lo siguiente en la carpeta `preview` de cualquiera de las dos maquetas. Necesitarás Python 3.

```sh
npm run build
npm run test:sites
python3 ../exportar.py
```

El archivo se crea un nivel por encima de `preview`, junto a `exportar.py`.

## Material de diseño y desarrollo

| Recurso | Contenido |
| --- | --- |
| [Recorrido hasta Bosque](recorrido/README.md) | Prueba vertical de C16 con capturas, fricciones y propuestas de progresión. |
| [Estudio de premios](movimiento/ESTUDIO.html) | Abre el HTML descargado en el navegador para ver la copa, los créditos y el regalo diario. |
| [Rally nocturno](rally-nocturno/preview/design-qa.md) | Referencias visuales y cambios de encuadre. |
| [Conceptos iniciales](conceptos/nano-banana/) y [Dirección C](conceptos/direccion-c/) | Láminas estáticas para comparar color, fondos e iconos. |
| [Borrador C17](c17/README.md) | Cambios experimentales de coches, pistas, efectos y progresión. Incluye la primera propuesta visual descartada. |
| [Simulador de economía](../docs/economy/simulate.mjs) | Modelo de prueba de los saldos de liga. Se ejecuta con `node docs/economy/simulate.mjs` desde la raíz. |
| [Prototipo Android original](../android-prototype/) | Visor WebView de depuración con herramientas locales. Los proyectos móviles actuales están en [mobile](../mobile/README.md). |

La compilación pública de GitHub Pages usa el juego de la raíz. Estas maquetas y ensayos quedan fuera de esa compilación.
