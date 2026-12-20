# Sonidos de impacto de Pocket Racing League

El banco combina siete grabaciones de Freesound publicadas con [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Cada enlace lleva a la ficha del autor. Las entradas usadas para el montaje son las preescuchas MP3 de alta calidad.

- [craigsmith · 675475](https://freesound.org/people/craigsmith/sounds/675475/) — deformación y fricción de la chapa.
- [SamsterBirdies · 587442](https://freesound.org/people/SamsterBirdies/sounds/587442/) — panel de chapa.
- [SamsterBirdies · 581596](https://freesound.org/people/SamsterBirdies/sounds/581596/) — caída del metal en el hormigón.
- [EchoCinematics · 133978](https://freesound.org/people/EchoCinematics/sounds/133978/) — rotura y rebote de plástico.
- [egomassive · 536763](https://freesound.org/people/egomassive/sounds/536763/) — cristales.
- [dslrguide · 321482](https://freesound.org/people/dslrguide/sounds/321482/) — golpe grave de metal.
- [squareal · 237375](https://freesound.org/people/squareal/sounds/237375/) — choque de coche y restos.

El script `lab/foley.py` recorta, filtra, afina y mezcla las tomas antes de separar los 13 cortes con 30 ms de silencio. El archivo de juego es `public/audio/magnific-v2/accident-foley.wav`, PCM mono de 24 kHz y 16 bits, 304 076 bytes. El mapa de tiempos está en `src/crash-cuts.js`. Ambos se generan juntos. SHA-256 del WAV `5a01dbb0089f2afd1fda2f98b2fd1c9b7ec9d08938bca3e697be862415b48170`.
