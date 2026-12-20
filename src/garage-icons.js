// Small enamel symbols. Silhouettes stay distinct at 14 px and the caller
// supplies the accessible description for the complete price or stat.
const ink='#0b2244',ice='#edfcff',cyan='#80efff',blue='#237bd4';
const gold='#ffcb40',cream='#fff6ae',orange='#ee851b',lime='#cefa54';
const face=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
const line=(stroke,width,d)=>`<path stroke="${stroke}" stroke-width="${width}" d="${d}"/>`;
const disc=(fill,r)=>`<circle fill="${fill}" cx="12" cy="12" r="${r}"/>`;
const icons={
  card:face(cyan,'M1 5 13 1l5 16-12 4z')+face('#144780','M3 6l9-3 4 13-9 3z')
    +face(ice,'M9 2l14 2-3 19-14-2z')+face(blue,'M10.5 4l10.5 1.5-2.5 15.5L8 19.5z')
    +face(gold,'m15 6 1.2 3.7 3.8 1-3.2 2.4.1 4-3.2-2.3-3.7 1.5 1.3-3.8-2.3-3.1 4 .1z'),
  coin:disc(orange,11.5)+disc(gold,10.5)+line(cream,2,'M3 11a9 9 0 0 1 13-7')
    +line('#ac5211',3,'M15 9a5 5 0 1 0 0 7')+line(cream,3,'M15 8a5 5 0 1 0 0 7'),
  installed:disc('#248869',11)+disc(lime,10)+line('#114939',3.2,'m6.5 12 3.5 4 7.5-8'),
  owned:face(blue,'M3 7h18v14H3z')+face(cyan,'M1 3h22v6H1z')
    +face(ice,'M1 3h22v2H1zM8 11h8v3H8z')+face('#144780','M3 18h18v3H3z'),
  lock:line(ice,3,'M6.5 11V8a5.5 5.5 0 0 1 11 0v3')
    +face('#a7c2db','M3 10h18v12H3z')+face(ink,'M11 16a2 2 0 1 1 2 0l.6 3h-3.2z'),
  upgrade:face('#35975a','M2 17 12 10l10 7v6l-10-7-10 7z')
    +face(lime,'M2 8 12 1l10 7v6L12 7 2 14zM2 17l10-7 10 7v4l-10-7-10 7z'),
  race:face(ice,'M4 2h19l-2 13H5l-1 7H1z')
    +face(ink,'M7 3h4v4H7zm8 0h4v4h-4zM11 7h4v4h-4zm8 0h3v4h-3zM6 11h4v4H6zm8 0h4v4h-4z'),
  arrow:line('currentColor',3,'M3 12h17m-7-7 7 7-7 7'),
  speed:line(cyan,3,'M3 18a10 10 0 1 1 18 0')+line(ice,2,'M12 4v2M5 8l2 1M19 8l-2 1')
    +face('#ff554c','M9 15 17 8l-4 10H9z')+face(ice,'M10 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0'),
  force:face(gold,'M13 1h9l-7 9h6L7 23l3-10H4z')+face(cream,'M13 1h9L4 13z')
    +line(orange,2,'M2 7h4M1 17h4'),
  grip:face(cyan,'M6 1h12l2 4v14l-2 4H6l-2-4V5z')
    +line(ink,2.5,'M4 5l8 4 8-4M4 11l8 4 8-4M4 17l8 4 8-4M12 2v19'),
  steer:disc(ice,11)+disc(ink,8)+face(ice,'M3 9h18v3l-6 2-1 7h-4l-1-7-6-2z')+disc(blue,2),
  braking:disc('#b4d6eb',10.5)+disc(ink,5)+disc(ice,2)
    +face('#ff554c','M14 1q10 2 9 14l-6-1q1-6-5-7z')+line(ink,2,'M6 8h.2M5 14h.2M10 19h.2'),
  dry:disc(gold,6)+line(gold,2.4,'M12 1.5V3m0 18v1.5M1.5 12H3m18 0h1.5M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'),
  rain:face(ice,'M6 14a5 5 0 0 1 0-10 7 7 0 0 1 12 2 4 4 0 1 1 0 8z')
    +line(cyan,2.6,'M7 17l-2 4m8-4-2 4m8-4-2 4'),
  loose:face('#f3aa52','M1 20 11 3l6 10 2-3 5 10z')+face(ice,'m5 13 6-10 6 10-4-1-2 3-2-3z')
    +face('#bd5e20','M11 20l8-10 5 10z')
};

export function garageIcon(kind,size=18){
  if(!Object.hasOwn(icons,kind))return '';
  const n=Number.isFinite(size)&&size>0?size:18;
  return `<svg class="garage-icon garage-icon-${kind}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[kind]}</svg>`;
}
