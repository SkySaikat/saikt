// The choreography. Every key says where the glasses are at a given scroll position.
// x and y are fractions of the half viewport, w is the frame width as a fraction of the viewport.
const REST = {x:0, y:0, z:0, w:.4, rx:0, ry:0, rz:0, fold:0, explode:0, arm:1, face:0, idle:1, follow:0};
const TAU = Math.PI * 2;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export function buildScore({H, W, mobile}) {
  const box = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(), top = r.top + scrollY; return {top, height:r.height, run:Math.max(1, r.height - H), at:t => top + t * Math.max(1, r.height - H)}; };
  const b = Object.fromEntries(['home','focus','about','work','projects','expertise','testimonials','faq','contact'].map(id => [id, box(id)]));
  const keys = []; let previous = REST;
  const key = (y, pose, small = {}) => { previous = {...previous, cut:false, ...pose, ...(mobile ? small : {})}; keys.push({...previous, at:y}); };

  // On his face, off his face, and through the lens.
  key(0, {face:1, idle:0, w:.2, x:.36, y:.15}, {x:0, y:.2});
  key(b.home.at(.05), {});
  key(b.home.at(.34), {face:0, idle:.6, x:.3, y:.3, z:1.5, w:.34, rx:-.5, ry:-.5, rz:.2}, {x:0, y:.3, w:.7});
  key(b.home.at(.66), {x:-.12, y:.02, z:1, w:.56, rx:TAU + .1, ry:.5, rz:-.1, arm:1}, {x:0, w:1.1});
  key(b.home.at(.8), {idle:0, x:-.625, y:0, z:0, w:1.25, rx:TAU, ry:0, rz:0, arm:.0}, {w:2.4, x:-1.2});
  key(b.home.at(1), {x:-3, w:6}, {x:-5.5, w:11});
  // Focus: a slow read across the blurred lines.
  key(b.focus.at(0) - H * .55, {cut:true, x:-1.7, y:.9, z:.5, w:.34, rx:.4, ry:-1.2, rz:.6, arm:1, idle:1}, {w:.62});
  key(b.focus.at(.08), {x:-.5, y:.22, rx:0, ry:0, rz:0, follow:1, w:.38, z:.2}, {x:-.3, y:.2, w:.74});
  key(b.focus.at(.24), {x:.5, y:.24}, {x:.34, y:.19});
  key(b.focus.at(.4), {x:-.42, y:-.04}, {x:-.34, y:.07});
  key(b.focus.at(.56), {x:.38, y:-.04}, {x:.2, y:.0});
  key(b.focus.at(.7), {x:-.4, y:-.24}, {x:-.36, y:-.14});
  key(b.focus.at(.84), {x:.55, y:-.62, follow:0, ry:-.7, rx:.3}, {x:.3, y:-.78, w:.5});
  // About: resting beside the story, turning as you read.
  key(b.about.top - H * .1, {x:.3, y:-.5, w:.32, rx:.32, ry:-.75, rz:.06, z:1}, {x:.2, y:.1, w:.6});
  // On phones the words fill the screen, so the glasses leave with the photo.
  key(b.about.top + (mobile ? H * .52 : Math.max(H * .3, b.about.height - H)), {x:.78, y:-.52, rx:.2, ry:-.75 - TAU * .85}, {x:.3, y:1.5, w:.4});
  // Work: crossing sides ahead of every project.
  key(b.work.top - H * .72, {x:0, y:0, w:.46, rx:-TAU, ry:-TAU, rz:0, z:1.5}, {w:.9});
  const count = 6;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1, turn = -TAU * (1 + i * .5);
    key(b.work.at((i + .12) / count), {x:side * .13, y:.62, z:1.4, w:.2, rx:-TAU + .25, ry:turn - side * .5, rz:side * -.22}, {x:side * .5, y:.8, w:.34});
    key(b.work.at((i + .74) / count), {x:side * .8, y:-.56, z:1.6, w:.2, rx:-TAU - .15, ry:turn + side * .5, rz:side * .26}, {x:side * .52, y:-.04, w:.34});
  }
  const settle = -TAU * 4;
  key(b.projects.top - H * .25, {x:.62, y:.2, z:0, w:.32, rx:-TAU + .15, ry:settle - .45, rz:.05, idle:1}, {x:.45, y:.76, w:.36});
  key(b.projects.top + b.projects.height - H * .9, {x:.62, y:-.1, ry:settle - .75}, {x:.45, y:.8});
  // Expertise: taken apart, explained, put back together.
  key(b.expertise.top - H * .7, {x:0, y:0, w:.5, z:1, rx:-TAU + .3, ry:settle - TAU}, {w:.9});
  key(b.expertise.at(.015), {x:.47, y:.0, w:.32, z:0, rx:-TAU + .34, ry:settle - TAU - .62, rz:.02, idle:.5, explode:0}, {x:0, y:.44, w:.58});
  key(b.expertise.at(.11), {explode:1});
  key(b.expertise.at(.5), {ry:settle - TAU - .2, rx:-TAU + .42});
  key(b.expertise.at(.88), {ry:settle - TAU - .72, rx:-TAU + .24});
  key(b.expertise.at(1), {explode:0, x:.3, y:0, ry:settle - TAU - .3}, {x:0, y:.3});
  // Kind words: held up to the reader, one testimonial in each lens.
  key(b.testimonials.top - H * .7, {x:0, y:0, w:.6, rx:-TAU * 2, ry:settle - TAU, rz:0, z:0, idle:.2}, {w:1.2});
  key(b.testimonials.at(.1), {w:.94, arm:0, idle:0, y:-.1}, {w:2.36, x:1.18, y:-.1});
  key(b.testimonials.at(.42), {}, {});
  key(b.testimonials.at(.58), {}, {x:-1.18});
  key(b.testimonials.at(.92), {}, {});
  // Questions: folded, put down for a moment.
  key(b.faq.top - H * .7, {x:0, y:.1, w:.5, arm:1, idle:.6, rx:-TAU * 2 + .6, ry:settle - TAU * 1.4, fold:.3}, {w:.9});
  key(b.faq.top + H * .12, {x:-.56, y:-.32, w:.32, rx:-TAU * 2 + .75, ry:settle - TAU * 2 + .42, rz:-.05, fold:1}, {x:.35, y:.72, w:.42});
  key(b.faq.top + Math.max(H * .3, b.faq.height - H), {ry:settle - TAU * 2 + .1}, {});
  // Contact: they turn round and settle on you.
  key(b.contact.top - H * .7, {x:0, y:.1, z:0, w:.5, fold:0, rx:-TAU * 2 - .1, ry:settle - TAU * 2 - Math.PI * .5, rz:0}, {w:.9});
  key(b.contact.at(.25), {x:0, y:-.02, z:0, w:1.02, rx:-TAU * 2, ry:settle - TAU * 2 - Math.PI, idle:.12}, {w:2.36, x:1.18, y:.36});
  key(b.contact.at(1), {}, {});

  const portals = [
    {from:'marigold', to:'ice', a:b.home.at(.44), z:b.home.at(.97)},
    {from:'ice', to:'river', a:b.work.top - H * 1.0, z:b.work.top - H * .38},
    {from:'river', to:'marigold', a:b.expertise.top - H * 1.0, z:b.expertise.top - H * .38},
    {from:'marigold', to:'dusk', a:b.testimonials.top - H * 1.0, z:b.testimonials.top - H * .38},
    {from:'dusk', to:'ice', a:b.faq.top - H * 1.0, z:b.faq.top - H * .38},
    {from:'ice', to:'marigold', a:b.contact.top - H * 1.0, z:b.contact.top - H * .38}
  ];
  const range = (s, y) => (y - s.top) / s.run;
  return {
    keys, boxes:b,
    portal(y) { let now = portals[0]; for (const p of portals) if (y >= p.a) now = p; return {from:now.from, to:now.to, p:Math.min(1, Math.max(0, (y - now.a) / (now.z - now.a)))}; },
    progress(y) { return {hero:range(b.home, y), focus:range(b.focus, y), work:range(b.work, y), expertise:range(b.expertise, y), words:range(b.testimonials, y), contact:range(b.contact, y)}; }
  };
}

export function sample(keys, y) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1].at <= y) i++;
  const a = keys[i], b = keys[i + 1]; if (!b || b.cut) return a;
  const t = ease(Math.min(1, Math.max(0, (y - a.at) / Math.max(1, b.at - a.at)))), out = {};
  for (const k in a) out[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k];
  return out;
}
