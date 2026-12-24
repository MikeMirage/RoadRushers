// Fixed public extract, independent of the player's coordinates. © OpenStreetMap contributors.
import port from './zones.json' with {type: 'json'};

// Local tangent plane at Port de Pollença. Input pairs are [longitude, latitude].
const east = 85500, north = 111030;
function distance(lines, lon, lat) {
  let best = Infinity;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1], [xx, yy] = line[i];
      const px = (lon - x) * east, py = (lat - y) * north;
      const dx = (xx - x) * east, dy = (yy - y) * north;
      const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(px - t * dx, py - t * dy));
    }
  }
  return best;
}

function resolveArea({longitude: lon, latitude: lat, accuracy}) {
  const result = {zones: {}, labels: {}};
  const add = (level, [id, label]) => {
    result.zones[level] = id;
    result.labels[level] = label;
  };
  if (![lon, lat, accuracy].every(Number.isFinite) || accuracy <= 0) return result;
  const [west, south, right, top] = port.bounds;
  const edge = Math.min((lon - west) * east, (right - lon) * east, (lat - south) * north, (top - lat) * north);
  if (edge < accuracy + 5) return result;
  for (const level of ['continent', 'eu', 'country', 'region']) add(level, port.levels[level]);
  if (accuracy > 80 || edge < 40) return result;

  // A village node isn't a boundary. Only suggest it near the sampled urban network.
  const ranked = port.streets.map(street => ({street, d: distance(street.lines, lon, lat)}))
    .sort((a, b) => a.d - b.d);
  const nearest = ranked.find(row => row.street.id);
  if (!nearest || nearest.d + accuracy > 100) return result;
  add('town', port.levels.town);

  // Other ways (including unnamed roads) also veto ambiguous matches at intersections.
  if (accuracy <= 10 && nearest.d + accuracy <= 18 && nearest === ranked[0]
      && ranked[1].d - nearest.d > 2 * accuracy + 4) {
    add('street', [nearest.street.id, nearest.street.name]);
  }
  return result;
}

// Invoke synchronously from the location button, before any asynchronous UI work.
export async function locate(resolveZones) {
  const nav = globalThis.navigator;
  if (nav?.userActivation?.isActive === false) throw new Error('Toca el botón para consultar tu ubicación.');
  if (globalThis.isSecureContext === false || !nav?.geolocation?.getCurrentPosition) {
    throw new Error('La ubicación requiere HTTPS y un navegador compatible.');
  }
  const position = await new Promise((resolve, reject) => {
    const fail = code => reject(new Error(code === 1 ? 'Permiso de ubicación denegado.'
      : code === 3 ? 'Se agotó el tiempo para localizarte.' : 'No se pudo obtener tu ubicación.'));
    try {
      nav.geolocation.getCurrentPosition(resolve, error => fail(error.code),
        {enableHighAccuracy: true, maximumAge: 0, timeout: 12000});
    } catch { fail(); }
  });
  const local=resolveArea(position.coords);
  return resolveZones?resolveZones(position.coords,local):local;
}
