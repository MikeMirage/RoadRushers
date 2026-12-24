import './globe.css';

const frame = '<rect x=".4" y=".4" width="26.2" height="17.2" rx="1" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width=".8"/>';
const finish = '<path fill="white" d="M0 0h27v18H0z"/><path fill="#081834" d="M0 0h5.4v4.5H0zm10.8 0h5.4v4.5h-5.4zm10.8 0H27v4.5h-5.4zM5.4 4.5h5.4V9H5.4zm10.8 0h5.4V9h-5.4zM0 9h5.4v4.5H0zm10.8 0h5.4v4.5h-5.4zm10.8 0H27v4.5h-5.4zM5.4 13.5h5.4V18H5.4zm10.8 0h5.4V18h-5.4z"/>';
const union = '<path fill="#003399" d="M0 0h27v18H0z"/><path fill="#ffda16" d="' +
  Array.from({length:12},(_,i) => {
    const a = i * Math.PI / 6;
    return 'M' + (13.5 + 6 * Math.cos(a)).toFixed(2) + ' ' + (8 + 6 * Math.sin(a)).toFixed(2)
      + 'l.29.65.71.08-.53.47.15.7-.62-.35-.62.35.15-.7-.53-.47.71-.08z';
  }).join('') + '"/>';
const islands = '<path fill="#ffda14" d="M0 0h27v18H0z"/><path stroke="#e71c32" stroke-width="2" d="M0 3h27M0 7h27M0 11h27M0 15h27"/><path fill="#692983" d="M0 0h12v10H0z"/><path fill="white" d="M1 8V3h1.4v2h.7V2.5h1.4V5h.7V1.6h1.6V5h.7V2.5h1.4V5h.7V3H11v5H7V6.8a1 1 0 0 0-2 0V8z"/>';
const spain = '<path fill="#c90a28" d="M0 0h27v18H0z"/><path fill="#ffcb09" d="M0 4.5h27v9H0z"/><path stroke="white" d="M5 8v4m6-4v4"/><path fill="#b3182d" d="M6 8h4v3q-2 3-4 0zM6 6l1 1 1-1 1 1 1-1v1.5H6z"/><path fill="white" d="M8 8h2v2H8zm-2 2h2v2H7l-1-1z"/>';
const planet = '<circle cx="13.5" cy="9" r="8" fill="#0877dd"/><path fill="none" stroke="#adfaff" d="M5.5 9h16M7 5q6.5 2 13 0M7 13q6.5-2 13 0M13.5 1a4 8 0 1 0 .01 0M13.5 1a8 8 0 1 0 .01 0"/>';
function emblem(scope, zones) {
  if (scope === 'eu') return union + frame;
  if (scope === 'continent') return planet;
  if (['country','region','city','town','street'].includes(scope)) {
    if (scope !== 'country' && zones?.region === 'R348981') return islands + frame;
    const code = zones?.country;
    if (code === 'ES') return spain + frame;
    if (typeof code === 'string' && /^[A-Z]{2}$/.test(code)) {
      // Only Unicode regional indicators reach the markup. Never inject profile strings.
      const emoji = String.fromCodePoint(127397 + code.charCodeAt(0), 127397 + code.charCodeAt(1));
      return '<text x="13.5" y="15.7" text-anchor="middle" class="prl-globe-emoji">' + emoji + '</text>';
    }
  }
  return finish + frame;
}

export function flag(scope, zones) {
  return '<svg class="prl-zone-flag" width="24" height="24" viewBox="0 -4.5 27 27" aria-hidden="true">' +
    emblem(scope, zones) + '</svg>';
}

