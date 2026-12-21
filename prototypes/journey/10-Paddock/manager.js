// Radio de equipo. El texto sale únicamente de la manga que está pendiente y de los resultados confirmados.
function prlManager(vm) {
  const avatar = '<svg aria-hidden="true" focusable="false" viewBox="0 0 64 64" width="42" height="42" xmlns="http://www.w3.org/2000/svg">'+
    '<path fill="#044b8e" d="M4 7 57 1l6 48-9 12H3Z"/><path fill="#21bcff" d="M3 35 42 4l16-2v18L4 58Z"/><path fill="#94f6ff" d="m5 50 56-39v5L7 56Z"/>'+
    '<path fill="#091932" d="M2 64Q3 53 20 50l2-5q-6-5-7-12h-3Q10 9 32 6q20-1 21 18l1 9-3 6q-4 7-8 10l1 2q16 2 18 13"/>'+
    '<path fill="#ee244c" d="M4 64q2-8 18-11h19q14 1 19 11Z"/><path fill="#fff" d="m9 58 11-5 3 2L5 63Z"/><path fill="#951033" d="m17 54 4-7h21l4 8-12 9h-7Z"/>'+
    '<path fill="#c46439" d="m24 40 17 1-1 11-8 6-8-6Z"/><path fill="#ffbb77" d="M18 26q13-11 31-3l-1 11-2 9-7 7-7-1-9-6-3-9Z"/>'+
    '<path fill="#e38a50" d="m22 24 22 1 5 3-17 1-5 4 2 9 9 7-8-2-8-6-2-10Z"/><path fill="#4e2523" d="m24 28 3 3-1 8-4-6Zm4 5 2-3 6 1v2l-6-1Zm12-2 5-2 2 2-6 2Z"/>'+
    '<g fill="#17152a"><ellipse cx="33" cy="35.5" rx="1.65" ry="2.5"/><ellipse cx="44" cy="35" rx="1.55" ry="2.35"/></g><path fill="#c96f43" d="m38.5 34 3 5-4 1Z"/><path fill="#823c38" d="M33 42q6 1 10-1-4 7-10 1Z"/><path fill="#fff9f0" d="m34 42 8-1q-3 3-8 1"/>'+
    '<path fill="#071d3b" d="M11 26Q11 5 31 4 49 3 52 20l8 2q1 7-12 5l-23 1-4 4-10-3Z"/><path fill="#0571da" d="M15 24Q15 7 31 7q14-1 17 12L26 24Z"/><path fill="#159efe" d="M29 22Q29 8 37 8q9 2 11 11Z"/>'+
    '<path fill="#fff" d="m33 19 3-7h4l-1 2h-2l-2 5Zm4 0 2-4h5l-2 4h-2l.8-2h-1l-.8 2Z"/><path fill="#ff315b" d="M23 25q16-8 34-3l-7 2Z"/>'+
    '<path fill="none" stroke="#13233c" stroke-width="4" d="M13 30Q9 12 26 6M21 37q1 9 12 8"/><path fill="none" stroke="#94ccfb" stroke-width="1.7" d="M12 26Q11 12 25 6M21 39q3 6 11 5.5"/>'+
    '<rect fill="#10233d" x="10" y="24" width="15" height="19" rx="6"/><rect fill="#ffad12" x="11" y="26" width="10" height="15" rx="4"/><path fill="#ffe577" d="M12 32v-3l3-2h5v2Z"/><path stroke="#864938" stroke-width="1.7" d="M14 34h4m-4 3h4"/><rect x="30" y="42" width="7" height="5" rx="2.5" fill="#0a203f"/><path fill="#fff" d="m24 55 6 5v3l-7-6Zm16-1-7 6v3l8-7Z"/></svg>';
  const rounds = vm.rounds || [];
  const index = vm.stage || 0;
  const next = rounds[index] || {};
  const road = {
    'world-sahara':'Salimos en asfalto. El oasis es un esprint.',
    'sahara-palmeral':'Volvemos al asfalto seco de El Palmeral.',
    'sahara-macizo':'Gran Macizo. Aprovecha el asfalto seco.',
    'sahara-cumbre':'El Atlas son 5,5 km. Busca un ritmo estable.',
    'world-norway':'Nieva en el fiordo. Frena un poco antes.',
    'norway-cascade':'Cinco kilómetros de nieve. Frena con margen.',
    'norway-eight':'Nieva en Ocho boreal. Anticipa las frenadas.',
    'norway-sunrise':'Quedan 6,3 km de asfalto. Mantén el ritmo.',
    'sweden-skog':'Tierra y grava entre tramos de asfalto.',
    'sweden-mill':'Dos vueltas. Ojo al pasar de asfalto a grava.',
    'fuji-lake':'En el lago tenemos asfalto seco.',
    'fuji-train':'Último tren. Hay 1,4 km de asfalto seco.',
    'fuji-pass':'Llueve en el paso. Frena antes de girar.',
    'brasil-costa':'La costa mezcla tierra, grava y asfalto.',
    'brasil-quedas':'Llueve sobre grava y barro. Anticípate.',
    'brasil-lama':'Todo el tramo es de tierra, grava y barro.',
    'iceland-arenas':'Lluvia sobre grava. Acelera con suavidad.',
    'iceland-valle':'Hay niebla. Frena con margen en la grava.',
    'iceland-lava':'Del asfalto a la grava. Cuidado con el gas.',
    'iceland-aurora':'Hay placas de hielo. Entra con el coche recto.',
    'mallorca-palma':'En Palma tenemos 2,8 km de asfalto seco.',
    'mallorca-tramuntana':'La Serra son 4,7 km. Encuentra tu ritmo.',
    'mallorca-formentor':'Hasta el faro tenemos 5 km de asfalto.'
  };
  const tip = road[next.trackId] || 'Siguiente salida. Vamos a por ella.';
  const rows = vm.rows || [];
  const me = rows.find(p => p.isPlayer);
  const rival = rows.find(p => !p.isPlayer);
  let text = tip;
  if (!vm.active) {
    text = vm.champion?.isPlayer ? '¡Primer puesto! Ya tienes la clasificación final.' :
      vm.k === 'torneos' && !vm.champion ? 'Hasta aquí llegamos. Repasa la semifinal.' : 'Prueba terminada. Repasemos los tiempos.';
  } else if (vm.k === 'torneos') {
    if (!index) {
      const attempt = next.attempts?.at(-1);
      const target = Number(next.target);
      const gap = attempt && Math.round((attempt.seconds - target) * 1000) / 1000;
      if (gap > 0) text = 'Nos faltan ' + String(gap).replace('.', ',') + ' s. Reintentar es gratis.';
      else text = target > 0 ? 'Marca ' + target + ' s o menos. Solo cuenta tu tiempo.' : 'Vamos a por el corte. Solo cuenta tu tiempo.';
    } else if (index === 1) {
      text = 'Semifinal. ' + (next.trackId === 'brasil-quedas' ? 'Ojo con el barro bajo la lluvia.' : next.trackId === 'fuji-pass' ? 'Llueve en el paso. Frena antes.' : 'Acaba entre los dos primeros.');
    } else text = 'Duelo final. ' + tip;
  } else if (index && me && rival) {
    const gap = me.points - rival.points;
    const count = rounds.length - index;
    if (!gap) text = 'Empate a puntos. Decide el tiempo total.';
    else if (gap > 7 * count) text = 'La copa es nuestra si terminamos.';
    else if (gap > 0) text = 'Lideras por ' + gap + (gap === 1 ? ' punto. ' : ' puntos. ') + (count === 1 && gap > 3 ? 'Con un segundo nos basta.' : tip);
    else if (count === 1 && gap < -7) text = 'Última manga. Pelea por los 12 puntos.';
    else text = 'A ' + (-gap) + (gap === -1 ? ' punto. ' : ' puntos. ') + tip;
  }
  return {text,avatar};
}
