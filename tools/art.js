// Development tool: renders the acetate illustrations in public/assets/art.
// Run `npm run dev`, open /tools/art.html and call window.shoot(id) for a WebP data URL.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {acetate, steel, studioEnvironment} from '../src/world/glasses.js';
const renderer = new THREE.WebGLRenderer({canvas:document.querySelector('canvas'), antialias:true, preserveDrawingBuffer:true});
renderer.setSize(1500, 1000, false); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const env = studioEnvironment(renderer);
const worlds = {marigold:'#ffb21a', river:'#0b5a50', ice:'#bfe0e8'};
const clear = o => acetate({thickness:.5, attenuationDistance:2.2, ...o}), V = (...p) => new THREE.Vector3(...p);
const mesh = (g, m, p = [0,0,0], r = [0,0,0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; return o; };
const box = (w,h,d,r = .08) => new RoundedBoxGeometry(w,h,d,8,r);
const tube = (points, r, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V(...p)), closed), 160, r, 24, closed);
const pin = (p, s = 1, r = [Math.PI/2,0,0]) => mesh(new THREE.CylinderGeometry(.055*s,.055*s,.05,28), steel(), p, r);
const builders = {
  'google-ads':['marigold', g => { [.8,1.35,2.05].forEach((h,i) => { g.add(mesh(box(.5,h,.5,.1), clear(), [.35+i*.68,-1+h/2,0]), pin([.35+i*.68,-1+h-.14,.27])); });
    const horn = new THREE.LatheGeometry([[.16,-.8],[.2,-.4],[.34,0],[.62,.35],[.98,.55],[1.02,.6],[.95,.6],[.58,.42],[.28,.08],[.1,-.4]].map(p => new THREE.Vector2(...p)), 72);
    g.add(mesh(horn, clear(), [-1.05,.1,.1], [0,0,-1.15]), mesh(new THREE.CylinderGeometry(.17,.17,.12,32), steel(), [-1.83,-.24,.1], [0,0,-1.15]), mesh(tube([[-1.6,-.35,.1],[-1.55,-.85,.1],[-1.3,-.95,.1],[-1.2,-.3,.1]],.06), clear())); }],
  'callrail':['river', g => { g.add(mesh(tube([[-1.35,.05,0],[-.9,.55,0],[0,.75,0],[.9,.55,0],[1.35,.05,0]],.24), clear()));
    [-1,1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(.46,.52,.34,56), clear(), [s*1.42,-.1,0], [0,0,s*.35]), mesh(new THREE.CylinderGeometry(.3,.3,.03,40), steel(), [s*1.49,-.29,0], [0,0,s*.35])));
    const coil = Array.from({length:130},(_,i)=>{const t=i/129;return [-1.3+t*2.7+Math.cos(t*58)*.13,-.75-Math.sin(t*3.1)*.38+Math.sin(t*58)*.13,.05+Math.cos(t*58)*.1]}); g.add(mesh(tube(coil,.035), clear())); }],
  'conference-plugin':['ice', g => { for(let i=0;i<5;i++) g.add(mesh(box(1.5,2,.05,.02), clear({thickness:.16}), [-.55+i*.2,0,-.35+i*.13], [0,0,.24-i*.12]));
    g.add(mesh(new THREE.TorusGeometry(.56,.085,28,80), clear(), [.62,-.3,.62]), mesh(new THREE.SphereGeometry(.52,48,32), clear({thickness:.3}), [.62,-.3,.6]), mesh(tube([[1.02,-.72,.62],[1.55,-1.25,.62]],.085), clear()), pin([1.05,-.74,.7],1.2), mesh(box(.5,.18,.75,.05), steel(), [-.15,1.02,0], [0,0,.05])); g.children[6].scale.z=.18; }],
  'ai-blog-engine':['marigold', g => { g.add(mesh(new THREE.SphereGeometry(.55,64,48), clear(), [-1.35,0,0]), mesh(new THREE.SphereGeometry(.16,32,24), steel(), [-1.35,0,0]));
    for(let i=0;i<5;i++){const y=(i-2)*.52;g.add(mesh(tube([[-.95,(i-2)*.09,0],[-.35,(i-2)*.12,0],[.35,y,0],[1.1,y,0]],.09), clear()), mesh(box(.42,.36,.2,.07), clear(), [1.38,y,0]), pin([1.38,y,.12],.8));} }],
  'seo-duplicate-fixer':['river', g => { const s=new THREE.Shape();s.moveTo(-.6,-1.1);s.lineTo(.6,-1.1);s.quadraticCurveTo(.72,-1.1,.72,-.98);s.lineTo(.72,.55);s.lineTo(.28,1.1);s.lineTo(-.28,1.1);s.lineTo(-.72,.55);s.lineTo(-.72,-.98);s.quadraticCurveTo(-.72,-1.1,-.6,-1.1);
    const h=new THREE.Path();h.absarc(0,.7,.13,0,Math.PI*2,true);s.holes.push(h);const geo=new THREE.ExtrudeGeometry(s,{depth:.14,bevelSize:.04,bevelThickness:.04,bevelSegments:5,curveSegments:32});
    g.add(mesh(geo,clear(),[-.5,-.1,-.35],[0,0,.14]),mesh(geo,clear(),[.55,.1,.35],[0,-.2,-.22]),mesh(new THREE.TorusGeometry(.14,.03,16,48),steel(),[-.6,.6,-.2]),mesh(new THREE.TorusGeometry(.14,.03,16,48),steel(),[.7,.78,.5]),mesh(tube([[-.6,.62,-.2],[-.4,1.35,0],[.35,1.4,.3],[.7,.8,.5]],.028),steel())); }],
  'local-news-chittagong':['ice', g => { for(let i=0;i<4;i++) g.add(mesh(box(.85,1.7,.06,.025), clear({thickness:.2}), [-1.2+i*.8,-.85,0], [-1.25,(i%2?1:-1)*.22,0]));
    const p=new THREE.LatheGeometry([[0,-1],[.1,-.82],[.3,-.4],[.56,.0],[.66,.32],[.56,.68],[.3,.9],[0,.96]].map(p=>new THREE.Vector2(...p)),72); g.add(mesh(p,clear(),[.15,.25,.2]),mesh(new THREE.SphereGeometry(.24,40,32),steel(),[.15,.58,.2])); }],
  'iot-environment-monitor':['marigold', g => { g.add(mesh(box(2.6,1.5,.14,.06), clear(), [0,-.25,0]), mesh(box(.62,.62,.12,.03), steel(), [-.55,-.25,.13]));
    for(let i=0;i<9;i++) g.add(pin([-1.08+i*.27,-.87,.08],.7),pin([-1.08+i*.27,.37,.08],.7)); g.add(mesh(tube([[.45,-.55,.24],[.45,.95,.24]],.13),clear()),mesh(new THREE.SphereGeometry(.24,40,32),clear(),[.45,-.6,.24]),mesh(tube([[.45,-.6,.24],[.45,.5,.24]],.045),steel()));
    const d=new THREE.LatheGeometry([[0,-.36],[.22,-.3],[.34,-.08],[.28,.14],[.12,.4],[0,.62]].map(p=>new THREE.Vector2(...p)),64);g.add(mesh(d,clear(),[.98,.05,.35])); }],
  'zplaza':['river', g => { for(let i=0;i<6;i++){const x=-1.25+i*.5;g.add(mesh(box(.47,.9,.1,.05),clear(),[x,.72,.22],[-.7,0,0]),mesh(new THREE.CylinderGeometry(.235,.235,.1,40,1,false,Math.PI/2,Math.PI),clear(),[x,.36,.52],[Math.PI/2,0,0]),pin([x,.4,.6],.7));}
    g.add(mesh(box(2.9,.5,.8,.08),clear(),[0,-.9,.1])); [-1.3,1.3].forEach(x=>g.add(mesh(tube([[x,-.7,-.1],[x,.7,-.1]],.07),clear()))); [-.7,0,.7].forEach(x=>g.add(mesh(new THREE.SphereGeometry(.22,40,32),clear(),[x,-.45,.15]))); }],
  'daily-grind':['ice', g => { const gear=(r,n)=>{const s=new THREE.Shape();for(let i=0;i<=n*4;i++){const a=i/(n*4)*Math.PI*2,k=i%4<2?r:r*.83;s[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k)}const h=new THREE.Path();h.absarc(0,0,r*.3,0,Math.PI*2,true);s.holes.push(h);return new THREE.ExtrudeGeometry(s,{depth:.3,bevelSize:.035,bevelThickness:.05,bevelSegments:5,curveSegments:40})};
    g.add(mesh(gear(1.02,13),clear(),[-.6,-.15,-.15]),mesh(gear(.68,9),clear(),[.98,.42,-.1],[0,0,.2]),mesh(new THREE.CylinderGeometry(.27,.27,.5,48),steel(),[-.6,-.15,0],[Math.PI/2,0,0]),mesh(new THREE.CylinderGeometry(.18,.18,.5,48),steel(),[.98,.42,.05],[Math.PI/2,0,0])); }]
};
window.ids = Object.keys(builders);
window.draw = id => {
  const scene = new THREE.Scene(), [world, build] = builders[id], color = new THREE.Color(worlds[world]); scene.background = color; scene.environment = env; scene.environmentRotation.y = .4;
  const camera = new THREE.PerspectiveCamera(26, 1.5, .1, 50); camera.position.set(0, .25, 8.6); camera.lookAt(0, 0, 0);
  const g = new THREE.Group(); build(g); g.rotation.set(.16, -.38, 0); scene.add(g);
  // A backdrop that keeps its exact colour and only darkens where the shadow falls.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({color:0x000000, toneMapped:false})); wall.receiveShadow = true; wall.position.z = -1.9;
  wall.material.transparent = false; wall.material.blending = THREE.NoBlending;
  const deep = color.clone().multiply(new THREE.Color(world === 'marigold' ? '#e8a46a' : world === 'river' ? '#6f9a94' : '#8fbccb'));
  wall.material.onBeforeCompile = shader => { shader.uniforms.uBase = {value:color}; shader.uniforms.uDeep = {value:deep}; shader.fragmentShader = 'uniform vec3 uBase,uDeep;\n' + shader.fragmentShader.replace(/gl_FragColor = vec4\([^;]*;/, 'gl_FragColor = vec4( mix( uDeep, uBase, getShadowMask() ), 1.0 );'); };
  scene.add(wall);
  const sun = new THREE.DirectionalLight('#fff4da', 3); sun.position.set(-4, 5, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.camera.left = sun.shadow.camera.bottom = -5; sun.shadow.camera.right = sun.shadow.camera.top = 5; scene.add(sun);
  renderer.render(scene, camera);
};
window.shoot = id => { draw(id); return renderer.domElement.toDataURL('image/webp', .86); };
draw(ids[0]);
