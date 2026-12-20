# Rodadura y suspensión

Los recortes guardados en `takes/` proceden de las preescuchas públicas de Freesound indicadas a continuación, bajo [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Se mezclan grabaciones de vehículos y texturas de los materiales.

- Rodadura sobre asfalto y baches de [orlandorizo · 591079](https://freesound.org/people/orlandorizo/sounds/591079/)
- Rueda delantera sobre grava y tierra de [felix.blume · 685231](https://freesound.org/people/felix.blume/sounds/685231/)
- Neumático sobre piedra suelta de [mhad · 390798](https://freesound.org/people/mhad/sounds/390798/)
- Agua y asfalto mojado de [TRP · 616807](https://freesound.org/people/TRP/sounds/616807/)
- Pisada en barro de [Breviceps · 447928](https://freesound.org/people/Breviceps/sounds/447928/)
- Neumático sobre nieve de [kyles · 450715](https://freesound.org/people/kyles/sounds/450715/)
- Fricción en hielo de [Rehanjo · 593623](https://freesound.org/people/Rehanjo/sounds/593623/)
- Arena en movimiento de [nicoproson · 627070](https://freesound.org/people/nicoproson/sounds/627070/)
- Ruedas sobre un puente de madera de [Bruno_Garcez · 243762](https://freesound.org/people/Bruno_Garcez/sounds/243762/)
- Traqueteo en cabina de [buddhafish · 327718](https://freesound.org/people/buddhafish/sounds/327718/)
- Suspensión de coche de [nmscher · 86234](https://freesound.org/people/nmscher/sounds/86234/)

`lab/takes.py` documenta los intervalos de origen. Desde la carpeta de fuentes, `python3 lab/road_foley.py` regenera simultáneamente `public/audio/magnific-v2/road-foley.wav` y `src/road-cuts.js` a partir de los FLAC editados. Entorno de edición con NumPy 2.5.5, SciPy 1.18.1 y SoundFile 0.14.0. El PCM de juego es mono a 20 kHz, 1 093 604 bytes. SHA-256 `1eb7f148de01683c5e253750371fcc3418be5568cb89f633b495f202fbb481e5`.

La primera vuelta de prueba alterna superficies a 79 km/h. A partir del segundo 16 se oyen dos tramos del piloto de pruebas en el Palmeral del Sáhara, con las cuatro ruedas registradas a 120 Hz. El puente empieza en 17,92 s. Las ruedas pierden contacto en 23,23 s y vuelven a tocar el suelo en 23,73 s.
