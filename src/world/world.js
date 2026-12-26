// One pair of glasses, one scroll. The score lives in score.js; this file performs it.
import * as THREE from 'three';
import {createGlasses, studioEnvironment, LENS} from './glasses.js';
import {backdrop, focusShader, projectShader} from './shaders.js';
import {buildScore, sample} from './score.js';

// By day the worlds are bright grounds with dark type. At night each world's day colour moves into its type.
export const THEMES = {
  light:{marigold:'#ffb21a', ice:'#cfe7ed', river:'#0b4a43', dusk:'#2a1745', name:'#1c1030', over:'#ffb21a', manifesto:'#1c1030', lamps:{}, night:0},
  dark:{marigold:'#3a0f26', ice:'#0c2a42', river:'#04231f', dusk:'#150a2c', name:'#ffb21a', over:'#fff1d6', manifesto:'#cfe7ed', lamps:{dusk:'#8f63ff'}, night:1}
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// How the real glasses sit in the portrait, in photo pixels and radians (found by matching the render to the photo).
const FIT = {x:539, y:335, half:153, rx:.05, ry:-.18, rz:.118};
const DISPLAY = '"Anybody Variable"', TAU = Math.PI * 2;

export function createWorld({canvas, portrait, worn, featured, onPortal, onLost, onRestored}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const coarse = matchMedia('(pointer:coarse)').matches;
  const sharpest = Math.min(devicePixelRatio, coarse ? 1.75 : 2), lowest = Math.min(sharpest, coarse ? 1.1 : 1.25);
  // moving: the resolution this machine can scroll at. pixelRatio: what is on screen now; always the sharpest at rest.
  let moving = sharpest, pixelRatio = sharpest;
  renderer.transmissionResolutionScale = coarse ? .5 : .75;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 90); camera.position.z = 10;
  scene.environment = studioEnvironment(renderer);
  const halfH = 10 * Math.tan(Math.PI / 12); let halfW = halfH, W = 1, H = 1, mobile = false;

  const lens = {uLensC:{value:[new THREE.Vector2(9,9), new THREE.Vector2(9,9)]}, uLensM:{value:[new THREE.Vector4(1,0,0,1), new THREE.Vector4(1,0,0,1)]}};
  // Blended, yet kept in the opaque pass so clear frames can refract it.
  const solid = {transparent:false, blending:THREE.CustomBlending, blendSrc:THREE.SrcAlphaFactor, blendDst:THREE.OneMinusSrcAlphaFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor, side:THREE.DoubleSide};
  const loader = new THREE.TextureLoader(), textures = new Map();
  const texture = url => { if (!textures.has(url)) textures.set(url, loader.loadAsync(url).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }).catch(error => { textures.delete(url); throw error; })); return textures.get(url); };

  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({...backdrop, depthWrite:false, depthTest:false, uniforms:{...lens, uFrom:{value:new THREE.Color()}, uTo:{value:new THREE.Color()}, uLamp:{value:new THREE.Color()}, uNight:{value:0}, uP:{value:0}, uAspect:{value:1}, uShadow:{value:1}, uTime:{value:0}}}));
  back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  const none = new THREE.DataTexture(new Uint8Array([0,0,0,0]), 1, 1); none.needsUpdate = true;
  function focusMesh(geometry, order, extra = {}) {
    const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({...focusShader, ...solid, depthWrite:false, uniforms:{...lens, uMap:{value:none}, uBlur:{value:0}, uAlpha:{value:1}, uRatio:{value:1}, uUseColor:{value:1}, uLens:{value:1}, uMagnify:{value:0}, uColor:{value:new THREE.Color('#1c1030')}, uScreenToUv:{value:new THREE.Vector2(.5,.5)}, uBehind:{value:0}, uBust:{value:none}, uBustInverse:{value:new THREE.Matrix4()}, uBustBlur:{value:0}, uWorn:{value:none}, uWear:{value:0}, ...extra}}));
    m.renderOrder = order; scene.add(m); return m;
  }
  const quad = new THREE.PlaneGeometry(1, 1);
  const first = focusMesh(quad, 1), last = focusMesh(quad, 1), manifesto = focusMesh(quad, 1);
  // Where the name passes behind him it is drawn again in marigold, cut to the portrait's own edge.
  const behind = {uBehind:{value:1}, uBust:{value:portrait}, uBustInverse:{value:new THREE.Matrix4()}, uBustBlur:{value:0}, uColor:{value:new THREE.Color()}};
  for (const m of [first, last]) { const over = new THREE.Mesh(quad, m.material.clone()); over.material.uniforms = {...m.material.uniforms, ...behind}; over.material.depthTest = false; over.renderOrder = 3; m.add(over); }
  const bust = new THREE.Group(); scene.add(bust);
  const face = focusMesh(quad, 2); bust.add(face);
  for (const t of [portrait, worn]) { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  Object.assign(face.material.uniforms, {uMap:{value:portrait}, uWorn:{value:worn}, uUseColor:{value:0}});
  face.material.depthWrite = true; first.position.z = -1.2; last.position.z = -1.2; manifesto.position.z = -.6;

  function drawType(mesh, lines, wide = 2048) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); const pad = wide * .03;
    const set = l => { x.font = `${l.weight || 800} ${l.px}px ${DISPLAY}`; x.fontStretch = l.stretch || 'normal'; x.letterSpacing = `${(l.track ?? -.02) * l.px}px`; };
    let height = pad * 2; const rows = lines.map(l => { const r = {...l, px:200}; set(r); r.px = l.fit ? 200 * (wide - pad * 2) * l.fit / x.measureText(l.text).width : l.px; const gap = r.px * (l.lead ?? .92); height += gap; return {...r, gap}; });
    c.width = wide; c.height = Math.ceil(height); let y = pad; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    for (const r of rows) { set(r); y += r.gap; x.fillText(r.text, pad, y - r.gap * .12); }
    const old = mesh.material.uniforms.uMap.value; if (old !== none) old.dispose();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; mesh.material.uniforms.uMap.value = t; mesh.material.uniforms.uRatio.value = c.height / c.width;
    mesh.userData.ratio = c.width / c.height;
  }

  // Work: each project is a pane that flies in, holds, and is thrown aside.
  // If a picture cannot be drawn here, the ordinary image on the page shows instead.
  const plain = element => element?.classList.add('plain');
  const PLANE = 1.55, panes = featured.map((p, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PLANE, 1, 40, 1), new THREE.ShaderMaterial({...projectShader, ...solid, uniforms:{uMap:{value:none}, uAspect:{value:p.aspect || 1.5}, uPlane:{value:PLANE}, uAlpha:{value:0}, uBend:{value:.12}, uWave:{value:0}, uTime:{value:0}, uHover:{value:0}}}));
    m.renderOrder = 4; m.visible = false; m.userData.id = p.id; scene.add(m);
    texture(p.image).then(t => { m.material.uniforms.uMap.value = t; m.material.uniforms.uAspect.value = t.image.width / t.image.height; m.userData.ready = true; }).catch(() => plain(document.querySelectorAll('.feature-pane img')[i]));
    return m;
  });

  // The About photo is laid out by CSS and drawn here, so the glasses can pass in front of it.
  const photoElement = document.querySelector('.about-photo');
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1, 24, 1), new THREE.ShaderMaterial({...projectShader, ...solid, uniforms:{uMap:{value:none}, uAspect:{value:.8}, uPlane:{value:.8}, uAlpha:{value:0}, uBend:{value:.12}, uWave:{value:0}, uTime:{value:0}, uHover:{value:0}}}));
  photo.renderOrder = 3; photo.visible = false; scene.add(photo);
  texture(photoElement.getAttribute('src')).then(t => { photo.material.uniforms.uMap.value = t; photo.material.uniforms.uAlpha.value = 1; photo.userData.ready = true; }).catch(() => plain(photoElement));
  function performPhoto() {
    const r = photoElement.getBoundingClientRect(); photo.visible = !!photo.userData.ready && r.bottom > -80 && r.top < H + 80; if (!photo.visible) return;
    const k = 1.08, at = (r.top + r.height / 2) / H; photo.scale.setScalar(r.height / H * 2 * halfH * k);
    photo.position.set(((r.left + r.width / 2) / W * 2 - 1) * halfW * k, (1 - at * 2) * halfH * k, -.8);
    photo.rotation.set((at - .5) * .5 + pointer.sy * -.06, -.12 + pointer.sx * .14, (at - .5) * -.12);
  }

  const glasses = createGlasses(); scene.add(glasses.root); glasses.root.traverse(o => { if (o.isMesh && o.renderOrder === 0) o.renderOrder = 5; });
  const key = new THREE.DirectionalLight('#fff6e4', 1.6); key.position.set(-4, 5, 6); scene.add(key);

  const state = {scroll:0, score:null, highlight:null, preview:null, previewMix:0, ownPair:true, shown:1, stopped:true, time:0};
  const pointer = {x:0, y:0, sx:0, sy:0, seen:-9, inside:false};
  const spin = {x:0, y:0, vx:0, vy:0, px:0, py:0, vpx:0, vpy:0, held:false, lx:0, ly:0};
  const follow = {x:0, y:0, w:0};
  const facePose = {position:new THREE.Vector3(), quaternion:new THREE.Quaternion(), scale:1};
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const hero = {size:1, x:0, y:0, ground:0}, lead = document.querySelector('.hero-lead'), bar = document.querySelector('.bar');

  let worlds = THEMES.light; const LAMP = '#ff9a2e', nextLamp = new THREE.Color();
  function setTheme(name) {
    worlds = THEMES[name] || THEMES.light;
    for (const m of [first, last]) m.material.uniforms.uColor.value.set(worlds.name);
    behind.uColor.value.set(worlds.over); manifesto.material.uniforms.uColor.value.set(worlds.manifesto);
    back.material.uniforms.uNight.value = worlds.night;
    if (state.score && !state.stopped) update(0);
  }
  function layout() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; mobile = W < 820 || W / H < .9;
    renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); halfW = halfH * camera.aspect;
    back.material.uniforms.uAspect.value = camera.aspect;
    // On phones he stands on the introduction: the space between the menu and the words is measured, never guessed.
    const unit = 2 * halfH / H; hero.ground = mobile ? Math.max(0, H - lead.offsetTop) * unit : 0;
    hero.size = mobile ? Math.min((2 * halfH - hero.ground - (bar.offsetHeight - 10) * unit) / .953, halfW * 3.8) : Math.min(halfH * 1.94, halfW * 1.3);
    hero.x = mobile ? hero.size * .05 : halfW * .4; hero.y = -halfH + hero.size / 2 - .02;
    const depthScale = z => (10 - z) / 10;
    const place = (m, width, left, bottom) => { const k = depthScale(m.position.z), h = width / m.userData.ratio; m.scale.set(width * k, h * k, 1); m.position.x = (left + width / 2) * k; m.position.y = (bottom + h / 2) * k; };
    drawType(first, [{text:'SAIKAT', fit:1, weight:900, stretch:'ultra-expanded', track:-.035, lead:.86}], 2048);
    drawType(last, [{text:'CHOWDHURY', fit:1, weight:900, stretch:mobile ? 'normal' : 'expanded', track:-.03, lead:.86}], 2048);
    const edge = halfW * (mobile ? .045 : .03);
    if (mobile) { const w = halfW * 2 - edge; place(last, w, -halfW + edge / 2, -halfH); place(first, w, -halfW + edge / 2, -halfH + w / last.userData.ratio * .78); }
    else { const w = halfW * 2 - edge; place(last, w, -halfW + edge / 2, -halfH * .99); place(first, w * .66, -halfW + edge / 2, -halfH * .99 + w / last.userData.ratio * .78); }
    for (const m of [first, last]) m.userData.y = m.position.y;
    drawType(manifesto, mobile
      ? [{text:'EVERY IDEA', fit:1, weight:900, stretch:'expanded'}, {text:'STARTS AS', fit:.86, weight:850, stretch:'normal'}, {text:'A BLUR. I WORK', fit:.8, weight:800, stretch:'normal'}, {text:'UNTIL YOU CAN SEE', fit:.72, weight:700, stretch:'normal', lead:1.05}, {text:'EXACTLY WHAT WE', fit:.6, weight:700, stretch:'normal', lead:1.1}, {text:'ARE BUILDING.', fit:.46, weight:700, stretch:'normal', lead:1.1}]
      : [{text:'EVERY IDEA', fit:1, weight:900, stretch:'ultra-expanded', track:-.03, lead:.84}, {text:'STARTS AS A BLUR.', fit:.86, weight:850, stretch:'expanded', lead:.94}, {text:'I WORK UNTIL YOU CAN SEE', fit:.68, weight:800, stretch:'normal', lead:1.12}, {text:'EXACTLY WHAT WE ARE BUILDING.', fit:.5, weight:700, stretch:'normal', lead:1.25}]);
    const mw = Math.min(halfW * (mobile ? 1.86 : 1.66), halfH * 1.62 * manifesto.userData.ratio);
    place(manifesto, mw, -halfW + (halfW * 2 - mw) / 2, -mw / manifesto.userData.ratio / 2);
    // ndc -> uv, used for magnification inside the lens
    manifesto.material.uniforms.uScreenToUv.value.set(halfW / mw, halfH / (mw / manifesto.userData.ratio));
    refresh();
  }
  function refresh() { state.score = buildScore({H, W, mobile}); state.scroll = scrollY; }

  function updateFace() {
    // The portrait is a flat, still photograph; only the glasses are 3D.
    bust.position.set(hero.x, hero.y + (hero.lift || 0), 0); face.scale.set(hero.size, hero.size, hero.size);
    // Measured from the photograph: centre between the lenses, their tilt, their spacing.
    // The point between his lenses in the photo, moved towards the camera so the 3D pair clears his face yet covers the real one.
    v1.set((FIT.x / 1200 - .5) * hero.size, (.5 - FIT.y / 1200) * hero.size, 0).add(bust.position);
    const nearer = hero.size * .155 / (camera.position.z - v1.z);
    facePose.position.copy(v1).lerp(camera.position, nearer);
    facePose.quaternion.setFromEuler(e1.set(FIT.rx, FIT.ry, FIT.rz, 'ZYX'));
    facePose.scale = hero.size * FIT.half / 1200 * (1 - nearer);
  }

  function projectLenses() {
    glasses.root.updateMatrixWorld(true);
    glasses.parts.lenses.forEach((mesh, i) => {
      v1.set(0, 0, 0).applyMatrix4(mesh.matrixWorld); v2.set(LENS.a, 0, 0).applyMatrix4(mesh.matrixWorld); v3.set(0, LENS.b, 0).applyMatrix4(mesh.matrixWorld);
      const behind = v1.z > 9.6; v1.project(camera); v2.project(camera); v3.project(camera);
      const c = lens.uLensC.value[i], m = lens.uLensM.value[i];
      if (behind || !Number.isFinite(v1.x)) { c.set(99, 99); m.set(1, 0, 0, 1); return; }
      const ax = v2.x - v1.x, ay = v2.y - v1.y, bx = v3.x - v1.x, by = v3.y - v1.y; let det = ax * by - ay * bx;
      if (Math.abs(det) < 1e-4) det = det < 0 ? -1e-4 : 1e-4;
      c.set(v1.x, v1.y); m.set(by / det, -bx / det, -ay / det, ax / det);
    });
  }

  function performGlasses(pose, dt) {
    const g = glasses.root, t = state.time, idle = pose.idle * (spin.held ? 0 : 1);
    v1.set(pose.x * halfW, pose.y * halfH, pose.z);
    let size = pose.w * halfW;
    // Curiosity: in some chapters the glasses come to your cursor.
    const wants = pointer.inside && !coarse && (state.preview ? 1 : pose.follow * (t - pointer.seen < 2.6 ? 1 : 0));
    follow.w = damp(follow.w, wants ? 1 : 0, wants ? 5 : 2.2, dt);
    follow.x = damp(follow.x, state.preview ? halfW * .62 : pointer.x * halfW, 7, dt); follow.y = damp(follow.y, pointer.y * halfH + (state.preview ? halfH * .02 : 0), 7, dt);
    const drift = follow.w * (state.preview ? 1 : pose.follow);
    v1.x += (follow.x - v1.x) * drift; v1.y += (follow.y - v1.y) * drift; if (state.preview) size += (halfW * .34 - size) * follow.w;
    v1.x += Math.sin(t * .62) * .05 * idle; v1.y += Math.sin(t * .9 + 1) * .07 * idle;
    q1.setFromEuler(e1.set(pose.rx + (Math.sin(t * .7) * .05 - pointer.sy * .16) * idle, pose.ry + (Math.sin(t * .5) * .09 + pointer.sx * .24) * idle, pose.rz + Math.sin(t * .43) * .035 * idle, 'YXZ'));
    if (state.preview || follow.w > .01) q1.slerp(q2.setFromEuler(e1.set(clamp((pointer.y - pointer.sy) * -1.4, -.5, .5), clamp((pointer.x - pointer.sx) * 1.8, -.7, .7), clamp((pointer.x - pointer.sx) * -.7, -.4, .4))), drift * .9);
    if (pose.face > 0) { v1.lerp(facePose.position, pose.face); q1.slerp(facePose.quaternion, pose.face); size += (facePose.scale - size) * pose.face; }
    // Grab and throw.
    if (!spin.held) {
      spin.x += spin.vx * dt; spin.y += spin.vy * dt; spin.vx *= Math.exp(-1.5 * dt); spin.vy *= Math.exp(-1.5 * dt);
      const slow = clamp(1 - Math.hypot(spin.vx, spin.vy) / 5); spin.x = damp(spin.x, Math.round(spin.x / TAU) * TAU, slow * 3.4, dt); spin.y = damp(spin.y, Math.round(spin.y / TAU) * TAU, slow * 3.4, dt);
      spin.vpx += (-34 * spin.px - 5.2 * spin.vpx) * dt; spin.vpy += (-34 * spin.py - 5.2 * spin.vpy) * dt; spin.px += spin.vpx * dt; spin.py += spin.vpy * dt;
    }
    v1.x += spin.px; v1.y += spin.py; q2.setFromEuler(e1.set(spin.x, spin.y, 0)); q1.premultiply(q2);
    g.position.copy(v1); g.quaternion.copy(q1); g.scale.setScalar(Math.max(.0001, size));
    glasses.pose(pose, size);
    glasses.highlight(pose.explode > .5 ? state.highlight : null, dt, state.highlightColour);
    state.previewMix = damp(state.previewMix, state.preview ? 1 : 0, 7, dt); glasses.lensUniforms.uMix.value = state.previewMix;
  }

  function performPanes(work) {
    panes.forEach((m, i) => {
      const d = work * panes.length - i, u = m.material.uniforms;
      if (!m.userData.ready || work < 0 || d < -.55 || d > 1.5) { m.visible = false; return; }
      const side = i % 2 ? -1 : 1, enter = ease(clamp((d + .45) / .55)), leave = clamp((d - .78) / .5), thrown = leave * leave;
      const height = mobile ? Math.min(halfW * 1.84 / PLANE, halfH * .86) : Math.min(halfW * 1.02 / PLANE, halfH * 1.3);
      const homeX = mobile ? 0 : side * halfW * .43, homeY = mobile ? halfH * .36 : 0;
      m.visible = true; m.scale.setScalar(height);
      m.position.set(homeX + (1 - enter) * -side * halfW * .9 + thrown * side * halfW * 2.1, homeY + (1 - enter) * -halfH * .7 + thrown * halfH * .6, -1.1 - (1 - enter) * 16 + thrown * 3.5);
      m.rotation.set((1 - enter) * .9 + pointer.sy * -.05, -side * .2 * (mobile ? .3 : 1) + (1 - enter) * side * 1.5 + thrown * side * -1.6 + pointer.sx * .1, (1 - enter) * side * .5 - thrown * side * .9);
      u.uAlpha.value = ease(clamp((d + .5) / .3)); u.uTime.value = state.time; u.uWave.value = .004 + (1 - enter) * .1 + thrown * .12; u.uBend.value = .05 + thrown * .3;
    });
  }

  function update(dt) {
    state.time += dt; const S = state.score; if (!S) return;
    state.scroll = scrollY;
    pointer.sx = damp(pointer.sx, pointer.x, 5, dt); pointer.sy = damp(pointer.sy, pointer.y, 5, dt);
    const pose = sample(S.keys, state.scroll), p = S.progress(state.scroll);
    // On phones he and his name stand on the introduction, then settle into its place as it leaves.
    hero.lift = hero.ground * (1 - ease(clamp((p.hero - .03) / .15)));
    // He pushes the words down as he goes, so the two never overlap.
    lead.style.translate = hero.ground ? `0 ${((hero.ground - hero.lift) / (2 * halfH) * H).toFixed(1)}px` : '';
    for (const m of [first, last]) m.position.y = m.userData.y + hero.lift * (10 - m.position.z) / 10;
    // At rest this is simply the photo of him wearing his own glasses. As scrolling starts the 3D pair
    // fades in exactly over them, then the photo changes to the one without. Other colours are 3D from the start.
    const swap = state.ownPair ? p.hero : 1;
    state.shown = clamp((swap - .003) / .017); face.material.uniforms.uWear.value = 1 - ease(clamp((swap - .017) / .02)); glasses.fade(state.shown);
    // His head hides the arms while he wears them; once they are off, the glasses always pass in front of him.
    face.material.depthWrite = p.hero < .4;
    // The arms stay out of sight until the pair has left his face.
    pose.arm *= ease(clamp((p.hero - .05) / .13));
    updateFace(); performGlasses(pose, dt); projectLenses();
    // Hero
    const heroOn = p.hero < 1; bust.visible = first.visible = last.visible = heroOn;
    if (heroOn) {
      const off = ease(clamp((p.hero - .06) / .4)), away = ease(clamp((p.hero - .45) / .5));
      face.material.uniforms.uBlur.value = off * 5.2; first.material.uniforms.uBlur.value = off * 5.6; last.material.uniforms.uBlur.value = off * 5.6;
      const lift = away * halfH * .5; bust.position.y -= lift * .3;
      bust.updateMatrixWorld(true); behind.uBustInverse.value.copy(face.matrixWorld).invert(); behind.uBustBlur.value = off * 5.2;
      first.material.uniforms.uAlpha.value = last.material.uniforms.uAlpha.value = face.material.uniforms.uAlpha.value = 1 - ease(clamp((p.hero - .52) / .15));
    }
    manifesto.visible = p.focus > -.12 && p.focus < 1.05;
    if (manifesto.visible) { const u = manifesto.material.uniforms, clear = ease(clamp((p.focus - .72) / .16)); u.uBlur.value = 6 * (1 - clear); u.uMagnify.value = .1 * (1 - clear); u.uAlpha.value = ease(clamp((p.focus + .1) / .12)) * (1 - ease(clamp((p.focus - .96) / .07))); }
    performPanes(p.work); performPhoto();
    // Worlds
    const portal = S.portal(state.scroll), u = back.material.uniforms;
    u.uFrom.value.set(worlds[portal.from]); u.uTo.value.set(worlds[portal.to]); u.uP.value = portal.p; u.uLamp.value.set(worlds.lamps[portal.from] || LAMP).lerp(nextLamp.set(worlds.lamps[portal.to] || LAMP), ease(portal.p)); u.uTime.value = state.time; u.uShadow.value = (1 - pose.explode) * state.shown;
    // The lamp lights up once the glasses have left his face: a glow behind the portrait looked like a halo.
    // Close to the eye, it dims so words inside the lenses stay easy to read.
    u.uNight.value = worlds.night * ease(clamp((p.hero - .32) / .22)) * (1 - .82 * ease(clamp((glasses.root.scale.x / halfW - (mobile ? .95 : .55)) / (mobile ? .7 : .35))));
    onPortal(portal, p);
    renderer.render(scene, camera);
  }

  // Keep it fluid: a slower machine scrolls at a lower resolution, and gets every pixel back as soon as it rests.
  let frame = 0, previous = 0, slow = 0, frames = 0, strikes = 0, lastScroll = -1, movedAt = 0;
  function sharpness(raw, now) {
    if (scrollY !== lastScroll) { lastScroll = scrollY; movedAt = now; }
    const resting = now - movedAt > 260;
    if (resting) frames = slow = 0;
    else if (raw < 200 && ++frames && (slow += raw) && frames === 50) {
      strikes = slow / frames > 26 ? strikes + 1 : 0; frames = slow = 0;
      if (strikes > 1 && moving > lowest) { strikes = 0; moving = Math.max(lowest, moving * .8); }
    }
    const want = resting ? sharpest : moving;
    if (want !== pixelRatio) { pixelRatio = want; renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false); }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick); const raw = previous ? now - previous : 16; previous = now;
    sharpness(raw, now);
    update(Math.min(raw / 1000, .05));
  }
  function start() { if (!frame && !state.stopped && !document.hidden) { previous = 0; frame = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(frame); frame = 0; }

  const grabbable = event => {
    if (state.shown < 1) return false;
    if (event.target.closest?.('a,button,summary,input,select,textarea,label,dialog,header,[data-solid]')) return false;
    const nx = event.clientX / W * 2 - 1, ny = 1 - event.clientY / H * 2; v1.copy(glasses.root.position).project(camera);
    const r = glasses.root.scale.x; return Math.abs(nx - v1.x) < r / halfW * 1.02 && Math.abs(ny - v1.y) < r * .5 / halfH;
  };
  const on = (type, fn, options) => addEventListener(type, fn, options);
  on('pointermove', event => {
    pointer.x = event.clientX / W * 2 - 1; pointer.y = 1 - event.clientY / H * 2; pointer.inside = true; pointer.seen = state.time;
    if (spin.held) { const dx = event.clientX - spin.lx, dy = event.clientY - spin.ly; spin.lx = event.clientX; spin.ly = event.clientY; spin.y += dx * .011; spin.x += dy * .011; spin.vy = spin.vy * .5 + dx * .5 * .011 * 60; spin.vx = spin.vx * .5 + dy * .5 * .011 * 60; spin.px += dx / W * halfW * 1.1; spin.py -= dy / H * halfH * 1.1; spin.vpx = dx / W * halfW * 50; spin.vpy = -dy / H * halfH * 50; }
    else if (event.pointerType === 'mouse' && canvas.isConnected && !state.stopped) document.documentElement.classList.toggle('can-grab', grabbable(event));
  }, {passive:true});
  on('pointerdown', event => {
    if (state.stopped || event.button || !grabbable(event)) return;
    if (event.pointerType !== 'mouse') { spin.vy += 9; spin.vx += 2; return; }
    event.preventDefault(); spin.held = true; spin.vx = spin.vy = 0; spin.lx = event.clientX; spin.ly = event.clientY; document.documentElement.classList.add('is-grabbing');
  });
  const release = () => { spin.held = false; document.documentElement.classList.remove('is-grabbing'); };
  on('pointerup', release); on('pointercancel', release); on('blur', release);
  document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); state.stopped = true; stop(); onLost(); });
  canvas.addEventListener('webglcontextrestored', () => { scene.environment = studioEnvironment(renderer); onRestored(); });

  setTheme('light'); layout();
  return {
    get quality() { return {pixelRatio, calls:renderer.info.render.calls, triangles:renderer.info.render.triangles}; }, layout, refresh, start, state, setTheme, update, FIT,
    async warm() { for (const o of [.5, 1]) { glasses.fade(o); await renderer.compileAsync(scene, camera); } },
    setStopped(value) { state.stopped = value; value ? stop() : start(); },
    setTint(hex, solid) { state.ownPair = !!solid; glasses.setTint(hex, solid); },
    highlight(name, colour) { state.highlight = name; if (colour) state.highlightColour = colour; },
    preview(url) { state.wanted = url; if (!url) { state.preview = null; return; } texture(url).then(t => { if (state.wanted !== url) return; glasses.lensUniforms.uImage.value = t; glasses.lensUniforms.uAspect.value = t.image.width / t.image.height; state.preview = url; }).catch(() => {}); },
    lensRects() { return lens.uLensC.value.map((c, i) => { const m = lens.uLensM.value[i], det = m.x * m.w - m.y * m.z || 1; return {x:(c.x + 1) / 2 * W, y:(1 - c.y) / 2 * H, w:Math.abs(m.w / det) * W, h:Math.abs(m.x / det) * H}; }); }
  };
}
