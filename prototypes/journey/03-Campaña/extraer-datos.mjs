// Herramienta opcional y de solo lectura. No hace falta el repositorio para usar el prototipo.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root = process.argv[2];
if (!root) throw Error('Indica la carpeta de RoadRushers correspondiente a c21ea04.');
const src = file => import(pathToFileURL(resolve(root, 'src', file + '.js')).href);
const {LEAGUES, EVENTS, acquisition} = await src('league');
const {playerCourses} = await src('course-roster');
const {VEHICLES} = await src('game-catalog');
const {carLevel} = await src('car-progression');
const {RANKS} = await src('driver-rank');
const {resolvePlayground} = await src('playground');
const {freeGrid} = await src('driver-journey');
const {groups} = await src('economy-config');
const courses = playerCourses();

for (const t of courses) {
  assert(!t.pro && !t.savedEditor);
  const setup = resolvePlayground(freeGrid('fairwind', t.id), courses);
  assert.equal(setup.error, null);
  assert.equal(setup.settings.track.id, t.id);
}
const datos = {
  temas: LEAGUES.map(({id, name, tracks, fee, tier, category, cap}) =>
    ({id, name, tracks, fee, tier, category, cap})),
  torneos: EVENTS.filter(e => e.kind === 'tournament').map(
    ({id, name, category, fee, prizes, tier, cap, tracks, qualifiers, targets}) =>
    ({id, name, category, fee, prizes, tier, cap, tracks, qualifiers, targets})),
  rallies: Object.fromEntries(courses.map(t => [t.id, t.name])),
  modelos: Object.fromEntries(VEHICLES.map(v => {
    const {cards, league} = acquisition(v.id);
    assert(groups[league]?.includes(v.id));
    return [v.id, {name:v.name, model:v.model, score:carLevel({}, v), cards, league}];
  })),
  niveles: RANKS.map(r => r.xp),
  rangos: RANKS
};
assert.equal(datos.temas.length, 9);
assert.equal(datos.torneos.length, 3);
assert.equal(courses.length, 23);
assert.equal(VEHICLES.length, 100);
assert.equal(RANKS.length,35);
for (const r of RANKS) {
  const file=readFileSync(resolve(root,'public','assets','prl','ranks',r.file));
  assert.equal(file.subarray(8,12).toString(),'WEBP');
}
const json = JSON.stringify(datos, null, 2) + '\n';
if (process.argv.includes('--comprobar')) {
  assert.equal(readFileSync(new URL('./catalogo.json', import.meta.url),'utf8'), json);
} else {
  writeFileSync(new URL('./catalogo.json', import.meta.url), json, {flag:'wx'});
}
console.log('9 temas, 3 torneos, 23 rallies verificados con resolvePlayground y 100 coches de serie. 35 rangos de XP con sus emblemas WebP.');
