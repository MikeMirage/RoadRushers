// Fixed ODbL extract, © OpenStreetMap contributors. See docs/competitivo/espana.md.
import data from './spain.json' with {type:'json'};

const scale = 100000;
const north = 111030 / scale;
const cache = new WeakMap();

// Signed polyline deltas, longitude first. Decode only rings whose box contains the fix.
function vertices(ring) {
  if (cache.has(ring)) return cache.get(ring);
  const encoded = ring[4];
  let at = 0, x = 0, y = 0;
  function delta() {
    let n = 0, shift = 0, b;
    do {
      b = encoded.charCodeAt(at++) - 63;
      n |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return n & 1 ? ~(n >>> 1) : n >>> 1;
  }
  const points = [];
  while (at < encoded.length) {
    x += delta();
    y += delta();
    points.push(x, y);
  }
  cache.set(ring, points);
  return points;
}

function covers(rings, x, y, east, margin) {
  const limit = margin * margin;
  return rings.some(ring => {
    if (x < ring[0] || y < ring[1] || x > ring[2] || y > ring[3]) return false;
    const points = vertices(ring);
    let inside = false;
    for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
      const ax = (points[j] - x) * east, ay = (points[j + 1] - y) * north;
      const bx = (points[i] - x) * east, by = (points[i + 1] - y) * north;
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      if ((ax + dx * t) ** 2 + (ay + dy * t) ** 2 <= limit) return false;
      if ((ay > 0) !== (by > 0) && ax - ay * dx / dy > 0) inside = !inside;
    }
    return inside;
  });
}

// town is a locality inside its parent municipality (city), never the nearest city.
export function spainAt({longitude, latitude, accuracy} = {}) {
  const result = {zones:{}, labels:{}};
  if (![longitude, latitude, accuracy].every(Number.isFinite) || accuracy <= 0) return result;
  const x = longitude * scale, y = latitude * scale;
  const east = 111320 * Math.cos(latitude * Math.PI / 180) / scale;
  const city = data.municipalities.find(row => covers(row[2], x, y, east, accuracy + 23));
  // The regional outline is coarser. Only use it when the municipal result is uncertain.
  if (!city && !covers(data.region[2], x, y, east, accuracy + 45)) return result;
  function add(level, [id, name]) {
    result.zones[level] = id;
    result.labels[level] = name;
  }
  add('continent', ['EU','Europa']);
  add('eu', ['EU','Unión Europea']);
  add('country', ['ES','España']);
  add('region', data.region);
  if (!city) return result;
  add('city', city);
  if (accuracy > 100) return result;
  const [first, second] = city[3].map(row => ({
    row, distance:Math.hypot((row[2] - x) * east, (row[3] - y) * north)
  })).sort((a,b) => a.distance - b.distance);
  if (first && first.distance + accuracy <= first.row[4]
      && (!second || second.distance - first.distance > 2 * accuracy + 4)) {
    add('town', first.row);
  }
  return result;
}
