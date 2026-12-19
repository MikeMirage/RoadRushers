# Pocket Racing League para iOS y Android

Este directorio contiene los proyectos nativos y sus propias dependencias de Capacitor. Los dos proyectos comparten el código web de la raíz. Requieren Node 24 y el entorno de desarrollo para la plataforma elegida.

## Primera compilación

Desde la raíz del repositorio instala ambas listas de dependencias.

```sh
npm ci
npm ci --prefix mobile
```

Para iOS, ejecuta en un Mac con Xcode.

```sh
npm run sync:ios --prefix mobile
npm run open:ios --prefix mobile
```

Selecciona un simulador o elige un equipo de desarrollo en Signing & Capabilities y un iPhone conectado. Para Android, instala Android Studio, el SDK y JDK 21 y ejecuta estos comandos.

```sh
npm run sync:android --prefix mobile
npm run open:android --prefix mobile
```

Cada sincronización empaqueta la web, copia los archivos al contenedor y comprueba sus huellas. Repítela cuando cambies el juego. El empaquetado mantiene una [lista de fuentes revisadas](../scripts/mobile-runtime-contract-pins.json). Si modificas una de ellas, revisa sus dependencias de recursos antes de actualizar las huellas. Para iterar en el navegador usa `npm run dev` en la raíz.

La identidad de la aplicación es de desarrollo. El repositorio excluye certificados, claves y perfiles de distribución. [Volver a la guía de juego](../README.md).
