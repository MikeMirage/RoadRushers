const freeze = value => {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
};

/** Authored onboarding routes. Flat asphalt isolates one driving skill at a
 * time; the closed centreline is shared by rendering, physics and timing. */
export const TIME_ATTACK_TRAINING_TRACKS = freeze([
  {
    id: 'ta-oval', name: 'Óvalo de bienvenida',
    subtitle: 'Un giro amplio, una salida limpia y espacio para aprender.',
    region: 'ESCUELA · 01', difficulty: 'Iniciación', biome: 'coast',
    width: 14, cornerSmoothing: 2, surface: 'asphalt', weather: 'clear', closed: true,
    points: [[0,45],[40,45],[65,30],[75,0],[65,-30],[40,-45],[-40,-45],[-65,-30],[-75,0],[-65,30],[-40,45]],
    zones: [], ground: '#b4bc8b', sky: '#cadfdc', accent: '#b3dce9', landmark: [0,0],
  },
  {
    id: 'ta-esses', name: 'Cambio de ritmo',
    subtitle: 'Mira la segunda curva antes de terminar la primera.',
    region: 'ESCUELA · 02', difficulty: 'Apoyos', biome: 'coast',
    width: 13, cornerSmoothing: 2, surface: 'asphalt', weather: 'clear', closed: true,
    points: [[0,58],[25,58],[45,35],[70,35],[90,58],[115,58],[140,35],[146,2],[130,-32],[100,-48],[30,-48],[-30,-48],[-55,-28],[-64,5],[-48,38],[-24,58]],
    zones: [], ground: '#b4bc8b', sky: '#cadfdc', accent: '#e7b4ce', landmark: [35,-4],
  },
  {
    id: 'ta-hairpin', name: 'Frena y sal',
    subtitle: 'Una recta para preparar la horquilla y acelerar con el coche alineado.',
    region: 'ESCUELA · 03', difficulty: 'Frenada', biome: 'coast',
    width: 12.5, cornerSmoothing: 2, surface: 'asphalt', weather: 'clear', closed: true,
    points: [[0,50],[45,50],[90,50],[120,50],[142,46],[151,36],[147,24],[133,19],[107,19],[88,5],[67,-26],[35,-50],[-10,-55],[-48,-40],[-70,-15],[-72,15],[-52,40],[-25,50]],
    zones: [], ground: '#b4bc8b', sky: '#cadfdc', accent: '#efce84', landmark: [15,-4],
  },
]);

/** Targets are provisional until novice/expert human sessions calibrate them.
 * AI completions establish technical feasibility, never author medals. */
export const TIME_ATTACK_TRAINING_EVENTS = freeze([
  { id: 'ta-oval-v1', name: 'Óvalo de bienvenida', trackId: 'ta-oval', vehicleId: 'coda', revision: 1,
    focus: 'Gira con suavidad y suelta al ver la recta.',
    medals: { gold: 23, silver: 29, bronze: 42 }, medalsStatus: 'provisional' },
  { id: 'ta-esses-v1', name: 'Cambio de ritmo', trackId: 'ta-esses', vehicleId: 'coda', revision: 1,
    focus: 'Prepara el siguiente apoyo antes de salir del anterior.',
    medals: { gold: 31, silver: 39, bronze: 55 }, medalsStatus: 'provisional' },
  { id: 'ta-hairpin-v1', name: 'Frena y sal', trackId: 'ta-hairpin', vehicleId: 'coda', revision: 1,
    focus: 'Frena antes de la horquilla y abre la dirección al salir.',
    medals: { gold: 31, silver: 40, bronze: 56 }, medalsStatus: 'provisional' },
]);