let instance = 0;
const drivers = ['#d4ff32','#ff375a','#ffb920'];
function pack() {
  return drivers.map((paint,i) => `<g class="prl-orbiter prl-orbiter-${i}">
    <path d="M-23-3l16 1v4l-16 1 8-3z" fill="${paint}" opacity=".5"/>
    <path d="M-17-2h10m-13 4h13" stroke="#fff" stroke-width=".65"/>
    <rect x="-9" y="-4.8" width="17" height="11" rx="3" fill="#02102e"/>
    <path fill="${paint}" stroke="#011536" stroke-width=".65" d="M-9-5h3v1l4-1h6l4 1 1 2v4L8 4l-4 1h-6l-4-1v1h-3z"/>
    <path fill="#082442" d="M-5-3l2 1v4l-2 1zm6 1 3-1v6L1 2zm-4-2h6l-2 1h-3zm0 8h6L1 3h-3z"/>
    <path fill="#a5faff" d="M1-2l3-1v1L1 0z"/>
    <path stroke="#fff" d="M-7-5v10M5-3h3M5 3h3M-2 0h2"/>
    <path stroke="#ff4545" d="M-6-4v2m0 4v2"/>
  </g>`).join('');
}
const road = (d, front) => `<g transform="rotate(-16 67 52)">
  <path d="${d}" stroke="#031735" stroke-width="14"/>
  <path d="${d}" stroke="#70dfff" stroke-width="12"/>
  <path d="${d}" stroke="#fafbff" stroke-width="11" stroke-dasharray="4 4"/>
  <path d="${d}" stroke="#1c3760" stroke-width="8.5"/>
  <path d="${d}" stroke="#d4edff" stroke-width="1" stroke-dasharray="5 4"/>
  <g stroke="none" class="${front ? 'prl-near' : 'prl-far'}">${pack()}</g>
</g>`;

export function globe(scope, zones) {
  const id = 'prl-earth-' + (++instance);
  return `<svg class="prl-daily-globe" width="135" height="100" viewBox="0 0 135 100" aria-hidden="true" fill="none">
    <defs>
      <radialGradient id="${id}-sea" cx="30%" cy="22%" r="80%">
        <stop stop-color="#59efff"/><stop offset=".43" stop-color="#0686ec"/><stop offset=".85" stop-color="#123aa2"/><stop offset="1" stop-color="#070f50"/>
      </radialGradient>
      <linearGradient id="${id}-land" x2=".28" y2="1">
        <stop stop-color="#f6ff9f"/><stop offset=".44" stop-color="#8df877"/><stop offset="1" stop-color="#00b6ab"/>
      </linearGradient>
      <clipPath id="${id}-edge"><circle cx="67" cy="51" r="36"/></clipPath>
    </defs>
    <path stroke="#83eaff" stroke-width=".9" d="M16 27h6m-3-3v6m83 50h6m-3-3v6M27 13h2m83 58h2M94 91h2"/>
    <path fill="#fff" d="M37 9l1 4 4 1-4 1-1 4-1-4-4-1 4-1zm78 51 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
    ${road('M11 52a56 21 0 0 1 112 0',false)}
    <circle cx="67" cy="51" r="38" fill="#09cbff" opacity=".36"/>
    <circle cx="67" cy="51" r="36.5" fill="url(#${id}-sea)" stroke="#98ffff" stroke-width="1.5"/>
    <g clip-path="url(#${id}-edge)">
      <g stroke="#bce3ff" stroke-width=".5" opacity=".42">
        <ellipse cx="67" cy="51" rx="21" ry="36"/><path d="M67 15v72M30 51h74M32 36q35 10 70 0M32 66q35-10 70 0M39 26q28 10 56 0"/>
      </g>
      <path fill="url(#${id}-land)" stroke="#036983" stroke-width=".5" d="M60 42l8-2 5 2 1 3 6-1 5 9 5-1-3 5-5 3-1 6-4 3-3 7-6 2-1-9-3-5 1-5-4-3-7 1-4-4 1-6 4-5zM56 40l-1-5 5-1-1-3 5-4 1-4 7-5 6 1-4 4-4 1-1 5 4 1 6-7 8-3 17 10 1 13-7 6-4-6-5 1-1 4-6 3-4-8 3-3-6 1-2-4-5-1 3 5-5-3-4-4-2 5zM53 29l2-4 2 5-1 3-4-1zm-4-9-5 5-6 1-3 7-5 1V16l24-4zm-18 25 7 4 1 4 8 3-3 9-5 4-1 7-7-9zm56 18 2-2-1 7-3 1z"/>
      <path fill="#fff" opacity=".8" d="M34 39q6-5 14-4l-5 3zm42-11 13-3-5 3zm-4 51 10-5 2 1-7 4z"/>
      <circle cx="67" cy="51" r="35" stroke="#88ffff" stroke-opacity=".44" stroke-width="2"/>
    </g>
    ${road('M123 52a56 21 0 0 1-112 0',true)}
    <g transform="translate(95 5) rotate(5)">
      <path stroke="#07152a" stroke-width="3" d="M0 0v29"/><path stroke="white" stroke-width="1.3" d="M0 0v29"/>
      ${emblem(scope,zones)}
    </g>
  </svg>`;
}
