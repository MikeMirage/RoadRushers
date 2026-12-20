# Garage wash

The eight cuts in `public/audio/magnific-v2/wash-foley.wav` use four Freesound recordings released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

- [Pressure Washer, richwise](https://freesound.org/people/richwise/sounds/580534/) provides the pressure, trigger and release.
- [Washing and scrubbing, Kuvainraastaja](https://freesound.org/people/Kuvainraastaja/sounds/337769/) provides three strokes, runoff, spatter and drops.
- [wetter_rag_rub, j1987](https://freesound.org/people/j1987/sounds/677290/) adds wet friction to the strokes.
- [Sponge squeeze, Alexbuk](https://freesound.org/people/Alexbuk/sounds/391121/) provides the squeezed water.

The edited bank uses mono 24 kHz 16-bit PCM with 25 ms guards between cuts. The wash player pans each tool relative to the camera, alternates the hand strokes, and increases pressure during the rinse. It follows the paid garage animation and the effects bus. Skipping or leaving stops playback. Reduced motion bypasses this animation and the sound. There are no external sound services at runtime.
