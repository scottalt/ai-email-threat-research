import {limited} from './surfaces.js'
import {nightShift} from './night-shift.js'
import {relay,evidence} from './relay.js'
import {rackParts} from './rack.js'
import {documentArt} from './documents.js'
import {deskChair} from './chair.js'
import {operator} from './operator.js'
import './office.css'
import { finishes } from './office-finish.js'
import {
  Shape, ExtrudeGeometry, SpotLight, Group, InstancedMesh, BoxGeometry, Matrix4, Color,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  TorusGeometry, SphereGeometry,
  CylinderGeometry,
  MathUtils,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
  Vector2,
  DodecahedronGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  WebGLCubeRenderTarget,
  LinearMipmapLinearFilter,
  CubeCamera,
  PerspectiveCamera,
} from 'three'
export function* buildOffice({
  deskAction,print,
  scene,
  group,
  glass, desktop, quality,
  finish,
  texture,
  put,
  box,
  mesh,
  cyl,
  mat,
  black,
  brass,
  desk,
  root,
  still,
  refresh,
  react,
  send,
  remember,
  memory,
  powered,
  renderer,
}) {
  // The desk can render between batches. Never expose half-built geometry
  // or add the office lights to the login camera.
  const C = put(new Group(), 0, 0, 0)
  C.visible = false
  const w = (e, t, n, r = 0, i = C) => {
      let a = put(new Group(), e, t, n, i)
      return ((a.rotation.y = r), a)
    },
    T = (e, t, n, r, i, a, o, c, l = 0) => box(a, o, c, t, n, r, i, l, e),
    E = (e, t, n, r, i, a, o) => cyl(a, a, o, t, n, r, i, e),
    D = (e) => new MeshBasicMaterial({ color: e }),
    {
      grain: O,
      patch: k,
      frost: A,
      dressDoor: j,
      iron: M,
      nickel: N,
      ebonite: P,
      enamel: F,
      wallShade, woolMap, carpetShade,
      ceiling: L,
    } = finishes({
      texture: texture,
      finish: finish,
      mat: mat,
      mesh: mesh,
      put: put,
      block: T,
      rod: E,
      annex: C,
    }),
    R = mat(0xa6abb0, { ...finish.scannedPlaster(),aoMap:wallShade,roughness:.96 }),
    z = mat(0xffdfb8, { ...finish.wornWood(),roughness:.83 }),
    ee = F,
    B = mat(0xb69864),
    V = mat(0x9d3823),
    te = D(8978389),
    H = D(0xffaf52),
    U = D(0xffefd1)
  function ne(e, t, n, a, o, s, l, d = `#e3d8b9`, f = `#28231e`, p = !1) {
    let m = o < 1 ? 384 : s>1 ? 1280 : 768,
      h = texture(m, Math.round((m * s) / o), (e) => {
        e.scale(m / 768, m / 768)
        let t = (e.canvas.height * 768) / m
        if (((e.fillStyle = d), e.fillRect(0, 0, 768, t), o > 1.2 && s > 1)) {
          let n = e.createLinearGradient(0, 0, 768, 0)
          for (let [e, t] of [
            [0, `#41210a55`],
            [0.06, `#ad762a09`],
            [0.48, `#39211200`],
            [0.5, `#85674a1a`],
            [0.51, `#ffffef3c`],
            [1, `#8e602d36`],
          ])
            n.addColorStop(e, t)
          if (((e.fillStyle = n), e.fillRect(0, 0, 768, t), !p)) {
            ;((e.fillStyle = `#7d39294f`),
              e.fillRect(37, t / l.length, 690, 3),
              (e.fillStyle = `#3b2e2014`))
            for (let n = 60; n < t; n += 22) e.fillRect(38, n, 686, 1)
          }
          O(e, 20)
          if(!p&&documentArt(e,t,l))return
        }
        p &&
          finish.city.image &&
          e.drawImage(
            finish.city.image,
            l[0] === `AERIAL 4` ? 970 : 550,
            80,
            700,
            536,
            28,
            28,
            712,
            t * 0.64,
          )
        let n = p ? t * 0.71 : 0
        l.forEach((r, i) => {
          ;((e.fillStyle = i === 0 && d === `#e3d8b9` ? `#95341f` : f),
            (e.font =
              `bold ` +
              Math.min(i ? 57 : 76, ((t - n) / l.length) * 0.66) +
              `px monospace`),
            l.length === 1 && r.length === 1
              ? ((e.fillStyle = `#271d15`),
                (e.font = `bold 512px monospace`),
                e.fillText(r, 226, t * 0.77))
              : e.fillText(r, 42, n + ((i + 0.73) * (t - n)) / l.length, 685))
        })
        for (let n = 0; n < 2500; n++)
          ((e.fillStyle = `#241f1610`),
            e.fillRect((n * 121.8) % 768, (n * 48.9) % t, 3, 3))
      })
    h.anisotropy=8
    const page=new PlaneGeometry(o,s,16,16)
    if(s>1&&o>1.2&&s<2&&o<2&&!l[0].startsWith("DISK")){
      const pos=page.attributes.position
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i)/o,y=pos.getY(i)/s
        pos.setZ(i,.082*(.5-y)**4*(.55+x)+.008*Math.cos(14*x+3*y))
      }
      page.computeVertexNormals()
    }
    return mesh(
      page,
      s>2 ? new MeshBasicMaterial({map:h,color:0xece3d5}) : mat(0xffffff, { map: h, side:2, roughness:p?.43:.93, emissiveMap: h, emissive: 3617842 }),
      t,
      n,
      a,
      e,
    )
  }
  yield
  let re = w(-12, 0, 7, Math.PI / 2),
    ie = w(12, 0, 7, -Math.PI / 2),
    ae = w(0, 0, 18, Math.PI)
  Object.assign(L,finish.bounce('ceiling'))
  ;(T(
    C,
    mat(0xe1f3ff, { ...finish.carpet,...finish.bounce('floor'), aoMap:carpetShade, aoMapIntensity:1, roughness: .97 }),
    0,
    -7.14,
    6,
    24,
    0.25,
    24,
  ),
    T(C, L, 0, 7, 6, 24, 0.2, 24))
  for (let e of [re, ie, ae]) {
    const wall=Object.assign(R.clone(),finish.bounce(e===re?'files':e===ie?'rack':'door'))
    ;(T(e, wall, 0, 0, 0, 25, 14, 0.24), T(e, M, 0, -4.73, 0.14, 25, 4.6, 0.1))
    for (let t of [-6.76, -2.38, 6.67]) T(e, black, 0, t, 0.24, 25, 0.17, 0.17)
    for (let t = -10; t <= 10; t += 2)
      T(e, black, t, -4.6, 0.2, 0.032, 4.35, 0.03)
  }
  for (let e = -8; e <= 8; e += 4) T(C, M, e, 6.86, 6, 0.04, 0.09, 24)
  for (let e = -2; e <= 14; e += 4) T(C, M, 0, 6.86, e, 24, 0.09, 0.04)
  for (let e of [-6, 6]) {
    let t = k(C, e, 6.76, 8, 7, 11, e < 0 ? 0xffc978 : 8970239, 0.41, !0)
    t.rotation.x = Math.PI / 2
    let n = k(C, e, 6.19, 8, 3.5, 8, e < 0 ? 0xffde91 : 0xb2faff, 0.43, !0)
    n.rotation.x = Math.PI / 2
    for (let t of [5.25, 10.75]) T(C, N, e, 6.28, t, 1.52, 0.16, 0.16, 0.03)
    T(C, M, e, 6.56, 8, 1.6, 0.46, 6)
    for (let t of [-0.38, 0.38]) T(C, U, e + t, 6.29, 8, 0.26, 0.11, 5.7)
    T(C, M, e, 6.1, 15, 1.8, 1.2, 6)
    for (let t = 0; t < 12; t++)
      T(C, black, e, 5.64 + t * 0.08, 11.98, 1.68, 0.036, 0.05)
  }
  // Finish the perimeter where the acoustic tiles meet the wall panels.
  for(const wall of [re,ie,ae]){
    T(wall,P,0,6.82,.21,24,.19,.28)
    T(wall,M,0,-6.9,.234,24,.24,.18)
    T(wall,N,0,-2.297,.266,24,.025,.065)
    for(const x of [-11.68,11.68])T(wall,M,x,-.03,.21,.15,13.8,.19)
  }
  yield
  const duct=ventsMaterial()
  for(const x of [-6,6]){
    T(C,P,x,5.489,14.6,1.52,.05,3.94)
    T(C,duct,x,5.45,14.6,1.41,.036,3.75)
    for(const z of [12.5,16.7])T(C,N,x,6.14,z,1.844,1.35,.052)
    for(const side of [-1,1])T(C,N,x+side*.76,6.29,8,.045,.18,5.63)
  }
  function ventsMaterial(){
    const map=texture(256,512,c=>{
      c.fillStyle='#1a2022';c.fillRect(0,0,256,512)
      for(let y=5;y<503;y+=15){
        c.fillStyle='#728084';c.fillRect(6,y,244,6)
        c.fillStyle='#c8c8b5';c.fillRect(6,y,244,1)
      }
    })
    return mat(0xffffff,{map,metalness:.36,roughness:.65})
  }
  E(C,M,0,6.8,8,.41,.2)
  E(C,brass,0,6.69,8,.23,.072)
  const penumbra=texture(384,384,c=>{
    c.translate(192,192);c.filter='blur(11px)';c.fillStyle='#130f12'
    for(let i=0;i<4;i++){
      c.fillRect(14,-13,143,26)
      c.rotate(Math.PI/2)
    }
    c.beginPath();c.arc(0,0,25,0,7);c.fill()
  })
  const fanShade=mesh(new PlaneGeometry(9,9),new MeshBasicMaterial({
    map:penumbra,transparent:true,opacity:.124,depthWrite:false
  }),0,-6.996,8,C)
  fanShade.rotation.x=-Math.PI/2
  let oe = w(0, 5.37, 8)
  ;(E(oe, black, 0, 0.8, 0, 0.085, 1.62), E(oe, brass, 0, 0, 0, 0.52, 0.52))
  for (let e = 0; e < 4; e++)
    T(w(0, 0, 0, (e * Math.PI) / 2, oe), z, 1.86, 0, 0, 3, 0.08, 0.55, 0.035)
  for (let [e, t, n, r] of [
    [0.26, 0.54, 0.07, N],
    [-0.23, 0.56, 0.065, N],
    [-0.32, 0.43, 0.12, P],
    [-0.4, 0.25, 0.062, N],
    [1.27, 0.35, 0.21, M],
  ])
    E(oe, r, 0, e, 0, t, n)
  for (let e = 0; e < 4; e++) {
    let t = w(0, 0, 0, (e * Math.PI) / 2, oe)
    T(t, N, 0.82, -0.07, 0, 0.93, 0.09, 0.22, 0.03)
    for (let e of [-0.085, 0.085]) E(t, P, 1.18, -0.119, e, 0.032, 0.021)
  }
  // One cached shadow projection per overhead fitting. The cool light
  // grazes the rack; the warm beam crosses the desk and chair.
  yield
  let entering=false
  const roomKeys=[]
  function overhead(color,power,x,z,tx,ty,tz,angle){
    const spot=put(new SpotLight(color,power,23,angle,.72,2),x,5.96,z,C)
    spot.target=w(tx,ty,tz)
    spot.castShadow=true
    const size=renderer.getPixelRatio()<1?512:innerWidth<800?768:1536
    spot.shadow.mapSize.set(size,size)
    spot.shadow.camera.near=.35
    spot.shadow.normalBias=.018
    spot.shadow.bias=-.00018
    spot.shadow.radius=3.4
    roomKeys.push(spot)
  }
  overhead(0xffcf91,186,-5.88,8.1,-1,-4.7,5.4,1.06)
  overhead(0xa3dfff,135,5.8,7.8,8.46,-1.65,11.3,.99)
  put(new PointLight(0xffc78e,11,9),-1.25,-2.9,15.88,C)
  put(new PointLight(0x8bcfea,16,10),4.8,1.7,10.8,C)
  let se = w(-2, 1.1, 0.24, 0, re)
  ;(T(se, z, 0, 0, 0, 8, 4.5, 0.25, 0.06),
    T(se, mat(0xb17b46, { ...finish.leather }), 0, 0, 0.15, 7.7, 4.2, 0.06),
    k(re, -1.94, 0.94, 0.135, 11.55, 6.46, 0xffffff, 0.86, !1, !0),
    k(re, -2, 2.91, 0.41, 8.25, 3.4, 0xffcb74, 0.09),
    [
      [`MISSING`, `Shift engineer`, `Last seen 03:12`, `Access revoked`],
      [`NORTH RELAY`],
      [`DECEMBER`, ` 9 10 11 12 13`, `16 17 18 19 20`, `23 24 25 26 27`],
      [`LOCAL NEWS`, `Blackout hits`, `Midtown tower`, `No injuries`],
      [`TEST 86`, `VOICE • PASS`, `RECALL • FAIL`],
      [`AERIAL 4`],
    ].forEach((e, t) => {
      let n = w((t % 3) * 2.32 - 2.32, t < 3 ? 0.99 : -0.97, 0.21, 0, se)
      ;((n.rotation.z = 0.13 * Math.sin(t * 4 + 1)),
        (n.position.x += 0.13 * Math.cos(t * 1.9)),
        (n.position.y += 0.066 * Math.sin(t * 3.7)),
        k(n, 0.034, -0.056, -0.012, 2.64, 2.38, 0xffffff, 0.94, !1, !0),
        ne(n, 0, 0, 0, 1.92, 1.69, e, void 0, void 0, t === 1 || t === 5),
        (E(n, V, 0, 0.73, 0.04, 0.064, 0.08).rotation.x = 1.57),
        t === 2 &&
          mesh(new TorusGeometry(0.14, 0.016, 6, 32), V, 0.02, -0.19, 0.02, n))
    }))
  let ce = []
  for (let e = 0; e < 3; e++) {
    let t = w(e * 2.47 - 4.47, -4.36, 1.59, 0, re)
    T(t, M, 0, 0, 0, 2.44, 5.25, 2.85, 0.06)
    T(t,P,0,0,1.427,2.37,5.09,.023,.009)
    T(t,N,0,2.596,.01,2.47,.072,2.92,.029)
    k(t,0,-2.635,.35,3.8,4.8,0xffffff,.86,true,true)
    for (let n = 0; n < 3; n++) {
      let r = w(0, 1.68 - n * 1.68, 1.46, 0, t)
      ;(ce.push(r),
        T(r, N, 0, 0.29, 0.084, 1.18, 0.442, 0.01, 0.004),
        k(r, 0, -0.295, 0.087, 1.4, 0.39, 0xffffff, 0.78, !1, !0))
      for (let e of [-0.385, 0.385])
        T(r, N, e, -0.21, 0.17, 0.099, 0.17, 0.22, 0.024)
      ;((E(r, N, 0.92, 0.49, 0.11, 0.077, 0.057).rotation.x = 1.57),
        T(r, M, 0, 0, 0, 2.31, 1.58, 0.16, 0.046),
        T(r, P, .92,.49,.142,.02,.091,.012),
        T(r, N, 0,.744,.081,2.20,.012,.011),
        T(r, P, 0,-.743,.081,2.20,.027,.011),
        T(r, brass, 0, -0.21, 0.17, 0.86, 0.12, 0.23, 0.038),
        ne(r, 0, 0.29, 0.091, 1.06, 0.35, [`ARC / 0` + (n + e * 3 + 1)]),
        T(r, black, 0, -0.6, -1.18, 2.13, 0.12, 2.3))
      for (let e = 0; e < 10; e++)
        T(r, e % 3 ? B : V, 0, 0, -0.27 - e * 0.19, 2, 1.32, 0.097)
    }
  }
  yield
  let le = w(0, -1.42, 0.28, 0, ae)
  ;(T(le, black, 0, 0, 0, 5.9, 11.23, 0.38),
    T(le, mat(0xf4d2b2,{...finish.wornWood(),roughnessMap:null,roughness:.74,normalScale:new Vector2(.25,.25)}), 0, 0, 0.2, 5.46, 10.95, 0.18),
    j(le, ae),
    T(le, new MeshBasicMaterial({ map: A }), 0, 1.84, 0.31, 4.62, 5.36, 0.08))
  let ue = mesh(
    new PlaneGeometry(2.2, 4.9),
    new MeshBasicMaterial({
      transparent: !0,
      depthWrite: !1,
      map: texture(160, 320, (e) => {
        ;((e.filter = `blur(9px)`),
          (e.fillStyle = `#322421b3`),
          e.beginPath(),
          e.ellipse(80, 81, 37, 49, 0, 0, 7),
          e.fill(),
          e.fillRect(17, 129, 126, 210))
      }),
    }),
    0,
    1.67,
    0.374,
    le,
  )
  let latch
  ;(ne(le, 0, 1.95, 0.4, 3.8, 0.92, [`SIGNALS   /   06`], `#33332d`, `#ffdb95`),
    ((latch=E(le, brass, 2.16, -1.84, 0.54, 0.23, 0.36)).rotation.x = 1.57),
    T(le, U, 0, -5.48, 0.33, 5.3, 0.048, 0.2),
    put(new PointLight(0xffae6e, 20, 9), -0.7, 2.2, 3.3, le))
  T(le,brass,0,1.95,.372,3.88,.99,.04,.019)
  for(const x of [-1.85,1.85])E(le,N,x,1.95,.41,.036,.032).rotation.x=Math.PI/2
  yield
  let W = w(-5.6, -6.87, 1.75, 0, ae)
  ;(E(W, z, 0, 4, 0, 0.12, 8), E(W, M, 0, 0.1, 0, 1, 0.18))
  for (let e = -1; e <= 1; e++)
    E(W, z, e * 0.53, 7.1, 0, 0.084, 1.9).rotation.z = -e * 1.1
  // Wool overcoat draped from the left peg. Vary the width and the
  // depth independently through the shoulders, waist, and flared hem.
  const fine=innerWidth>=800&&(navigator.deviceMemory||8)>=4
  const fabric={...finish.cloth,map:woolMap,roughness:.96,side:2,normalScale:new Vector2(.74,.74)}
  const wool=fine?new MeshPhysicalMaterial({...fabric,color:0x73828d,sheen:.28,sheenColor:0x90a0a4,sheenRoughness:.81}):mat(0x73828d,fabric)
  const binding=mat(0x293135,{...finish.cloth,roughness:.92})
  const coat=w(.69,4.72,0,.34,W)
  const drape=new CylinderGeometry(1,1,4.78,fine?160:112,fine?86:54,true)
  const pos=drape.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x)
    const collar=MathUtils.smoothstep(y,1.96,2.39)
    const shoulders=Math.exp(-((y-1.79)**2)/.37)
    const gather=Math.exp(-((y-1.58)**2)/.19)
    const pull=Math.sin(8*a-y*2.1)*.22
    const folds=.053*Math.sin(12*a+y*.41+pull)+.036*Math.sin(7*a-y*.93)
      +.014*Math.sin(23*a+y*.65)+gather*.022*Math.sin(y*19+7*a)
    const width=.77+.21*shoulders+.21*Math.max(0,-y/2.39)-.51*collar+folds
    pos.setXYZ(i,x*width,y+.042*Math.sin(5*a+y),z*(.403+folds+.1*shoulders-.14*collar))
  }
  drape.computeVertexNormals();mesh(drape,wool,0,0,0,coat)
  E(coat,binding,0,2.298,0,.319,.182).scale.z=.76
  mesh(new TorusGeometry(.29,.048,12,52),wool,0,2.375,0,coat).rotation.x=Math.PI/2
  E(coat,P,0,2.378,0,.252,.018).scale.z=.87
  E(W,M,0,-.027,0,1.06,.21)
  const seam=(pts,r=.013,m=binding)=>mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(v=>new Vector3(...v))),32,r,8),m,0,0,0,coat)
  function lapel(points,side,material,offset){
    const path=new Shape(points.map(([x,y])=>new Vector2(x*side,y)))
    const geo=new ExtrudeGeometry(path,{depth:.025,bevelSize:.014,bevelThickness:.013,bevelSegments:3})
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i)
      p.setZ(i,p.getZ(i)+offset-.31*x*x-.37*Math.max(0,y-1.91))
    }
    geo.computeVertexNormals()
    mesh(geo,material,0,0,0,coat)
  }
  for(const side of [-1,1]){
    const arm=new CylinderGeometry(.285,.195,3.16,fine?64:44,fine?68:32)
    const v=arm.attributes.position
    for(let i=0;i<v.count;i++){
      const y=v.getY(i),x=v.getX(i),z=v.getZ(i)
      const elbow=Math.exp(-((y+.23)**2)/.25)
      const f=1+(.027+.084*elbow)*Math.sin(17*y+x*9+side*z*4)+.047*Math.sin(7*Math.atan2(x,z)+y*2)
      v.setXYZ(i,v.getX(i)*f+side*(.98-.075*y),y+.25,v.getZ(i)*f+.15+.075*Math.cos(y*2))
    }
    arm.computeVertexNormals();mesh(arm,wool,0,0,0,coat)
    mesh(new SphereGeometry(1,fine?40:24,20),wool,side*.745,1.76,.012,coat).scale.set(.424,.321,.339)
    E(coat,binding,side*1.085,-1.205,.094,.213,.162).rotation.z=side*.07
    lapel([[.02,.82],[.12,1.38],[.35,2.19],[.68,1.84],[.47,1.82],[.64,1.7]],side,binding,.56)
    lapel([[.17,2.38],[.39,2.28],[.676,1.925],[.28,1.82]],side,wool,.627)
    seam([[.038*side,.87,.583],[.317*side,1.29,.554],[.615*side,1.7,.47]],.009,wool)
    seam([[.24*side,2.34,.38],[.51*side,2.15,.47],[.645*side,1.93,.518]],.011,binding)
    seam([[side*.61,-.2,.352],[side*.49,-.46,.426],[side*.35,-.72,.49]],.046)
    seam([[side*.65,-.2,.343],[side*.53,-.46,.436],[side*.39,-.72,.48]],.013,N)
    for(let i=0;i<3;i++)E(coat,brass,side*1.076,-1.26+.11*i,.312,.029,.026).rotation.x=Math.PI/2
  }
  seam([[.055,1.01,.467],[.062,.05,.482],[.078,-1.35,.459],[.11,-2.36,.451]])
  for(let i=0;i<5;i++)E(coat,brass,-.028,.968-i*.53,.488,.063,.046).rotation.x=Math.PI/2
  const pocketCard=T(coat,ee,.473,-.278,.46,.296,.31,.017,.006)
  pocketCard.rotation.z=-.37
  T(coat,binding,.474,-.475,.491,.531,.239,.061,.022).rotation.z=-.37
  k(W,.65,5.02,-.33,3.16,6.2,0xffffff,.58,false,true)
  yield
  const clock=nightShift({back:ae,right:ie,left:re,coat,texture,mat,mesh,group:w,box:T,rod:E,
    dark:P,brass,wood:z,cloth:finish.cloth,shade:k})
  yield
  let me = texture(128, 256, (e) => {
    for (let t = 0; t < 256; t++) {
      let n = 21 + t * 0.17,
        r = e.createLinearGradient(64 - n, 0, 64 + n, 0)
      ;(r.addColorStop(0, `#ffeece00`),
        r.addColorStop(0.5, `#ffeece`),
        r.addColorStop(1, `#ffeece00`),
        (e.globalAlpha = 0.19 * (1 - t / 256) ** 2),
        (e.fillStyle = r),
        e.fillRect(0, t, 128, 1))
    }
  })
  for (let e of [-6, 6])
    put(
      new Sprite(new SpriteMaterial({ map: me, depthWrite: !1, blending: 2 })),
      e,
      1.9,
      8,
      C,
    ).scale.set(7, 8.6, 1)
  const grille=texture(1024,320,c=>{
    c.scale(2,2)
    c.fillStyle='#1a2225';c.fillRect(0,0,512,160)
    for(let y=10;y<155;y+=15)for(let x=9;x<506;x+=16){
      c.fillStyle='#667170';c.fillRect(x,y+1,10,9)
      c.fillStyle='#05090b';c.fillRect(x,y,10,8)
    }
  })
  const vents=mat(0xc9cfc9,{map:grille,bumpMap:grille,bumpScale:.18,roughness:.67,metalness:.23})
  const casework=mat(0xcddbe4,{...finish.panel,roughness:.86,metalness:.26})
  yield
  const rack=rackParts(texture,mat,finish)
  const banks=[]
  let blink=-1
  for (let e = 0; e < 2; e++) {
    yield
    let t = w(1.6 + e * 3.55, -1.6, 1.9, 0, ie)
    rack.fit(t,N,P)
    k(t,0,-5.398,1.52,4.46,2.69,0xffffff,.93,true,true)
    k(t,0,.3,1.94,3.65,9.6,0x517fb2,.065)
    const bank=new InstancedMesh(new BoxGeometry(.08,.048,.03),D(0xffffff),104)
    t.add(bank)
    banks.push(bank)
    T(t, casework, 0, 0, 0, 3.47, 10.66, 3.5, 0.08)
    T(t,P,0,-5.33,0,3.35,.165,3.44)
    for(const x of [-1.59,1.59]){
      T(t,P,x,0,1.77,.18,10.57,.085)
      T(t,N,x,5.19,1.81,.105,.073,.08)
    }
    for (let e of [-1.65, 1.65]) T(t, N, e, 0, 1.83, 0.055, 10.47, 0.083, 0.014)
    for (let e = 0; e < 13; e++) {
      let n = 4.78 - e * 0.79
      ;(T(t, rack.plates[e===12?3:e%3], 0, n, 1.78, 3.19, 0.72, 0.11, 0.03),
        k(
          t,
          0.49,
          n + 0.2,
          1.887,
          2.29,
          0.38,
          e % 3 ? 4259784 : 0xff8821,
          0.13,
        ))
      for (let e of [-1.48, 1.48])
        E(t, N, e, n, 1.855, 0.047, 0.047).rotation.x = Math.PI / 2
      ne(t, -0.99, n-.014, 1.85, 0.83, 0.265, [`RX / ` + String(e+1).padStart(2,"0")], `#151e21`, `#aec2b8`)
      rack.face(t,e,n,vents,P)
      for(let col=0;col<8;col++){
        bank.setMatrixAt(e*8+col,new Matrix4().makeTranslation(-.27+col*.217,n+.2,1.88))
        bank.setColorAt(e*8+col,col%3?te.color:H.color)
      }
    }
    for (let e=0;e<5;e++){
      const start=4.78-(e+2)*.79-.067,end=4.78-(11-e)*.79-.067
      for(const [x,y] of [[.8,start],[.36,end]]){
        E(t,N,x,y,1.897,.121,.08).rotation.x=Math.PI/2
        E(t,P,x,y,1.976,.084,.124).rotation.x=Math.PI/2
        E(t,e%2?V:B,x,y,2.044,.059,.065).rotation.x=Math.PI/2
      }
      mesh(
        new TubeGeometry(
          new CatmullRomCurve3(
            [
              [.8,start,2.01],[.8,start,2.15],
              [1.33+e*.066,start-.44,2.28],
              [1.39+e*.066,end+.17,2.39-e*.042],
              [.36,end-.105,2.19],[.36,end,2.01],
            ].map((e) => new Vector3(...e)),
          ),
          48,
          0.037,
          10,
        ),
        e % 2 ? V : B,
        0,
        0,
        0,
        t,
      )
  }
  }
  put(new PointLight(9487326, 9, 7), 0.3, -3.32, 5.84, C)
  yield
  let ge = w(3.6, -4.79, 3)
  for (let e of [-0.94, 0.94]) T(ge, N, e, 0, 1.782, 0.036, 4.02, 0.023)
  ne(ge, 0, 0.137, 1.782, 1.6, 0.28, [`TT  /  MODEL 86`], `#373f3d`, `#fae8bd`)
  for (let e = 0; e < 5; e++)
    T(ge, P, -1.081, -1.38 + e * 0.12, 0, 0.023, 0.064, 2.6)
  T(ge, ee, 0, 0, 0, 2.14, 4.33, 3.54, 0.08)
  for (let e = 0; e < 3; e++)
    (T(ge, black, 0, 1.6 - e * 0.48, 1.78, 1.81, 0.35, 0.08),
      T(ge, te, 0.65, 1.57 - e * 0.48, 1.83, 0.11, 0.044, 0.03))
  for (let e = 0; e < 3; e++)
    (T(ge, P, -0.18, 1.6 - e * 0.48, 1.83, 1.31, 0.26, 0.036, 0.015),
      T(ge, black, -0.18, 1.62 - e * 0.48, 1.853, 1.16, 0.039, 0.017),
      T(ge, N, 0.32, 1.52 - e * 0.48, 1.867, 0.148, 0.053, 0.04, 0.012),
      k(ge, 0.65, 1.57 - e * 0.48, 1.866, 0.31, 0.19, 9371587, 0.39))
  let et = w(0, -0.86, 1.82, 0, ge)
  E(et, black, 0, 0, 0, 0.82, 0.09).rotation.x = 1.57
  for (let e = 0; e < 7; e++) {
    let t = w(0, 0, 0.065, 0, et)
    ;((t.rotation.z = e * 0.898), T(t, M, 0.44, 0, 0, 0.63, 0.07, 0.05))
  }
  for (let e = 1; e < 6; e++)
    mesh(new TorusGeometry(e * 0.161, 0.018, 6, 42), N, 0, -0.86, 1.94, ge)
  for (let e of [-8, 8]) T(C, z, e, -4.7, 0.5, 0.45, 4.5, 8.3)
  E(ge, P, 0, -0.86, 1.95, 0.175, 0.06).rotation.x = Math.PI / 2
  for (let e of [-0.8, 0.8])
    for (let t of [-1.69, -0.04])
      E(ge, N, e, t, 1.799, 0.052, 0.049).rotation.x = Math.PI / 2
  let tt = w(0.42, -6.85, 4.12, -0.35)
  T(tt, P, 0,-.128,0,2.58,.07,.45)
  T(tt, ee, 0, 0, 0, 2.76, 0.22, 0.54, 0.04)
  for (let e = -2; e <= 2; e++) {
    let t = e * 0.51
    ;(T(tt, black, t, 0.16, 0, 0.32, 0.2, 0.34, 0.04),
      mesh(
        new TubeGeometry(
          new CatmullRomCurve3(
            [
              [t, 0.2, 0],
              [t + 0.25, 0.58, -0.26],
              [t * .89, .057, -.82],
              [e * .84, -.09, -1.69],
              [e*.88,.33,-2.68],
              [e * 0.64, 4.56, -4],
            ].map((e) => new Vector3(...e)),
          ),
          30,
          0.038,
          7,
        ),
        black,
        0,
        0,
        0,
        tt,
      ))
  }
  k(tt, 0, -0.151, 0, 4, 0.97, 0xffffff, 0.99, !0, !0)
  // Uneven folds, with ridges shared at coincident triangle vertices.
  yield
  const pulp=texture(512,512,c=>{
   c.fillStyle='#efe6d0';c.fillRect(0,0,512,512)
   c.fillStyle='#9f5146';c.fillRect(38,45,437,4)
   for(let row=0;row<18;row++){
    c.fillStyle='#675c53'
    for(let x=55;x<422-(row*39)%147;x+=19)c.fillRect(x,70+row*22,9+(x+row)%9,5)
   }
   for(let y=13;y<512;y+=29){
    c.fillStyle='#60594a';c.beginPath();c.arc(18,y,5,0,7);c.fill()
   }
   O(c,30)
  })
  const crumpled=mat(0xfff8ee,{map:pulp,normalMap:finish.plaster.normalMap,roughness:.94,flatShading:true})
  const scrap=mat(0xe2d6b7,{normalMap:finish.plaster.normalMap,roughness:1,flatShading:true})
  function crumple(radius,seed){
    const geo=new DodecahedronGeometry(radius,4),pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const crease=.85+.13*Math.sin(39*x+seed)*Math.cos(36*y)+.09*Math.sin(51*z-23*y+seed)
      pos.setXYZ(i,x*crease,y*(crease+.16),z*crease)
    }
    geo.computeVertexNormals()
    return geo
  }
  let nt = w(-3.24, -6, 4.4)
  E(nt,P,0,-.96,0,.63,.071)
  k(C,-3.24,-6.996,4.4,2.54,2.53,0xffffff,.92,true,true)
  const ribbed=texture(1024,448,c=>{
   c.fillStyle='#47565a';c.fillRect(0,0,1024,448)
   for(let x=0;x<1024;x+=32){
    const gradient=c.createLinearGradient(x,0,x+27,0)
    for(const [at,col] of [[0,'#637378'],[.25,'#3e5153'],[.76,'#344144'],[1,'#798580']])gradient.addColorStop(at,col)
    c.fillStyle=gradient;c.beginPath();c.roundRect(x,60,26,365,12);c.fill()
   }
   O(c,22)
  })
  mesh(
    new CylinderGeometry(0.92, 0.64, 2, 80, 1, !0),
    mat(0xc7d1d0, {
      side: 2,
      map:ribbed, bumpMap:ribbed, bumpScale:.09,
      normalMap: finish.alloy.normalMap,
      normalScale: new Vector2(0.21, 0.21),
      metalness: 0.34,
      roughness: 0.46,
    }),
    0,
    0,
    0,
    nt,
  )
  for (let e = 0; e < 7; e++)
    mesh(
      crumple(.32,e),
      e%3?crumpled:scrap,
      Math.sin(e * 4) * 0.42,
      0.33 + e * 0.054,
      Math.cos(e * 4) * 0.42,
      nt,
    )
  for (let e of [-0.91, 0.82, 1])
    mesh(
      new TorusGeometry(0.78 + e * 0.14, 0.034, 8, 48),
      M,
      0,
      e,
      0,
      nt,
    ).rotation.x = Math.PI / 2
  yield
  let q = mesh(crumple(.22,8), crumpled, -1, -6.797, 5.28, C),
    rt = w(-4.9, -3.06, 4.8)
  ;(T(rt, z, 0, 0, 0, 4.85, 1.1, 0.24, 0.05),
    T(rt, brass, 0, 0, 0.24, 1.42, 0.16, 0.29, 0.04),
    T(rt, z, 0, -0.47, -1.63, 4.73, 0.08, 3.1))
  for (let e = 0; e < 4; e++)
    T(rt, ee, e * 0.21, 0.01 - e * 0.08, -1.1, 2, 0.04, 1.41).rotation.y =
      0.13 * e
  for(const side of [-1,1]){
    T(rt,z,side*2.31,0,-1.61,.12,.9,3.09,.025)
    T(C,z,-4.9+side*2.51,-3.048,2.82,.17,1.22,3.79,.032)
    T(C,P,side*8,-6.938,.5,.51,.156,8.31)
  }
  T(rt,z,0,0,-3.14,4.63,.9,.11)
  T(C,z,-4.9,-3.669,2.82,5.18,.103,3.81)
  T(C,z,0,-2.91,-3.46,16,.92,.23)
  // An inset rail catches light along the leading edge of the walnut top.
  T(C,P,0,desk-.21,4.953,19.98,.036,.019,.006)
  T(C,brass,0,desk-.165,4.955,19.98,.013,.018,.005)
  for(const x of [-6.93,-5.98,-3.8,-2.85]){
    E(rt,N,x+4.9,.34,.135,.034,.024).rotation.x= Math.PI/2
  }
  k(rt,0,-.015,.13,2.9,.57,0xffffff,.52,false,true)
  T(rt,P,0,.008,.15,1.69,.32,.08,.033)
  T(rt,brass,0,.065,.32,1.52,.054,.16,.023)
  for(const x of [-.655,.655])T(rt,brass,x,.018,.216,.096,.153,.22,.021)
  let it = w(-7, desk, 2.6, 0.65)
  ;(k(it, 0, 0.014, 0.03, 4.31, 2.48, 0xffffff, 0.93, !0, !0),
    T(it, P, 0, 0.537, 0, 2.86, 0.07, 1.55, 0.033),
    T(it, P, 0, 0.28, 0, 2.95, 0.55, 1.64, 0.12))
  let at = w(-0.98, 0.74, 0, 0, it)
  T(at, M, 0, 0, 0, 0.43, 0.31, 1.59, 0.1)
  for (let e of [-0.69, 0.69]) E(at, black, 0, 0, e, 0.32, 0.41)
  for (let e = 0; e < 12; e++)
    T(
      it,
      ee,
      -0.23 + (e % 3) * 0.24,
      0.59,
      -0.28 + Math.floor(e / 3) * 0.24,
      0.19,
      0.08,
      0.18,.03,
    )
  for (let e of [-0.69, 0.69]) {
    ;(E(at, P, 0, 0.18, e, 0.299, 0.085), E(at, M, 0, 0.227, e, 0.24, 0.028))
    for (let t = 0; t < 8; t++)
      E(
        at,
        black,
        0.145 * Math.cos(t * 0.7854),
        0.246,
        e + 0.145 * Math.sin(t * 0.7854),
        0.027,
        0.013,
      )
  }
  ;(T(it, N, 0.89, 0.574, 0.14, 0.79, 0.027, 0.52, 0.011),
    (ne(it, 0.9, 0.591, 0.14, 0.73, 0.46, [
      `NIGHT LINE`,
      `EXT  06`,
    ]).rotation.x = -Math.PI / 2),
    T(it, V, 1.22, 0.583, -0.35, 0.16, 0.047, 0.09, 0.018))
  yield
  let ot = []
  for (let e = 0; e < 120; e++) {
    let t = e / 119
    ot.push(
      new Vector3(
        -0.94 - 1.01 * Math.sin(t * 2.64) + 0.046 * Math.cos(e * 1.3),
        0.7 - 0.59 * Math.sin(t * Math.PI) + 0.044 * Math.sin(e * 1.3),
        0.6 - t * 1.2,
      ),
    )
  }
  mesh(
    new TubeGeometry(new CatmullRomCurve3(ot), 180, 0.023, 6),
    black,
    0,
    0,
    0,
    it,
  )
  for (let e = 0; e < 12; e++) {
    let t = ne(
      it,
      -0.23 + (e % 3) * 0.24,
      0.634,
      -0.28 + Math.floor(e / 3) * 0.24,
      0.168,
      0.156,
      [`123456789*0#`[e]],
    )
    t.rotation.x = -Math.PI / 2
  }
  ;(ne(
    it,
    0,
    0.27,
    0.828,
    2.1,
    0.29,
    [`EXT 06   /   NIGHT WIRE`],
    `#877457`,
    `#191715`,
  ),
    T(it, P, 0.426, 0.58, -0.63, 1.83, 0.18, 0.14, 0.04))
  let st = ne(it, 0.52, 1.22, -0.62, 1.63, 1.47, [
    `WIRE  /  03:12`,
    `TO: NIGHT DESK`,
    `LINE ACTIVE`,
    `DO NOT REPLY`,
    `   - M`,
  ])
  st.rotation.x = -0.28
  let ct = new PlaneGeometry(1.63, 1.47, 20, 24),
    lt = ct.attributes.position
  for (let e = 0; e < lt.count; e++) {
    let t = lt.getX(e),
      n = lt.getY(e) + 0.735
    lt.setZ(
      e,
      0.074 * Math.sin(n * 3) + 0.096 * t * t * n + 0.014 * Math.sin(12 * t),
    )
  }
  ;(ct.computeVertexNormals(),
    st.geometry.dispose(),
    (st.geometry = ct),
    (st.material.side = 2))
  yield
  let ut = w(7.1, desk, 2.36, -0.7)
  ;(k(ut, 0, 0.014, 0, 3.95, 2.43, 0xffffff, 0.95, !0, !0),
    T(ut, N, 0, 0.806, 0, 2.25, 0.038, 1.24, 0.018),
    T(ut, M, 0, 0.4, 0, 2.5, 0.8, 1.56, 0.068),
    T(ut, black, 0, 0.813, 0, 2, 0.05, 1))
  let dt = [-0.52, 0.52].map((e) => E(ut, ee, e, 0.86, 0, 0.32, 0.08))
  for (let e of dt) {
    ;(E(e, P, 0, 0.049, 0, 0.17, 0.03), E(e, N, 0, 0.086, 0, 0.077, 0.062))
    for (let t = 0; t < 5; t++)
      E(
        e,
        black,
        0.24 * Math.cos(t * 1.257),
        0.042,
        0.24 * Math.sin(t * 1.257),
        0.046,
        0.022,
      )
  }
  for (let e of dt) T(e, black, 0.14, 0.06, 0, 0.15, 0.02, 0.064)
  for (let e = 0; e < 6; e++)
    T(ut, e ? ee : V, e * 0.32 - 0.82, 0.62, 0.795, 0.27, 0.17, 0.18, 0.024)
  for (let e = 0; e < 6; e++) {
    let t = ne(
      ut,
      e * 0.32 - 0.82,
      0.62,
      0.89,
      0.213,
      0.121,
      [[`REC`, `PLAY`, `STOP`, `REV`, `FWD`, `EJECT`][e]],
      e ? `#d4c8ac` : `#993628`,
      e ? `#171c1d` : `#fff2d4`,
    )
    t.material.roughness = 0.75
  }
  for (let e of [-1.12, 1.12])
    for (let t of [-0.63, 0.63]) E(ut, N, e, 0.809, t, 0.039, 0.033)
  ;(T(
    ut,
    new MeshPhysicalMaterial({
      color: 8760490,
      transparent: !0,
      opacity: 0.17,
      roughness: 0.14,
      clearcoat: 1,
      depthWrite: !1,
    }),
    0,
    1.009,
    0,
    2.24,
    0.043,
    1.21,
    0.019,
  ),
    T(ut, N, 0, 0.919, -0.635, 2.27, 0.19, 0.088, 0.02))
  for (let e of [-1.095, 1.095]) T(ut, P, e, 0.922, 0, 0.041, 0.18, 1.17, 0.013)
  yield
  let ft = texture(768, 768, (e) => {
    for (let [t, n, r, i] of [
      [-10, 9, 4, 7],
      [9.6, 10, 5, 7],
      [0, 1, 12, 6],
      [5.6, 16, 2, 2],
      [3.6, 3, 1.8, 3],
      [-3.2, 4.4, 1.3, 1.3],
    ]) {
      ;(e.save(),
        e.translate((12 + t) * 32, (6 + n) * 32),
        e.scale(r * 32, i * 32))
      let a = e.createRadialGradient(0, 0, 0, 0, 0, 1)
      ;(a.addColorStop(0, `#03090af0`),
        a.addColorStop(0.48, `#03090aad`),
        a.addColorStop(1, `#03090a00`),
        (e.fillStyle = a),
        e.fillRect(-1, -1, 2, 2),
        e.restore())
    }
  })
  ;((mesh(
    new PlaneGeometry(24, 24),
    new MeshBasicMaterial({ map: ft, transparent: !0, depthWrite: !1 }),
    0,
    -7.009,
    6,
    C,
  ).rotation.x = -Math.PI / 2),
    ne(
      ut,
      0,
      0.28,
      0.79,
      1.92,
      0.26,
      [`FIELD RECORDER    86`],
      `#232b2d`,
      `#fdd893`,
    ))
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.335
    T(ut,P,x,.109,.787,.31,.146,.049,.022)
    ne(ut,x,.11,.816,.279,.109,[["REC","REW","PLAY","FWD","STOP","EJECT"][i]],i?"#283130":"#a53a24","#f0e4ce")
  }
  for (let e = 0; e < 26; e++)
    T(ut, black, -1.04 + e * 0.082, 0.46, 0.789, 0.039, 0.092, 0.02)
  yield
  let J = w(0, 0, 0),
    printouts = [
      [
        `IDENTIFICATION`,
        `M.  /  NIGHT DESK`,
        `ACCESS  06`,
        `Valid until Oct 12`,
      ],
      [
        `RELAY REPORT`,
        `03:11   CARRIER LOST`,
        `03:12   ██████████`,
        `03:13   VOICE RETURNS`,
      ],
      [`MIDTOWN  /  1986`],
      [
        `SHIFT HANDOVER`,
        `Turn the dial to 148.10`,
        `Let the tape run.`,
        `Do not call upstairs.`,
      ],
      [`DISK   02`, `DIAGNOSTICS`, `READ ONLY`],
      [`DISK   03`, `VOICE PRINT`, `READ ONLY`],
    ]
  const pt = []
  for(const [t,e] of printouts.entries()){
      yield
      let n = w(0, 0, 0, 0, J),
        r = t >= 4
      ;(
        T(n, r ? P : t===0 ? ee : scrap, 0, 0, 0, r?2.16:2.036, r ? 2.16 : 2.718, 0.07, 0.032),
        ne(
          n,
          0,
          r ? -0.21 : 0,
          0.04,
          2,
          r ? 1.28 : 2.68,
          e,
          void 0,
          void 0,
          t === 2,
        ),
        ne(
          w(0, 0, -0.04, Math.PI, n),
          0,
          0,
          0,
          2,
          r ? 1.94 : 2.68,
          [
            [`RETURN TO ROOM 06`, `If found, do not page.`],
            [`COPY  01`, `DESTROY AFTER USE`],
            [
              `I took this after the`,
              `lights went out.`,
              `Who lit the windows?`,
            ],
            [`P.S.`, `The voice was there`, `before the storm.`],
            [`Sector 17 missing`],
            [`M.  /  Oct 12`],
          ][t],
        ),
        r && T(n,N,0,.81,.044,1.18,.46,.04,.018),
        r && T(n,black,.26,.81,.066,.19,.356,.012),
        r && T(n,P,-.89,.88,.04,.141,.153,.02),
        r && T(n,N,.883,.863,.04,.132,.128,.02),
        (n.visible = !1)
      )
      pt.push(n)
  }
  yield
  let mt = texture(1024, 672, () => {}),
    Y = mt.image.getContext(`2d`),
    ht = group.getObjectByName(`Glass`),
    X = new MeshStandardMaterial({
      color: 660758,
      roughness: 0.23,
      metalness: 0.22,
      emissive: 0xffffff,
      emissiveMap: mt,
    })
  function gt() {
    let e = getComputedStyle(root).getPropertyValue(`--g`).trim() || `#76ffac`
    ;((Y.fillStyle = `#041615`),
      Y.fillRect(0, 0, 1024, 672),
      Y.save(),
      (Y.fillStyle = e),
      (Y.shadowBlur = 17),
      (Y.shadowColor = e),
      (Y.textAlign = `center`),
      (Y.font = `bold 31px monospace`),
      Y.fillText(`★  MAIL DEFENSE ARCADE  ★`, 512, 106))
    let t = root.querySelector(`.title svg[role=img] path`)?.getAttribute(`d`)
    if (t) {
      ;(Y.save(), Y.translate(111, 185), Y.scale(17, 17))
      for (let [n, r] of [
        [-0.1, `#f4686866`],
        [0.1, `#6f93ff66`],
        [0, e],
      ])
        ((Y.fillStyle = r), Y.fill(new Path2D(t)), Y.translate(0.1, 0))
      Y.restore()
    }
    ;(Y.fillText(`▶  PRESS ENTER`, 512, 571),
      Y.restore(),
      (Y.fillStyle = `#0004`))
    for (let e = 0; e < 672; e += 4) Y.fillRect(0, e, 1024, 1)
    mt.needsUpdate = !0
  }
  // Capture the actual room once, one cube face per frame, away from the
  // initial camera move. Do this before binding the probe to any surface.
  let probe, lens, face=0, nextFace=0, unlinked=null
  function sampleRoom(now){
    if(!fine||quality()==='Eco'||!renderer.capabilities.isWebGL2||face===6||now<nextFace)return
    if(!probe){
      probe=new WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:LinearMipmapLinearFilter})
      lens=new CubeCamera(.13,45,probe)
      lens.position.set(0,.19,1.53)
      lens.coordinateSystem=renderer.coordinateSystem
      lens.updateCoordinateSystem()
      lens.updateMatrixWorld()
    }
    const target=renderer.getRenderTarget(),side=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    // The linear probe target needs its own variant of every room shader.
    // Link a few per frame in the background instead of stalling the first steps.
    if(!unlinked){
      const seen=new Set()
      unlinked=[]
      scene.traverseVisible(o=>{
        const id=o.material&&[o.material.uuid,o.receiveShadow,o.type,!!o.instanceColor].join()
        if(id&&!seen.has(id)){seen.add(id);unlinked.push(o)}
      })
    }
    if(unlinked.length){
      const programs=renderer.info.programs,limit=programs.length+2,until=performance.now()+4
      renderer.setRenderTarget(probe,0)
      try{
        while(unlinked.length&&programs.length<limit&&performance.now()<until){
          const next=unlinked.pop()
          // Expose the mesh alone. Lights come from the scene argument.
          renderer.compile({traverse:visit=>visit(next),traverseVisible(){}},lens.children[0],scene)
        }
      }finally{renderer.setRenderTarget(target,side,level)}
      return
    }
    if(!renderer.info.programs.every(program=>program.isReady()))return
    const visible=group.visible
    group.visible=false
    try{
      probe.texture.mipmapsAutoUpdate=face===5
      renderer.setRenderTarget(probe,face)
      renderer.render(scene,lens.children[face])
    }finally{
      group.visible=visible
      renderer.setRenderTarget(target,side,level)
    }
    nextFace=now+140
    if(++face===6){
      probe.texture.needsPMREMUpdate=true
      for(const [material,strength] of [[glass,.78],[X,.52],[desktop.material,.38],[brass,.57],[N,.42]]){
        material.envMap=probe.texture
        material.envMapIntensity=strength
        material.needsUpdate=true
      }
    }
  }
  let Z = new PerspectiveCamera(63, 1, 0.08, 135),
    tn = {
      Desk: [
        [0, 0.42, 8.9],
        [0, -0.48, 0],
      ],
      Files: [
        [-1.52, -0.13, 9],
        [-12, -1.67, 9],
      ],
      Door: [
        [0, 0.26, 6.5],
        [0, -1.66, 18],
      ],
      Rack: [
        [2, 0, 8],
        [12, -1, 10],
      ],
      Floor: [
        [-1, -2.63, 10.5],
        [-1, -4.38, 3],
      ],
      Ceiling: [
        [0, -1.6, 8],
        [0, 6, 7.8],
      ],
      Phone: [
        [-4.42, 0.66, 5.76],
        [-7, -1.52, 2.6],
      ],
      Tape: [
        [4.82, 1.04, 5.12],
        [7, -1.6, 2.4],
      ],
      CRT: [
        [1.37, 0.35, 6.68],
        [0, 0.16, 1],
      ],
      Window: [
        [3.3, 1.48, 0.04],
        [4.86, 1.46, -5],
      ],
    },
    nn = 0,
    rn = 0
  X.map = texture(512, 336, (e) => {
    for (let t = 0; t < 1400; t++) {
      let n = (t * 37.25) % 336
      ;((e.fillStyle =
        `rgba(228,226,215,` + (0.04 + 0.27 * (n / 336) ** 7) + `)`),
        e.fillRect((t * 72.654) % 512, n, t % 3 ? 1 : 2, 1))
    }
  })
  let an = () => root.querySelector(`#crt-power`).click(),
    on = !1,
    sn = `Desk`,
    cn = -1,
    ln = 0,
    un = 0,
    dn,
    fn = 0,
    pn,
    nextEvent=Infinity,
    lastEvent=-1,
    crossing=-Infinity,
    heardClock=false,
    lastEncounter=0,
    hn = 0,
    _n = 0,
    er = 1,
    tr = !1,
    nr = !1,
    Q = -1,
    rr = !1,
    ir = !1,
    ar = 0,
    or = document.createElement(`div`)
  ;((or.id = `pan-room`),
    (or.hidden = !0),
    or.setAttribute(`aria-label`, `Drag to look around the office`))
  yield
  const chair=deskChair(C,texture,finish)
  let disposed=false
  if(quality()!=='Eco'&&!limited){
    import('./archive-props.js').then(({furnish})=>{
      if(!disposed)furnish({cabinet:re,room:C,desk,fine,shade:k,disposed:()=>disposed,
        ready:()=>{if(on)refresh(true)}})
    }).catch(()=>{}) // Optional props may be unavailable offline.
  }
  C.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.transparent)return
    o.receiveShadow=true
    // Skip decals and the two overhead fixtures themselves.
    o.castShadow=o.geometry.type!=='PlaneGeometry'&&!(o.parent===C&&o.position.y>5.2)
  })
  J.traverse(o=>{o.castShadow=false})
  // Keep the walking camera and pointer lock while sliding out the tray.
  // Reading the slip never takes movement controls away from the player.
  let paperSide=0,slide=0,liftNote=0,turnNote=0,dirty=false
  yield
  const slip=pt[3]
  const topSheet=mesh(new PlaneGeometry(1.38,1.81),slip.children[1].material,-.24,.139,-1.11,rt)
  topSheet.rotation.set(-Math.PI/2,.02,-.13)
  const trayShade=k(C,-4.9,-7.001,5.42,6.2,2.95,0xffffff,0,true,true)
  // One interaction path for pointer lock, keyboard, and the touch prompt.
  let held=3,folder=0,handset=0,feed=0,printing=false,handle=0,doorTime=0
  const keepsakes=[]
  for(let i=0;i<2;i++){
    const item=print(i)
    if(!item){keepsakes.push(w(0,0,0,0,J));continue}
    const card=w(0,0,0,0,J)
    for(const [map,side] of [[item.front,1],[item.back,-1]]){
      const face=mesh(new PlaneGeometry(2.08,2.427),new MeshBasicMaterial({map}),0,0,.004*side,card)
      if(side<0)face.rotation.y=Math.PI
    }
    card.visible=false;keepsakes.push(card)
  }
  const printEvidence=[]
  for(const kind of ['paper','card']){
    const sheet=w(0,0,0,0,J)
    printEvidence.push(()=>{
     if(sheet.children.length)return
     for(const side of [1,-1]){
      const map=texture(1440,1840,c=>evidence(c,kind,side<0))
      const face=mesh(new PlaneGeometry(2.08,2.66),new MeshBasicMaterial({map}),0,0,.004*side,sheet)
      if(side<0)face.rotation.y=Math.PI
     }
    })
    sheet.visible=false;keepsakes.push(sheet)
  }
  const documents=pt.concat(keepsakes)
  const noteId={Floor:3,Photo:6,Memo:7,Trash:8,Toss:8,Coat:9}
  const files=['Badge','Report','Photo']
  function pick(index){
    printEvidence[index-8]?.()
    held=index;paperSide=1;turnNote=0
    if(index<pt.length)sr(index,cr[index])
    if(index===8||index===9){
      relay.mark(index===8?1:2)
      react('relay'+index,relay.both?'Check the reply address. Call 06 on the desk phone or open Case 06.':index===8?'Her coat is by the door. Check the pocket.':'M kept the message. Look in the wastebasket.')
    }
    send('paper-move')
  }
  function putBack(){
    if(held===3)rr=false
    if(held<=2)ir=false
    paperSide=0
  }
  const interact={
    busy:()=>rr||ir,
    page(){
      if(!paperSide)return null
      const faces=documents[held].children
      const face=held<pt.length?(paperSide===1?faces[1]:faces[2]?.children[0]):faces[paperSide-1]
      return face?.material?.map?.image
    },
    available:id=>id!=="Toss"||Q<0,
    label(id){
      if(id==='Phone')return nr?'Hang up':relay.both?'Call Operations / 06':'Answer phone'
      if(id==='Fax')return printing?'Receiving fax':'Receive fax'
      if(id==='Door')return doorTime?'Locked':'Try door'
      if(id==='Tape')return tr?'Stop tape':relay.ending?'Play final tape':relay.tape?'Play recovered tape':'Play tape'
      if(id==='Toss'&&!paperSide)return 'Read scrap'
      if(!paperSide&&id==='Trash')return 'Unfold printout'
      if(!paperSide&&id==='Coat')return 'Search coat pocket'
      if(id==='Files'&&!ir)return 'Open cabinet'
      if(id==='Floor'&&!rr)return 'Open drawer'
      if(id==='Files'||id in noteId){
        if(!paperSide)return id==='Files'?'Read badge':id==='Photo'?'View photo':'Read note'
        if(paperSide===1)return 'Turn over'
        if(id==='Files'&&held<2)return 'View '+files[held+1].toLowerCase()
        return id==='Toss'?'Toss in bin':'Put away'
      }
      return deskAction.label(id)
    },
    use(id){
      dirty=true
      if(id==='Floor'&&!rr){rr=true;send('desk-click');return}
      if(id==='Files'&&!ir){ir=true;send('desk-click');return}
      if(id==='Files'||id in noteId){
        if(!paperSide)pick(id==='Files'?0:noteId[id])
        else if(paperSide===1){paperSide=2;send('paper-move')}
        else if(id==='Files'&&held<2)pick(held+1)
        else{
          putBack();send('paper-move')
          if(id==='Toss'){
            Q=performance.now()
            if(still())q.position.set(-3.24,-5.94,4.4)
          }
        }
        return
      }
      if(id==='Phone'){
        nr=!nr;send('desk-click')
        if(nr){
          send('office-sfx','line')
          if(relay.both){
            relay.mark(4)
            react('relay-call','Operations never sent it. The reply address was fake. Good call using the directory.')
          }else sr(6,'No one on the line. Just the sound of this room.')
        }
        return
      }
      if(id==='Fax'){
        if(!printing){printing=true;feed=0;send('office-sfx','fax');sr(7,'That number was disconnected in October.')}
        return
      }
      if(id==='Tape'){
        tr=!tr;send('desk-click')
        if(tr){rn=performance.now();send('office-sfx','line');react('recorder',relay.tape?'M / '+relay.clip:'October twelfth. Test one. Can you hear me before I speak?')}
        return
      }
      if(id==='Door'){
        if(!doorTime){doorTime=1.1;send('desk-click');react('lock',relay.closed?'A voice outside is asking me to let you in. But you are here.':relay.shifts>=2?'Something on the other side just let go of the handle.':'Locked. Is that your shadow under the door?')}
        return
      }
      deskAction.use(id)
    },
    reset(){
      deskAction.leave('')
      nr=tr=ir=printing=false;folder=handset=doorTime=0
      ce[3].position.z=1.46;at.position.y=.74;at.rotation.x=0;latch.position.z=.54
      rr=false;slide=liftNote=paperSide=turnNote=0
      trayShade.material.opacity=0;rt.position.z=4.8;topSheet.visible=true
      q.visible=true; pocketCard.visible=true
      documents.forEach(o=>o.visible=false)
      J.scale.setScalar(1);renderer.shadowMap.needsUpdate=true
    },
    tick(dt,near,moving){
      deskAction.leave(moving?'':near)
      if(near!=='Phone'&&nr){nr=false;dirty=true}
      if(near!=='Tape'&&tr){tr=false;dirty=true}
      if(near!=='Floor'&&rr){rr=false;dirty=true}
      if(near!=='Files'&&ir){ir=false;dirty=true}
      if(paperSide&&(moving||(held<=2?near!=='Files':noteId[near]!==held))){
        putBack();dirty=true
      }
      const approach=(value,goal,rate)=>{
        if(still()||Math.abs(value-goal)<.003)return goal
        return MathUtils.damp(value,goal,rate,dt)
      }
      const oldFolder=folder,oldPhone=handset
      folder=approach(folder,Number(ir),10)
      handset=approach(handset,Number(nr),12)
      ce[3].position.z=1.46+folder*2.1
      at.position.y=.74+.84*handset;at.rotation.x=.65*handset
      if(oldFolder!==folder||oldPhone!==handset){
        dirty=true
        if((oldFolder!==folder&&Number(ir)===folder)||(oldPhone!==handset&&Number(nr)===handset))renderer.shadowMap.needsUpdate=true
      }
      if(doorTime){
        doorTime=Math.max(0,doorTime-dt)
        handle=still()?0:Math.sin(Math.max(0,doorTime-.65)*Math.PI/.45)
        latch.position.z=.54-handle*.097;dirty=true
      }
      if(printing){
        feed=still()?1:Math.min(1,feed+dt*1.16)
        st.position.y=.71+.76*feed
        printing=feed<1;dirty=true
      }
      const prev=slide,old=liftNote,angle=turnNote
      slide=approach(slide,Number(rr),10)
      liftNote=approach(liftNote,Number(!!paperSide),13)
      turnNote=approach(turnNote,paperSide===2?Math.PI:0,14)
      rt.position.z=4.8+1.85*slide
      trayShade.material.opacity=.62*slide
      q.visible=held!==8||!liftNote||Q>=0
      pocketCard.visible=held!==9||!liftNote
      documents.forEach((o,i)=>o.visible=liftNote>0&&held===i);topSheet.visible=!slip.visible
      if(prev!==slide&&(slide===0||slide===1))renderer.shadowMap.needsUpdate=true
      const changed=dirty||slide!==prev||old!==liftNote||angle!==turnNote
      dirty=false
      return changed
    },
    frame(){
      if(!liftNote){J.scale.setScalar(1);return}
      const distance=Math.max(2.24,1.29/Z.aspect)/Math.tan(Z.fov*Math.PI/360)
      J.scale.setScalar(.38)
      J.position.copy(Z.position).addScaledVector(Z.getWorldDirection(new Vector3()),distance*.38)
      J.quaternion.copy(Z.quaternion)
      J.translateY((liftNote-1)*1.44)
      J.rotateX((liftNote-1)*.75);J.rotateY(turnNote)
      Z.userData.focus=distance*.38
    }
  }
  let walker
  function sr(e, t) {
    let n = memory.found || 0,
      r = 1 << e
    ;(n & r || remember({ found: n | r }),
      react(
        `office` + e,
        n & r
          ? [`Back to the same clue.`, `I remember this one.`, `Still here.`][
              e % 3
            ] +
              ` ` +
              t
          : t,
      ))
  }
  let cr = [
    `That was her last badge.`,
    `They blacked out my name.`,
    `Turn it over. Look at the date.`,
    `She left that under the keyboard.`,
    `That disk checks my memory.`,
    `That one contains her voice.`,
  ]
  function lr(e) {
    ;((cn = e),
      (fn = 0),
      (un = 0),
      pt.forEach((t, n) => (t.visible = n === e)),
      e >= 0 && sr(e, cr[e]),
      mr(),
      refresh())
  }
  function dr(e, t, n) {
    let r = document.createElement(`button`)
    ;((r.textContent = t),
      (r.onclick = () => {
        ;([
          `Power on`,
          `Play tape`,
          `Receive fax`,
          `Answer`,
          `Insert disk`,
        ].includes(t) && (rn = performance.now()),
          send(`desk-click`),
          n(),
          refresh())
      }),
      e.append(r))
  }
  function fr(e, t) {
    dr(pn.lastChild, e, t)
  }
  function pr(e, walking=false) {
    walker.stop()
    ;((root.querySelector(`#desk-line`).textContent = ``),
      (ei = null),
      (sn = e),
      (cn = -1),
      (un = ln = 0),
      (dn = null),
      (tr = !1),
      pt.forEach((e) => (e.visible = !1)),
      send(
        `look-around`,
        { Files: `lamp`, Phone: `lamp`, Rack: `radio`, Tape: `radio` }[e] ||
          `office`,
      ),
      walking || still() ||
        or.parentNode
          .querySelector(`canvas`)
          .animate(
            [{ filter: `blur(3px) brightness(.62)` }, { filter: `none` }],
            { duration: 340 },
          ),
      walking ? walker.start() : (mr(), refresh()))
  }
  function mr() {
    pn.innerHTML = `<nav></nav><div></div>`
    dr(pn.firstChild,'Walk',()=>walker.start())
    for (let e in tn)
      (dr(pn.firstChild, e, () => pr(e)),
        pn.firstChild.lastChild.setAttribute(`aria-pressed`, String(sn === e)))
    if (cn >= 0) {
      ;(cn >= 4 &&
        fr(`Insert disk`, () => {
          ;((ar = cn),
            (hr.visible = !0),
            (gr.material = cn === 4 ? V : B),
            lr(-1),
            sr(
              cn + 7,
              cn === 4
                ? `Diagnostic complete. One voice unaccounted for.`
                : `That is her voice. How did you get this?`,
            ))
        }),
        fr(`Flip`, () => {
          fn += Math.PI
        }),
        fr(`Put back`, () => lr(-1)))
      return
    }
    let e = (e, t) => fr(e, () => lr(t))
    if (sn === `Files`)
      (fr(ir ? `Shut cabinet` : `Open cabinet`, () => {
        ;((ir = !ir), (ce[3].position.z = ir ? 3.56 : 1.46), mr())
      }),
        ir && (e(`Badge`, 0), e(`Report`, 1)),
        e(`Photo`, 2))
    else if (sn === `Floor`)
      (fr(rr ? `Shut drawer` : `Open drawer`, () => {
        ;((rr = !rr), (rt.position.z = rr ? 6.27 : 4.8), mr())
      }),
        rr && e(`Unfold note`, 3),
        fr(`Toss paper`, () => {
          ;((Q = performance.now()),
            still() && q.position.set(-3.24, -5.94, 4.4))
        }))
    else if (sn === `Phone`)
      (fr(nr ? `Hang up` : `Answer`, () => {
        ;((nr = !nr),
          (at.position.y = nr ? 1.58 : 0.74),
          (at.rotation.x = nr ? 0.65 : 0),
          nr &&
            (send(`office-sfx`, `line`),
            sr(6, `No one on the line. Just the sound of this room.`)),
          mr())
      }),
        fr(`Receive fax`, () => {
          ;((st.position.y = 1.47),
            send(`office-sfx`, `fax`),
            sr(7, `That number was disconnected in October.`))
        }))
    else if (sn === `Tape`)
      fr(tr ? `Stop` : `Play tape`, () => {
        ;((tr = !tr) &&
          (send(`office-sfx`, `line`),
          sr(8, `October twelfth. Test one. Can you hear me before I speak?`)),
          mr())
      })
    else if (sn === `CRT`) {
      fr(powered() ? `Power off` : `Power on`, () => {
        ;((nn = performance.now()), an(), mr())
      })
      for (let [e, t, n, r, i] of [
        [`Tilt`, -9, 9, _n, (e) => (_n = e)],
        [`Light`, 25, 155, er * 100, (e) => (er = e / 100)],
      ]) {
        let a = document.createElement(`label`)
        a.textContent = e
        let o = document.createElement(`input`)
        ;(Object.assign(o, { type: `range`, min: t, max: n, value: r }),
          (o.oninput = () => {
            ;(i(+o.value), refresh())
          }),
          a.append(o),
          pn.lastChild.append(a))
      }
    } else
      sn === `Desk`
        ? (hr.visible &&
            fr(`Eject ` + (ar === 4 ? `02` : `03`), () => {
              ;((hr.visible = !1), mr())
            }),
          e(`Disk 02`, 4),
          e(`Disk 03`, 5),
          fr(`Recenter`, () => pr(`Desk`)))
        : (pn.lastChild.textContent = `Drag to look around`)
    ;(sn === `Phone` || sn === `Tape`) &&
      fr(ei ? `Finish moving` : `Drag object`, () => {
        ;((ei = ei ? null : _r[sn === `Phone` ? 0 : 1]), mr())
      })
  }
  let hr = w(-1.27, desk + 0.13, 1.19)
  T(hr, black, 0, 0, 0, 1.12, 0.049, 0.4)
  let gr = T(hr, V, 0, 0.027, 0.1, 0.78, 0.008, 0.13)
  hr.visible = !1
  let _r = [it, ut],
    ei = null
  return (
    (or.onpointerdown = (e) => {
      ;(or.setPointerCapture(e.pointerId),
        (dn = { x: e.clientX, y: e.clientY }))
    }),
    (or.onpointermove = (e) => {
      if (!dn || !or.hasPointerCapture(e.pointerId)) return
      let t = (e.clientX - dn.x) / Math.min(innerWidth, innerHeight),
        n = (e.clientY - dn.y) / Math.min(innerWidth, innerHeight)
      ;(ei
        ? ((ei.position.x = MathUtils.clamp(
            ei.position.x + 5 * t,
            ei === it ? -8.25 : 6.1,
            ei === it ? -6.1 : 8.25,
          )),
          (ei.position.z = MathUtils.clamp(ei.position.z + 4 * n, 1.7, 3.71)))
        : (cn >= 0 ? (fn += t * 5) : (ln += t * 2.87),
          (un = MathUtils.clamp(un + n * 2.3, -1.42, 1.42))),
        (dn = { x: e.clientX, y: e.clientY }),
        refresh())
    }),
    (or.onlostpointercapture = () => (dn = null)),
    {
      draw: function () {
        if (!on) return
        ht.material=powered()?(ht.userData.liveMaterial??X):glass
        let e = performance.now(),
          n = still() ? 0 : (e - hn) / 1e3,
          [r, i] = tn[sn],
          a = i.slice()
        ;((Z.aspect = innerWidth / innerHeight),
          (Z.fov = (sn === `CRT` ? 40 : 61) + (Z.aspect < 0.9 ? 38 : 0)),
          Z.aspect < 0.9 && sn === `CRT` && (Z.fov = 92),
          sn === `Window` && (Z.fov = Z.aspect < 0.9 ? 51 : 46),
          Z.position.fromArray(r),
          sn === `Window` &&
            Z.aspect < 0.9 &&
            (Z.position.set(3.12, 1.45, -0.6), (a[0] = 4.27), (a[1] = 1.98)),
          Z.aspect < 0.9 && sn === `Floor` && (Z.position.z += 2),
          sn === `Desk` && (Z.position.y += 0.013 * Math.sin(n * 1.36)),
          Z.lookAt(...a),
          Z.rotation.reorder(`YXZ`),
          cn < 0 &&
            ((Z.rotation.y += ln),
            (Z.rotation.x = MathUtils.clamp(Z.rotation.x + un, -1.56, 1.56))),
          Z.updateProjectionMatrix(),
          Z.updateMatrixWorld(),
          (Z.userData.focus = Z.position.distanceTo(new Vector3(...a))),
          cn >= 0 &&
            (J.position
              .copy(Z.position)
              .addScaledVector(
                Z.getWorldDirection(new Vector3()),
                Math.max(2.34, 1.39 / Z.aspect) /
                  Math.tan((Z.fov * Math.PI) / 360),
              ),
            J.quaternion.copy(Z.quaternion),
            J.rotateY(fn),
            J.rotateX(un),
            (Z.userData.focus = J.position.distanceTo(Z.position))),
          (group.rotation.x = (_n * Math.PI) / 180))
        let o = still() ? 0 : Math.max(0, 1 - (e - rn) / 480)
        if (
          ((mt.offset.x = o * 0.006 * Math.sin(n * 164)),
          (X.emissiveIntensity = powered()
            ? er * (1 - o * 0.16)
            : still()
              ? 0
              : 0.39 * Math.exp(-Math.max(0, e - nn) / 305)),
          X.color.setHex(powered() ? 3424834 : 9017497),
          (oe.rotation.y = n * 0.94),
          (et.rotation.z = n * 6),
          tr)
        )
          for (let e of dt) e.rotation.y = n * 2
        rack.update(n)
        if(blink!==Math.floor(n*3)){
          blink=Math.floor(n*3)
          const standby=new Color(0x163332)
          banks.forEach((bank,index)=>{
            for(let i=0;i<bank.count;i++){
              const id=i+index*bank.count
              bank.setColorAt(i,(i%8===0||i%8!==7&&Math.sin(id*421+blink*(.23+id%5))>.09)?(i%8%3?te.color:H.color):standby)
            }
            bank.instanceColor.needsUpdate=true
          })
        }
        const walking=root.hasAttribute('data-walk')
        const idle=walking&&!document.hidden&&!still()&&!root.hasAttribute('data-paused')&&
          (!window.terminal||window.terminal.latest?.[0]?.phase==='start')
        fanShade.rotation.z=oe.rotation.y
        st.rotation.x=-.28+(printing?0:.009*Math.sin(n*2.7)*Math.sin(n*.93))
        if(n>=nextEvent){
          const free=idle&&!nr&&!tr&&!ir&&!printing&&!paperSide&&cn<0&&
            !root.querySelector('dialog[open],#operator[data-reading],#incoming-radio,#desk-line:not(:empty),#pocket:not([hidden])')
          nextEvent=n+(free?73+Math.random()*64:12)
          if(free&&relay.closed){
            if(!heardClock)react('relay-clock','Someone is counting the seconds on the other side of the door.')
            heardClock=true
          }else if(free&&relay.shifts>lastEncounter){
            lastEncounter=relay.shifts
            if(lastEncounter===1){
              send('office-sfx','ring')
              react('wire','The phone is ringing. I watched M unplug it.')
            }else{
              crossing=n
              doorTime=1.1
              send('office-sfx','knock')
              react('wire','Do not touch the handle. Someone is trying it from the other side.')
            }
          }else if(free){
            lastEvent=(lastEvent+1+Math.floor(Math.random()*3))%4
            if(lastEvent===0)crossing=n
            if(lastEvent===1){
              printing=true;feed=0;send('office-sfx','fax')
              react('wire','Another copy. Same timestamp. Check the fax by the phone.')
            }
            if(lastEvent===2){
              send('office-sfx','ring')
              react('wire',relay.shifts>=2?'That phone is disconnected. Do not pick up.':relay.both?'Let it ring. Call Operations yourself on 06.':'One ring. M used to do that so I knew she got home.')
            }
            if(lastEvent===3)react('wire',relay.both?'I keep thinking about the address on that scrap.':'She always left the lamp on for whoever came in next.')
          }
        }
        ue.visible=idle&&!relay.closed&&n-crossing<3&&n>=crossing
        if(ue.visible)ue.position.x=(n-crossing-1.5)*.79
        if(Q>=0&&!still()){
          let t = Math.min(1, (e - Q) / 790)
          ;(q.position.set(
            -1 - t * 2.24,
            -6.797 + Math.sin(t * Math.PI) * 2.54 + .857 * t,
            5.28 - 0.88 * t,
          ),
            (q.rotation.x = t * 10))
        }
        if(chair.visible!==walking)renderer.shadowMap.needsUpdate=true
        // The seated view hides the whole room. Reuse its last overhead
        // shadows for one frame on return, then refresh at the new pose.
        if(walking&&entering&&!still()&&roomKeys.every(light=>light.shadow.map)){
          renderer.shadowMap.needsUpdate=false
          requestAnimationFrame(()=>{if(!disposed)renderer.shadowMap.needsUpdate=true})
        }
        entering=false
        chair.visible=walking
        if(clock(n,relay.closed)&&idle)send('office-sfx','tick')
        walker.camera(Z)
        if(walking&&idle)sampleRoom(e)
        if(walking)interact.frame()
        return Z
      },
      room: C,
      open(e, walking=false) {
        entering=walking
        if(!walker){
          root.querySelector('main').append(or)
          walker=operator({root,refresh,still,interact})
        }
        renderer.shadowMap.needsUpdate=true
        ;((pn = e),
          (on = C.visible = !0),
          (or.hidden = !1),
          (hn = performance.now()),
          !ht.userData.liveMaterial && gt(),
          (ht.material = powered()?(ht.userData.liveMaterial??X):glass),
          (nextFace=hn+1100),
          pr(`Desk`, walking),
          (crossing=-Infinity),
          (nextEvent=relay.closed?12:relay.shifts>lastEncounter?4:35+Math.random()*27))
      },
      close() {
        walker.stop()
        renderer.shadowMap.needsUpdate=true
        ;((on = C.visible = !1),
          (or.hidden = !0),
          (ht.material = powered()?(ht.userData.liveMaterial??glass):glass),
          (group.rotation.x = 0),
          (ei = null),
          (dn = null))
      },
      dispose() {
        disposed=true
        walker?.dispose()
        roomKeys.forEach(l=>l.shadow.dispose())
        ;(or.remove(),
          probe?.dispose(),
          mt.dispose(),
          X.dispose(),
          (ht.material = glass))
      },
    }
  )
}
