# Pocket Racing League · Intros _02

En index.html, Carrera 3D es el montaje principal. El comparador reveal_02.html ofrece la misma animación con dos mezclas y conserva la versión original. El comparador del ZIP se llama index.html.

## Vídeos y música

- PRL-Carrera_02 dura 7,04 s. La música es Vroom Swosh Climax.
- PRL-Carrera_02-Coastal dura 7,04 s. El vídeo es el mismo, con Coastal Velocity.
- PRL-Kling_02 dura 5,76 s. El plano de Kling 4.5 Preview parte de 480p a 24 fps. La composición final lleva el logotipo vectorial aprobado y sonido nuevo a 1080 × 1920 y 50 fps.
- PRL-Bandera_02 dura 4,80 s. La bandera usa malla 3D y la música Coastal Velocity.
- PRL-Carrera dura 9,60 s y es el original aprobado.
- PRL-Cierre contiene únicamente el tramo del original entre 7,20 y 9,60 s. Los 120 fotogramas AVC y la pista AAC proceden del MP4 original, sin recodificación. El montaje se incorpora al mismo archivo que la vuelta en el grabador de Cine. El vídeo se adapta a la resolución y cadencia de la grabación del usuario.

Las pistas de música originales se han conservado fuera del paquete. La carpeta Pistas del ZIP contiene los cortes de voz, música y efectos antes de la masterización. Los WAV que acompañan a cada MP4 son las mezclas finales.

## Tomas de Magnific

[Vídeo Kling](https://www.magnific.com/app/creation/ksv8BCf16B?utm_source=mcp&utm_medium=ai_connector) · [Voz](https://www.magnific.com/app/creation/lJFfv1Bgv9?utm_source=mcp&utm_medium=ai_connector) · [Motor](https://www.magnific.com/app/creation/xSCmIHujfW?utm_source=mcp&utm_medium=ai_connector) · [Pasada](https://www.magnific.com/app/creation/rgft8brxtc?utm_source=mcp&utm_medium=ai_connector) · [Tela](https://www.magnific.com/app/creation/vQMWnmga47?utm_source=mcp&utm_medium=ai_connector)

## Reconstrucción con los archivos de producción

Los scripts usan las dependencias del repositorio y el navegador Chrome, localizado con CHROME_PATH en otras plataformas. Desde la raíz del proyecto define PRL_MUSIC con la carpeta local que contiene los dos M4A. PRL_CACHE permite cambiar el destino de los intermedios. El corte de Cine se obtiene del original con `node studio/identity/cierre.mjs`. Las instrucciones para regenerar las versiones largas son las siguientes.

```sh
for toma in carrera bandera kling
do
  node studio/identity/render-02.mjs "$toma"
done
for mezcla in carrera coastal bandera kling
do
  node studio/identity/audio-02.mjs "$mezcla"
  node studio/identity/mp4-02.mjs "$mezcla"
done
node studio/identity/revisar-02.mjs
node studio/identity/build.mjs
```
