import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Coordinates are in cabinet units. The front glass is +Z.
export function buildMonitor(screenMaterial,alloy) {
  const group = new THREE.Group();
  const PI = Math.PI;
  const metal = (color, roughness = 0.56, metalness = 0.32) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const shell = metal(0x484743),
    rim = metal(0x77736d, 0.42, 0.55);
  const bevel = metal(0x282827),
    gap = metal(0x08090a, 0.93, 0);
  const rubber = metal(0x1e1f20, 0.91, 0.04),
    steel = metal(0x585753, 0.37, 0.58);
  const deck = metal(0x363533, 0.5, 0.45),
    amber = metal(0xffc988, 0.43, 0.1);
  const add = (geometry, material, x, y, z, parent = group) => {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  const box = (w, h, d, r, ...args) =>
    add(new RoundedBoxGeometry(w, h, d, 2, r), ...args);
  const dial = (r, d, ...args) => {
    const geo = new THREE.CylinderGeometry(r, r, d, 48);
    geo.rotateX(PI / 2);
    return add(geo, ...args);
  };
  const torus = (r, t, ...args) =>
    add(new THREE.TorusGeometry(r, t, 8, 56), ...args);

  // Repeated details share draw calls on mobile.
  function pattern(n, w, h, d, material, locate, parent = group) {
    const items = new THREE.InstancedMesh(
      n===30 ? new RoundedBoxGeometry(w,h,d,2,.012) : new THREE.BoxGeometry(w, h, d),
      material,
      n,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, y, z, angle = 0] = locate(i);
      dummy.position.set(x, y, z);
      dummy.rotation.z = angle;
      dummy.updateMatrix();
      items.setMatrixAt(i, dummy.matrix);
    }
    parent.add(items);
  }

  // Slightly mottled, powder-coated metal.
  const grain = new Uint8Array(256 * 256 * 4);
  let seed = 217;
  for (let i = 0; i < grain.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    grain.fill(161 + (seed >>> 26), i, i + 3);
    grain[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(grain, 256, 256);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 3);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  for (const surface of [shell, deck, bevel, rubber]) {
    surface.map = surface.bumpMap = surface.roughnessMap = texture;
    surface.bumpScale = 0.0028;
    surface.roughness = .84;
    surface.metalness = .035;
  }
  for(const m of [steel,rim,deck]){
    m.normalMap=alloy.normalMap;
    m.normalScale=new THREE.Vector2(.28,.28);
    m.roughnessMap=alloy.roughnessMap;
    m.roughness=.78;
  }
  deck.map=alloy.map;
  deck.bumpMap=null;
  // Matte moulding, polished chamfers and brushed trim catch the window separately.
  shell.bumpScale=.009;
  shell.roughness=.92;
  bevel.roughness=.67;
  rim.roughness=.54;
  rim.metalness=.55;
  steel.roughness=.49;
  steel.metalness=.68;
  deck.roughness=.72;
  shell.color.setHex(0xbab3a2);
  deck.color.setHex(0xe4e0d5);
  bevel.color.setHex(0x79766b);
  rim.color.setHex(0xaaa291);
  steel.color.setHex(0x99978d);

  box(5.09, 3.47, 1.74, 0.21, shell, 0, 0.13, -0.33);
  box(5.23, 3.55, 0.1, 0.048, gap, 0, 0.135, 0.427);
  const housing = box(5.4, 3.68, 0.61, 0.146, shell.clone(), 0, 0.135, 0.765);
  // Smooth, paler high spots on the molded edge where the texture rubs away.
  const normals = housing.geometry.attributes.normal;
  const colors = [];
  for (let i=0;i<normals.count;i++){
    const nz=Math.abs(normals.getZ(i));
    const wear=4*nz*(1-nz);
    const pos=housing.geometry.attributes.position;
    const oxidation=Math.min(1,Math.abs(pos.getX(i))/2.65)**6;
    colors.push(1+.37*wear,1+.34*wear-.045*oxidation,1+.31*wear-.16*oxidation);
  }
  housing.geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  housing.material.vertexColors=true;
  // Contact shadows around the recessed bezel, vents and control deck.
  const mask=document.createElement('canvas');
  mask.width=2048;mask.height=1396;
  const paint=mask.getContext('2d');
  paint.fillStyle='#fff';paint.fillRect(0,0,2048,1396);
  paint.scale(2048/5.4,1396/3.68);paint.translate(2.7,1.975);
  for(const [x,y,w,h,r] of [[-2.235,-1.835,4.47,2.99,.23],[-2.59,1.1,5.18,.58,.045],[-2.6,-1.515,.35,2.34,.015],[2.25,-1.515,.35,2.34,.015]]){
    for(const blur of [32,9]){
      paint.shadowColor='#000b';paint.shadowBlur=blur;paint.fillStyle='#444';
      paint.beginPath();paint.roundRect(x,y,w,h,r);paint.fill();
    }
  }
  housing.material.aoMap=new THREE.CanvasTexture(mask);
  housing.material.aoMapIntensity=.96;
  box(5.18, 0.58, 0.17, 0.04, gap, 0, -1.39, 1.0);
  box(5.12, 0.518, 0.13, 0.032, deck, 0, -1.39, 1.028);
  box(4.81, 0.245, 1.88, 0.061, bevel, 0, -1.777, -0.008);
  for (const side of [-1, 1]) {
    box(0.58, 0.18, 1.89, 0.041, rubber, side * 2.08, -1.885, 0);
    // Shallow molded louvers over a continuous dark grille cavity.
    pattern(30, .328, .043, .032, bevel, i => [
      side * 2.427, -.772 + i * .077, 1.091
    ]);
    pattern(19, 0.018, 1.47, 0.041, gap, (i) => [
      side * 2.544,
      0.433,
      -0.899 + i * 0.065,
    ]);
  }
  pattern(43, 0.034, 0.169, 0.017, gap, (i) => [
    (i - 21) * 0.079,
    -1.786,
    0.935,
  ]);
  pattern(44, 0.045, 0.014, 0.89, gap, (i) => [
    (i - 21.5) * 0.086,
    1.865,
    -0.346,
  ]);

  // Sweep a stepped bezel profile around four tangent corner arcs.
  function frame([w, h, r, z], [W, H, R, Z], material) {
    const pos = [],
      indices = [];
    for (let corner = 0; corner < 4; corner++) {
      const sx = [1, -1, -1, 1][corner],
        sy = corner < 2 ? 1 : -1;
      for (let j = 0; j <= 12; j++) {
        const a = ((corner + j / 12) * PI) / 2;
        for (const [width, height, radius, depth] of [
          [w, h, r, z],
          [W, H, R, Z],
        ]) {
          pos.push(
            sx * (width / 2 - radius) + radius * Math.cos(a),
            sy * (height / 2 - radius) + radius * Math.sin(a),
            depth,
          );
        }
        const k = pos.length / 3 - 2,
          next = (k + 2) % 104;
        indices.push(k, next, next + 1, k, next + 1, k + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(pos.flatMap((v,i)=>i%3===2?[]:[v/4]),2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(geo, material, 0, 0.34, 0);
  }
  const contours = [
    [4.48, 2.995, 0.238, 1.066],
    [4.443, 2.958, 0.221, 1.16],
    [4.41, 2.926, 0.214, 1.205],
    [4.356, 2.879, 0.211, 1.205],
    [4.22, 2.757, 0.19, 1.12],
    [4.185, 2.737, 0.193, 1.073],
  ];
  [gap, rim, bevel, bevel, gap].forEach((mat, i) =>
    frame(contours[i], contours[i + 1], mat),
  );

  const glass = new THREE.PlaneGeometry(4.24, 2.78, 80, 56);
  const p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    const dx = Math.max(0, Math.abs(x) - 1.92),
      dy = Math.max(0, Math.abs(y) - 1.19);
    const corner = Math.hypot(dx, dy);
    const s = corner > 0.2 ? 1 - 0.2 / corner : 0;
    p.setXYZ(
      i,
      x - Math.sign(x) * dx * s,
      y - Math.sign(y) * dy * s,
      1.074 + 0.116 * (1 - (x / 2.12) ** 2) * (1 - (y / 1.39) ** 2),
    );
  }
  glass.computeVertexNormals();
  const crt = add(glass, screenMaterial, 0, 0.34, 0);
  crt.name = "Glass";

  // Knurled selector, indicator lamp and recessed mechanical power switch.
  const y = -1.39;
  dial(0.224, 0.012, gap, 2.1, y, 1.095);
  torus(0.201, 0.011, rim, 2.1, y, 1.108);
  const knob = dial(0.173, 0.14, steel, 2.1, y, 1.15);
  pattern(
    40,
    0.011,
    0.019,
    0.113,
    bevel,
    (i) => {
      const a = (i * PI) / 20;
      return [-0.171 * Math.sin(a), 0.171 * Math.cos(a), 0.004, a];
    },
    knob,
  );
  dial(0.151, 0.017, deck, 0, 0, 0.073, knob);
  torus(0.137, 0.005, rim, 0, 0, 0.083, knob);
  box(0.027, 0.109, 0.007, 0.002, amber, 0, 0.087, 0.089, knob);
  torus(0.058, 0.013, gap, 1.69, y, 1.098);
  const led = add(
    new THREE.SphereGeometry(0.046, 16, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffc17f,
      emissive: 0xff720d,
      emissiveIntensity: 2,
      roughness: 0.32,
    }),
    1.69,
    y,
    1.101,
  );
  torus(0.178, 0.024, gap, -2.1, y, 1.1);
  const power = dial(0.151, 0.075, bevel, -2.1, y, 1.119);
  torus(.143,.009,rim,0,0,.034,power);
  torus(.155,.008,steel,0,0,.075,knob);
  const enamel=new THREE.MeshStandardMaterial({color:0x333630,roughness:.32,metalness:.34,normalMap:alloy.normalMap,normalScale:new THREE.Vector2(.14,.14)});
  dial(.132,.004,enamel,0,0,.037,power);
  torus(.119,.003,steel,0,0,.039,power);
  torus(.191,.008,steel,-2.1,y,1.115);
  torus(.16,.005,rim,0,0,.076,knob);
  for(const r of [.042,.061,.08,.099,.118])torus(r,.0017,steel,0,0,.082,knob);
  const mark = add(
    new THREE.TorusGeometry(0.072, 0.01, 6, 32, 1.62 * PI),
    amber,
    0,
    0,
    0.04,
    power,
  );
  mark.rotation.z = 0.69 * PI;
  box(0.019, 0.09, 0.008, 0.003, amber, 0, 0.049, 0.041, power);

  pattern(17,.009,.021,.008,rim,i=>{
    const a=(i-8)*PI/24;
    return [2.1-.221*Math.sin(a),y+.221*Math.cos(a),1.106,a];
  });
  for(const a of [-PI/3,0,PI/3]){
    const tick=box(.018,.044,.009,.003,amber,2.1-.228*Math.sin(a),y+.228*Math.cos(a),1.111);
    tick.rotation.z=a;
  }
  for(const x of [-2.44,2.44]){
    dial(.056,.01,gap,x,y,1.096);
    torus(.045,.005,rim,x,y,1.103);
    dial(.044,.012,steel,x,y,1.102);
    for(const a of [.4,1.971])box(.066,.011,.003,.001,gap,x,y,1.109).rotation.z=x+a;
    for(const h of [-.94,1.694]) {
      dial(.046,.01,bevel,x,h,1.072);
      dial(.033,.01,rim,x,h,1.077);
      box(.05,.009,.003,.001,gap,x,h,1.083).rotation.z=h;
    }
  }
  for(const side of [-1,1]){
    box(.35,2.34,.018,.009,gap,side*2.427,.344,1.07);
    box(.35,.009,.005,.002,bevel,side*2.427,1.518,1.08);
  }
  // Bake contact shadows and a brushed satin finish beneath the printed legends.
  const finish = document.createElement("canvas");
  finish.width=1536;
  finish.height=144;
  const face=finish.getContext("2d");
  const wash=face.createLinearGradient(0,0,0,144);
  wash.addColorStop(0,"#0009");
  wash.addColorStop(.09,"#fff2");
  wash.addColorStop(.55,"#ffffff03");
  wash.addColorStop(1,"#0008");
  face.fillStyle=wash;
  face.fillRect(0,0,1536,144);
  for(let j=0;j<144;j++){
    face.fillStyle=j%3 ? "#ffffff06" : "#0000000d";
    face.fillRect(0,j,1536,1);
  }
  for(const [x,r] of [[-2.1,58],[2.1,62],[1.69,20],[-2.44,14],[2.44,14]]){
    const cx=768+x*304;
    const shade=face.createRadialGradient(cx,74,r*.82,cx+4,81,r*1.45);
    shade.addColorStop(0,"#000e");
    shade.addColorStop(.46,"#0006");
    shade.addColorStop(1,"#0000");
    face.fillStyle=shade;
    face.fillRect(cx-2*r,0,4*r,144);
  }
  const satin=new THREE.CanvasTexture(finish);
  satin.colorSpace=THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(5.05,.46),
    new THREE.MeshBasicMaterial({map:satin,transparent:true,depthWrite:false}),
    0,y,1.0945);

  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.scale(2,2);
  ctx.shadowColor="#100d08";ctx.shadowOffsetY=2;ctx.shadowBlur=2;
  ctx.fillStyle = "#ff9957";
  for (let i = 0; i < 3; i++) ctx.fillRect(7 + 16 * i, 25, 10, 46);
  ctx.fillStyle = "#f2eadc";
  ctx.font = "bold 47px monospace";
  ctx.fillText("THREAT TERMINAL", 76, 64);
  ctx.font = "bold 24px monospace";
  ctx.fillStyle = "#b5ad99";
  ctx.fillText("MODEL  TT-86   /   RGB", 558, 56);
  ctx.font = "bold 32px monospace";
  ctx.fillStyle = "#c7bfb1";
  ctx.fillText("CONF.", 910, 59);
  const decal = new THREE.CanvasTexture(canvas);
  decal.anisotropy=8;
  decal.colorSpace = THREE.SRGBColorSpace;
  add(
    new THREE.PlaneGeometry(3.18, 0.298),
    new THREE.MeshBasicMaterial({
      map: decal,
      transparent: true,
      depthWrite: false,
    }),
    -0.144,
    y,
    1.098,
  );
  return { group, knob, power, led, crt };
}
