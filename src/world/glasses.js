// Saikat's glasses, modelled in code from the portrait: black acetate, silver rivets.
// The front is 2 units wide, centred on the origin and facing +z.
import * as THREE from 'three';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

export const LENS = {x:.5, a:.357, b:.277, n:3.4};
const bend = x => -.1 * x * x;

function lensPoint(angle, grow = 1) {
  const c = Math.cos(angle), s = Math.sin(angle), e = 2 / LENS.n;
  const x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(s) * Math.abs(s) ** e;
  return [x * LENS.a * grow * (1 + .05 * y), y * LENS.b * grow];
}

function frontGeometry() {
  const half = [
    [.06,.268, .12,.318, .28,.326], [.45,.335, .65,.335, .82,.333], [.92,.331, 1,.32, 1,.265],
    [1,.235, 1,.2, 1,.17], [1,.12, .925,.13, .915,.06], [.897,-.16, .86,-.306, .65,-.311],
    [.56,-.314, .46,-.314, .38,-.311], [.2,-.306, .124,-.2, .1,-.02], [.085,.05, .06,.1, 0,.1]
  ];
  const shape = new THREE.Shape(); shape.moveTo(0, .268);
  half.forEach(p => shape.bezierCurveTo(...p));
  // Walk the same outline backwards for the mirrored half.
  for (let i = half.length - 1; i >= 0; i--) {
    const p = half[i], start = i ? half[i-1].slice(4) : [0,.268];
    shape.bezierCurveTo(-p[2],p[3], -p[0],p[1], -start[0],start[1]);
  }
  for (const side of [-1,1]) {
    const hole = new THREE.Path();
    for (let i = 0; i <= 72; i++) {
      const [x,y] = lensPoint(-i / 72 * Math.PI * 2);
      hole[i ? 'lineTo' : 'moveTo'](side * (LENS.x + x), y);
    }
    shape.holes.push(hole);
  }
  // Fine triangles, so the front follows its curve; the normals are bent with it, which keeps reflections smooth.
  const flat = toCreasedNormals(new THREE.ExtrudeGeometry(shape, {depth:.03, bevelEnabled:true, bevelThickness:.014, bevelSize:.014, bevelOffset:-.012, bevelSegments:4, curveSegments:18}), .75);
  // The large front and back faces are truly flat until they are bent.
  const fp = flat.attributes.position, fn = flat.attributes.normal; flat.computeBoundingBox(); const {min, max} = flat.boundingBox;
  for (let i = 0; i < fp.count; i += 3) for (const [z, sign] of [[max.z, 1], [min.z, -1]]) if ([0,1,2].every(k => Math.abs(fp.getZ(i + k) - z) < 1e-5)) for (const k of [0,1,2]) fn.setXYZ(i + k, 0, 0, sign);
  const g = new TessellateModifier(.09, 5).modify(flat); g.translate(0, 0, -.01);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); p.setZ(i, p.getZ(i) + bend(x));
    v.set(n.getX(i) + .2 * x * n.getZ(i), n.getY(i), n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

function lensGeometry(side) {
  const rings = 14, segments = 72, position = [], uv = [], index = [];
  for (let r = 0; r <= rings; r++) for (let s = 0; s <= segments; s++) {
    const t = r / rings, [x,y] = lensPoint(s / segments * Math.PI * 2, t * 1.012);
    position.push(x, y, bend(side * LENS.x + x) - bend(LENS.x) + .035 * (1 - t * t));
    uv.push(x / LENS.a * .5 + .5, y / LENS.b * .5 + .5);
    if (r < rings && s < segments) {
      const a = r * (segments + 1) + s, b = a + segments + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

// A tapered bar swept back from the hinge, dropping behind the ear.
function templeGeometry(height, thickness, inset = 0) {
  const curve = new THREE.CatmullRomCurve3([[0,0,.03],[0,0,-.4],[.012,0,-.95],[.0,-.02,-1.35],[-.03,-.14,-1.65],[-.07,-.36,-1.92]].map(p => new THREE.Vector3(...p)));
  const steps = 64, sides = 24, position = [], index = [], from = inset, to = 1 - inset;
  const side = new THREE.Vector3(1,0,0), up = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = from + (to - from) * i / steps, c = curve.getPoint(t);
    up.crossVectors(curve.getTangent(t), side).normalize().negate(); if (up.y < 0) up.negate();
    const cap = inset ? 1 : Math.min(1, Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .94) / .06) ** 2)) + .02);
    const h = height * (1 - .32 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (t > .7 ? (t - .7) * .5 : 0)) * cap, w = thickness * cap;
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = .62;
      v.copy(c).addScaledVector(side, Math.sign(ca) * Math.abs(ca) ** e * w).addScaledVector(up, Math.sign(sa) * Math.abs(sa) ** e * h);
      position.push(v.x, v.y, v.z);
      if (i < steps && k < sides) { const q = i * (sides + 1) + k, r = q + sides + 1; index.push(q, q + 1, r, r, q + 1, r + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

export const acetate = (options = {}) => new THREE.MeshPhysicalMaterial({
  color:0xffffff, transmission:1, roughness:.045, metalness:0, ior:1.47, thickness:.22, dispersion:.6,
  attenuationColor:new THREE.Color('#dff3f4'), attenuationDistance:1.4, clearcoat:1, clearcoatRoughness:.03,
  specularIntensity:1, envMapIntensity:1.5, side:THREE.DoubleSide, ...options
});
export const steel = (options = {}) => new THREE.MeshStandardMaterial({color:0xc9c6c0, metalness:1, roughness:.24, envMapIntensity:1.4, ...options});

const lensShader = {
  vertexShader:`varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D uImage;uniform float uMix,uAspect,uGlow,uOpacity;uniform vec3 uTint,uSignal;varying vec2 vUv;varying vec3 vN,vV;
  void main(){
    float facing=abs(dot(normalize(vN),normalize(vV)));float fresnel=pow(1.-facing,3.);
    vec3 r=reflect(-vV,normalize(vN));
    float sweep=smoothstep(.05,.0,abs(r.x*.75+r.y*.55-.42))*.55+smoothstep(.02,.0,abs(r.x*.75+r.y*.55-.56))*.4;
    vec3 coat=.5+.5*cos(6.2831*(vec3(.0,.33,.62)+facing*1.6+r.y*.35));
    vec4 glass=vec4(mix(uTint,coat,.35)+sweep,clamp(.05+fresnel*.55+sweep*.55,0.,.85));
    glass=mix(glass,vec4(uSignal,.82),uGlow);
    vec2 q=vUv-.5;q*=1.-.10*(1.-dot(q,q)*3.);
    if(uAspect>1.289)q.x*=1.289/uAspect;else q.y*=uAspect/1.289;
    vec3 image=texture2D(uImage,q+.5).rgb;
    image+=sweep*.35;
    gl_FragColor=mix(glass,vec4(image,1.),uMix);
    gl_FragColor.a*=uOpacity;
    #include <colorspace_fragment>
  }`
};

export function createGlasses() {
  const root = new THREE.Group();
  const materials = {front:acetate(), temples:acetate(), hinges:steel(), rivets:steel(), screws:steel({color:0xdedad2}), core:steel({color:0xb9b2a6, roughness:.35})};
  const blank = new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1); blank.needsUpdate = true;
  const lensUniforms = {uImage:{value:blank}, uMix:{value:0}, uAspect:{value:1.4}, uGlow:{value:0}, uOpacity:{value:1}, uTint:{value:new THREE.Color('#ffffff')}, uSignal:{value:new THREE.Color('#ff4f38')}};
  const lensMaterial = new THREE.ShaderMaterial({...lensShader, uniforms:lensUniforms, transparent:true, side:THREE.DoubleSide, depthWrite:false});

  const front = new THREE.Mesh(frontGeometry(), materials.front); root.add(front);
  // The small silver rivets at the corners of the front.
  const stud = new THREE.CapsuleGeometry(.0085, .02, 6, 14).rotateZ(Math.PI / 2).scale(1, 1, .6);
  const parts = {front:[front], lenses:[], temples:[], hinges:[], rivets:[], screws:[]};
  const add = (name, object, side, home, away) => { object.userData = {side, home, away}; object.position.set(...home); root.add(object); parts[name].push(object); };
  const armGeometry = templeGeometry(.068, .026), coreGeometry = templeGeometry(.02, .007, .03);
  const barrel = new THREE.CylinderGeometry(.017, .017, .13, 20), plate = new THREE.BoxGeometry(.018, .085, .09), rivet = new THREE.CylinderGeometry(.013, .013, .012, 20).rotateX(Math.PI / 2);
  const screwGeometry = new THREE.CylinderGeometry(.011, .011, .12, 16), headGeometry = new THREE.CylinderGeometry(.024, .02, .018, 24).translate(0, .066, 0);
  for (const side of [-1,1]) {
    const lens = new THREE.Mesh(lensGeometry(side), lensMaterial); lens.renderOrder = 6;
    add('lenses', lens, side, [side * LENS.x, 0, bend(LENS.x) + .005], [side * .06, 0, .95]);
    const temple = new THREE.Group(); temple.add(new THREE.Mesh(armGeometry, materials.temples), new THREE.Mesh(coreGeometry, materials.core));
    add('temples', temple, side, [side * .965, .222, -.15], [side * .42, .02, -.55]);
    const hinge = new THREE.Group(); hinge.add(new THREE.Mesh(barrel, materials.hinges));
    const inner = new THREE.Mesh(plate, materials.hinges); inner.position.set(-side * .012, 0, .015); hinge.add(inner);
    for (const y of [-.026, .026]) { const pin = new THREE.Mesh(rivet, materials.hinges); pin.position.set(-side * .03, y, .07); hinge.add(pin); }
    add('hinges', hinge, side, [side * .955, .222, -.135], [side * .26, -.02, -.12]);
    add('rivets', new THREE.Mesh(stud, materials.rivets), side, [side * .93, .255, bend(.93) + .037], [side * .02, -.02, .5]);
    const screw = new THREE.Group(); screw.add(new THREE.Mesh(screwGeometry, materials.screws), new THREE.Mesh(headGeometry, materials.screws));
    add('screws', screw, side, [side * .955, .222, -.135], [side * .16, .46, .02]);
  }
  let opaque = false;
  const tint = new THREE.Color('#dff3f4'), paint = new THREE.Color('#ffffff'), base = {hinges:materials.hinges.color.clone(), rivets:materials.rivets.color.clone(), screws:materials.screws.color.clone()};
  const glow = Object.fromEntries(Object.keys(parts).map(k => [k, 0]));
  // Each part keeps its own highlight colour, so one fades out in its colour while the next arrives in another.
  const mark = Object.fromEntries(Object.keys(parts).map(k => [k, new THREE.Color('#ff4f38')]));
  // Clear plastic has to turn solid for a pale colour to show on it.
  const colour = key => { const m = materials[key], g = glow[key]; m.attenuationColor.copy(tint).lerp(mark[key], g); m.color.copy(paint).lerp(mark[key], g); if (!opaque) m.transmission = 1 - g * .85; };

  return {
    root, parts, lensUniforms, materials,
    pose({fold = 0, explode = 0, arm = 1}, size = 1) {
      // Clear plastic held close to the eye should not darken just because it is bigger.
      for (const [key, thickness] of [['front',.22],['temples',.22]]) materials[key].thickness = thickness * Math.min(1, 1.5 / size);
      for (const [name, list] of Object.entries(parts)) for (const part of list) {
        if (!part.userData.home) { part.position.z = 0; continue; }
        const {side, home, away} = part.userData, push = 1 + glow[name] * .22;
        part.position.set(home[0] + away[0] * explode * push, home[1] + away[1] * explode * push, home[2] + away[2] * explode * push);
        // The small parts grow when it is their turn, so they can be found.
        if (name === 'rivets') part.scale.setScalar(1 + explode * (1.6 + glow[name] * 1.8));
        if (name === 'screws' || name === 'hinges') part.scale.setScalar(1 + explode * glow[name] * .7);
        if (name === 'temples') { part.rotation.y = side * fold * (side > 0 ? 1.6 : 1.52); part.scale.z = Math.max(.001, arm); part.visible = arm > .01; }
      }
      colour('front');
    },
    fade(opacity) {
      root.visible = opacity > .001; lensUniforms.uOpacity.value = opacity;
      for (const m of Object.values(materials)) { const see = opacity < 1; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = opacity; }
    },
    highlight(name, dt, hex) {
      if (name && hex) mark[name].set(hex);
      for (const key in glow) glow[key] += ((key === name ? 1 : 0) - glow[key]) * (1 - Math.exp(-dt * 7));
      colour('temples');
      for (const key of ['front','temples']) { materials[key].attenuationDistance = 1.4 - glow[key] * 1.32; }
      for (const key of ['hinges','rivets','screws']) materials[key].color.copy(base[key]).lerp(mark[key], glow[key]);
      lensUniforms.uGlow.value = glow.lenses; lensUniforms.uSignal.value.copy(mark.lenses);
    },
    // Black is solid acetate; every other colour is clear and refracts the page behind it.
    setTint(hex, solid = false) {
      tint.set(hex); opaque = solid; paint.set(solid ? hex : '#ffffff');
      for (const key of ['front','temples']) { materials[key].transmission = solid ? 0 : 1; materials[key].roughness = solid ? .3 : .045; materials[key].clearcoatRoughness = solid ? .14 : .03; materials[key].envMapIntensity = solid ? 1.15 : 1.5; materials[key].needsUpdate = true; }
    }
  };
}

// Dark-field studio: bright strips for highlights, dark cards so clear plastic keeps an edge.
export function studioEnvironment(renderer) {
  const scene = new THREE.Scene(), box = new THREE.BoxGeometry();
  const card = (color, power, position, scale) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power), side:THREE.DoubleSide})); m.position.set(...position); m.scale.set(...scale); m.lookAt(0,0,0); scene.add(m); };
  const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({color:new THREE.Color(.42,.42,.44), side:THREE.BackSide})); room.scale.setScalar(20); scene.add(room);
  card('#fffaf0', 9, [-4,6,4], [5,1.2,.1]); card('#ffffff', 7, [6,2,3], [.7,6,.1]); card('#e8f6ff', 4, [-7,0,1], [.8,5,.1]);
  card('#ffffff', 3, [0,-7,2], [6,1,.1]); card('#ffffff', 5, [1,3,-7], [6,1,.1]);
  card('#000000', 1, [3,5,6], [1.4,3,.1]); card('#000000', 1, [-3,-3,6], [1.2,3,.1]); card('#050505', 1, [7,-3,-2], [2,5,.1]); card('#050505', 1, [-6,3,-4], [2,5,.1]);
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, .015); pmrem.dispose();
  return target.texture;
}
