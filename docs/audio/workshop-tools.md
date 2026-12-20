# Workshop tools

The garage plays the fitting sounds only while the mechanics are working. Previewing an option is silent. Returning to an owned part uses the same animation as the first installation. Glass tint and opacity remain instant. A full build plays one wheel change. The wash keeps its own recordings.

`src/team-service.js` supplies the job, service time and the moment the new part seats. The normal crew use 5.25 seconds. The four Club upgrades take half that time and use shorter patterns at the original pitch. The rev at the end of an upgrade uses the selected car's engine voice. The tools, motor and announcement follow the effects, engine and interface controls respectively. Skipping, changing cars and hiding the game release active tool voices. Reduced motion bypasses the tools.

## Recordings

The cuts in `public/audio/magnific-v2/tool-foley.wav` come from the following Freesound recordings published under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

- The wheel gun combines [jfmc's impact wrench](https://freesound.org/people/jfmc/sounds/644986/) and [MamickaBeeGames' air tool](https://freesound.org/people/MamickaBeeGames/sounds/801592/). The steel strike comes from [ldezem's pneumatic wrench on metal](https://freesound.org/people/ldezem/sounds/386327/).
- The paint fan blends [wolfdoctor's spray paint](https://freesound.org/people/wolfdoctor/sounds/555112/) with [richwise's compressed air](https://freesound.org/people/richwise/sounds/476839/).
- Ratchets and catches use [AlaskaRobotics' socket wrench](https://freesound.org/people/AlaskaRobotics/sounds/551497/) and [Rudmer_Rotteveel's fast ratchet](https://freesound.org/people/Rudmer_Rotteveel/sounds/591529/).
- Further sources include [weaveofkev's welding sparks](https://freesound.org/people/weaveofkev/sounds/396240/), [blukotek's steel spring](https://freesound.org/people/blukotek/sounds/245819/), [craigsmith's gear lever](https://freesound.org/people/craigsmith/sounds/675264/) and [j1987's rubbing cloth](https://freesound.org/people/j1987/sounds/677290/).

Short synthesized layers add tyre contact, rolling noise, plate resonance and exhaust puffs. The 22 mono cuts use 24 kHz, 16-bit PCM with 25 ms between them. The bank is 423,980 bytes. It ships with the other local effects and requires no network service.
