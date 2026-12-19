import { centiseconds, validTime } from './results.js';

const MAX_TIME = 3600;
const medalNames = ['bronze', 'silver', 'gold'];
const validBestTime = value => validTime(value) && value <= MAX_TIME;

function checkedEvents(events) {
  if (!Array.isArray(events)) throw new TypeError('La ruta necesita un catálogo ordenado.');
  const ids = new Set();
  for (const event of events) {
    if (!event || typeof event.id !== 'string' || !event.id || ids.has(event.id) ||
        !medalNames.every(name => validBestTime(event.medals?.[name])) ||
        !(event.medals.gold < event.medals.silver && event.medals.silver < event.medals.bronze)) {
      throw new TypeError('La ruta necesita pruebas únicas con objetivos de medalla válidos.');
    }
    ids.add(event.id);
  }
  return events;
}

function bestFor(records, eventId) {
  // These are projections from TimeAttackProgress.get, never raw saves or legacy records.
  const record = records && typeof records === 'object' && !Array.isArray(records) &&
    Object.hasOwn(records, eventId) ? records[eventId] : null;
  return record && typeof record === 'object' && !Array.isArray(record) && Object.hasOwn(record, 'bestTime') &&
    validBestTime(record.bestTime) ? record.bestTime : null;
}

function medalFor(time, event) {
  if (time === null) return 0;
  for (let medal = 3; medal >= 1; medal--) {
    if (centiseconds(time) <= centiseconds(event.medals[medalNames[medal - 1]])) return medal;
  }
  return 0;
}

function milestone(id, name, description, progress, total) {
  return { id, name, description, earned: total > 0 && progress === total, progress, total };
}

/**
 * Derive the personal route from records already checked against their official contexts.
 * This module does not validate replay/rules signatures or read/write any storage.
 * A valid best time proves completion; medals/completion counters supplied alongside it
 * cannot grant extra progress. Every result is detached from the caller's data.
 */
export function deriveTimeAttackJourney({ events = [], records = {} } = {}) {
  checkedEvents(events);
  const courses = events.map((event, index) => {
    const bestTime = bestFor(records, event.id);
    return { eventId: event.id, index, chapterId: index < 3 ? 'school' : 'coast',
      completed: bestTime !== null, medal: medalFor(bestTime, event), bestTime, recommended: false };
  });
  const chapters = [['school', 'Escuela'], ['coast', 'Costa']].map(([id, name]) => {
    const chapterCourses = courses.filter(course => course.chapterId === id);
    return { id, name, eventIds: chapterCourses.map(course => course.eventId),
      completedCount: chapterCourses.filter(course => course.completed).length, total: chapterCourses.length };
  });
  const total = courses.length;
  const completedCount = courses.filter(course => course.completed).length;
  const medalPoints = courses.reduce((sum, course) => sum + course.medal, 0);
  const goldCount = courses.filter(course => course.medal === 3).length;
  const milestones = [
    milestone('school', 'Escuela', `Termina una vuelta válida en las ${chapters[0].total} pistas de Escuela.`,
      chapters[0].completedCount, chapters[0].total),
    milestone('explorer', 'Explorador', `Termina una vuelta válida en las ${total} pistas.`, completedCount, total),
    ...[['bronze', 'Bronce'], ['silver', 'Plata'], ['gold', 'Oro']].map(([id, name], index) =>
      milestone(id, name, `Consigue ${name.toLowerCase()} o mejor en las ${total} pistas.`,
        courses.filter(course => course.medal >= index + 1).length, total)),
  ];
  const earned = milestones.filter(item => item.earned);
  const highest = earned.at(-1);
  const rank = highest ? { id: highest.id, name: highest.name } : { id: 'debutant', name: 'Debutante' };
  const phase = !milestones[0].earned ? 'learn' : completedCount < total ? 'tour'
    : goldCount < total ? 'medals' : 'complete';

  let course = courses.find(item => !item.completed);
  let kind = 'finish', targetMedal = 0, targetTime = null, remainingSeconds = null;
  if (!course && total > 0) {
    targetMedal = [1, 2, 3].find(medal => courses.some(item => item.medal < medal)) ?? 0;
    if (targetMedal) {
      kind = 'medal';
      course = courses.find(item => item.medal < targetMedal);
      targetTime = events[course.index].medals[medalNames[targetMedal - 1]];
      remainingSeconds = Math.max(0, (centiseconds(course.bestTime) - centiseconds(targetTime)) / 100);
    } else {
      // Optional replay of an existing course, not an invented unlock after the final rank.
      kind = 'personal-best'; course = courses[0]; targetTime = course.bestTime;
    }
  }
  if (course) course.recommended = true;
  const objective = course ? { eventId: course.eventId, kind, targetMedal, targetTime, remainingSeconds } : null;
  return { phase, completedCount, medalPoints, maxMedalPoints: total * 3, goldCount,
    recommendedEventId: course?.eventId ?? null, objective, rank,
    nextMilestone: total ? milestones.find(item => !item.earned) ?? null : null,
    milestones, chapters, courses };
}

/** Compare snapshots surrounding one valid progress write; never celebrates a first render. */
export function journeyTransition(before, after) {
  if (!before || !after) return { newMilestones: [], objectiveCompleted: false, nextObjective: null,
    completedDelta: 0, medalDelta: 0 };
  const previousMilestones = new Set(before.milestones.filter(item => item.earned).map(item => item.id));
  const newMilestones = after.milestones.filter(item => item.earned && !previousMilestones.has(item.id))
    .map(item => ({ ...item }));
  const objective = before.objective;
  const previous = before.courses.find(course => course.eventId === objective?.eventId);
  const current = after.courses.find(course => course.eventId === objective?.eventId);
  let objectiveCompleted = false;
  if (previous && current && objective) {
    if (objective.kind === 'finish') objectiveCompleted = !previous.completed && current.completed;
    else if (objective.kind === 'medal') objectiveCompleted = previous.medal < objective.targetMedal &&
      current.medal >= objective.targetMedal;
    else if (objective.kind === 'personal-best') objectiveCompleted = previous.completed && current.completed &&
      current.bestTime < previous.bestTime;
  }
  return { newMilestones, objectiveCompleted,
    nextObjective: objectiveCompleted && after.objective ? { ...after.objective } : null,
    completedDelta: after.completedCount - before.completedCount,
    medalDelta: after.medalPoints - before.medalPoints };
}
