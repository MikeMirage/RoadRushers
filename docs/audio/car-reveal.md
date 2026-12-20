# Vehicle celebration audio

- `src/new-car-unlocked.wav` is an AI-generated “New car unlocked!” performance. Synthesized locally with [Piper en_US-joe-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/joe/medium) and ONNX Runtime 1.22.1, with pitch shaping, compression, doubling and a short arena echo. The [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/joe/medium/MODEL_CARD) lists CC0 for the dataset. Model SHA-256 `abf4b998e34045cbd00eaf050de2de620f81ded6eb8b85a24b022a1c2b3f08d2`. Only the rendered mono PCM clip ships with the game.
- `src/fireworks.wav` is an original stereo effect synthesized with filtered noise, falling low-frequency pulses, whistles and short paper flutters. The six blasts follow the canvas fireworks at 0, 0.22, 0.58, 0.82, 1.06 and 1.43 seconds. The two confetti pops land at 1.32 and 1.49 seconds.

The effects follow the effects volume. The announcer uses the interface volume and enters 130 ms after the first blast on new vehicle unlocks only. There is no speech service at runtime.

## Workshop

The separate “Upgrade complete!” announcement in `src/upgrade-complete.wav` uses the same local Joe model and mastering process as the unlock voice. It follows the interface volume. The mechanical pulses use the effects bus and the engine rev uses the motor bus. No paid service is contacted. The announcement is omitted for lower grades, skipped installations and reduced motion.
