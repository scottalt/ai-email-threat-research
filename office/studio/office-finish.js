import * as T from 'three'

// Surface treatments are local to the annex. The title desk and office share
// the source scans, but not their material settings or texture transforms.
export function finishes({
  texture,
  finish,
  mat,
  mesh,
  put,
  block,
  rod,
  annex,
}) {
  let seed = 19631
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  function grain(c, strength) {
    const { width: w, height: h } = c.canvas
    const data = c.getImageData(0, 0, w, h)
    for (let i = 0; i < data.data.length; i += 4) {
      const v = (random() - 0.5) * strength
      for (let k = 0; k < 3; k++) data.data[i + k] += v
    }
    c.putImageData(data, 0, 0)
  }
  function falloff(c, x, y, w, h, color, edge = '#0000') {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    fill.addColorStop(0, color)
    fill.addColorStop(1, edge)
    c.fillStyle = fill
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  const powder = texture(768, 384, (c) => {
    c.fillStyle = '#e7e7e4'
    c.fillRect(0, 0, 768, 384)
    for (let i = 0; i < 100; i++)
      falloff(
        c,
        random() * 768,
        random() * 384,
        130,
        80,
        i % 3 ? '#5345320b' : '#fff9e61a',
      )
    const g = c.createLinearGradient(0, 0, 0, 384)
    for (const [k, v] of [
      [0, '#55493dc0'],
      [0.034, '#fef7db4b'],
      [0.13, '#ffffff00'],
      [0.83, '#121b2008'],
      [1, '#1b171869'],
    ])
      g.addColorStop(k, v)
    c.fillStyle = g
    c.fillRect(0, 0, 768, 384)
    grain(c, 24)
    for (let i = 0; i < 1300; i++) {
      const x = random() * 768,
        y = i % 4 ? random() * 13 : random() * 384
      c.fillStyle = i % 3 ? '#332d2850' : '#fffce994'
      c.fillRect(x, i % 2 ? y : 384 - y, random() ** 4 * 13 + 1, random() * 1.7)
    }
  })
  const metallic = (color, metalness, roughness) =>
    mat(color, {
      map: powder,
      normalMap: finish.alloy.normalMap,
      normalScale: new T.Vector2(0.19, 0.19),
      roughnessMap: finish.alloy.roughnessMap,
      roughness,
      metalness,
    })
  const iron = metallic(0x687e7c, 0.32, 0.86),
    nickel = metallic(0xcac2ac, 0.67, 0.64),
    ebonite = metallic(0x343b3f, 0.11, 0.91)
  const enamel = metallic(0xffedc6, 0.03, 0.92)
  const cloth = texture(768, 768, (c) => {
    c.fillStyle = '#777c79'
    c.fillRect(0, 0, 768, 768)
    grain(c, 85)
    for (let i = 0; i < 768; i++) {
      c.fillStyle = i % 3 ? '#d1cbaf1c' : '#11182144'
      c.fillRect(i, 0, 1, 768)
      if (i % 96 === 0) {
        c.fillStyle = '#1618144d'
        c.fillRect(i, 0, 1, 768)
        c.fillRect(0, i, 768, 1)
      }
    }
  })
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping
  cloth.repeat.set(3,3)
  cloth.anisotropy=8
  // A single light map keeps the contact shadows stable as the camera moves.
  const carpetShade=texture(1024,1024,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,1024,1024)
    const u=1024/24
    c.save();c.scale(u,u);c.translate(12,6)
    for(const [x,z,w,d,tint] of [
      [0,1,15,6.8,'#090806fa'],[0,4,11.7,3.3,'#1b1512c0'],
      [-3.25,4.4,2.15,2.35,'#100a07ed'],[3.6,3,2.75,3.54,'#100a07ef'],
      [-10,9,4.2,10,'#201710fa'],[10,10,4.1,9,'#0b1720fb'],
      [5.6,16,5.8,4.8,'#1b1008f5'],[0,18,16,1.8,'#261407d9'],
      [-8,.5,1.6,7,'#0c0802ed'],[8,.5,1.6,7,'#0c0802ed']
    ])falloff(c,x,z,w,d,tint)
    c.restore()
  })
  const tile = texture(512, 512, (c) => {
    c.fillStyle = '#d3cdbb'
    c.fillRect(0, 0, 512, 512)
    grain(c, 33)
    for (let i = 0; i < 4000; i++) {
      const x = random() * 512,
        y = random() * 512
      c.fillStyle = '#49423383'
      c.fillRect(x, y, random() * 4, random() * 2)
      c.fillStyle = '#fff7d979'
      c.fillRect(x, y + 2, 3, 1)
    }
    c.strokeStyle = '#201e1d80'
    c.lineWidth = 8
    c.strokeRect(0, 0, 512, 512)
  })
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.repeat.set(6, 6)
  const ceiling = mat(0xadae9d, {
    map: tile,
    roughness: 1,
    normalMap: finish.wall.normalMap,
  })
  const halo = texture(256, 256, (c) => falloff(c, 128, 128, 128, 128, '#fff'))
  const contact = texture(256, 256, (c) => {
    c.filter = 'blur(14px)'
    c.fillStyle = '#100c0b'
    c.fillRect(32, 32, 192, 192)
  })
  function patch(
    p,
    x,
    y,
    z,
    w,
    h,
    color,
    opacity,
    horizontal = false,
    shadow = false,
  ) {
    const m = new T.MeshBasicMaterial({
      map: shadow ? contact : halo,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: shadow ? T.NormalBlending : T.AdditiveBlending,
    })
    const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z, p)
    if (horizontal) o.rotation.x = -Math.PI / 2
    return o
  }
  function pool(x, y, z, color, power, aim, angle) {
    const light = put(
      new T.SpotLight(color, power, 15, angle, 0.82, 2),
      x,
      y,
      z,
      annex,
    )
    light.target = put(new T.Object3D(), ...aim, annex)
    return light
  }
  // Local warm task lighting against cold fluorescent spill from the rack.
  pool(-8, 5.2, 9, 0xffd094, 99, [-11.7, 0.8, 9], 0.87)
  pool(5.1, 4.6, 5, 0xa7ddff, 68, [7, -2, 2.6], 0.77)
  pool(-4, 3.8, 5.3, 0xffdbac, 60, [-7, -1.8, 2.6], 0.76)
  const frost = texture(768, 896, (c) => {
    const g = c.createLinearGradient(0, 0, 120, 896)
    for (const [t, v] of [
      [0, '#6c4936'],
      [0.18, '#dda96f'],
      [0.57, '#ad7250'],
      [1, '#493534'],
    ])
      g.addColorStop(t, v)
    c.fillStyle = g
    c.fillRect(0, 0, 768, 896)
    c.filter = 'blur(19px)'
    c.fillStyle = '#452b27a3'
    for (const x of [40, 495, 600]) c.fillRect(x, -30, 47, 976)
    c.fillRect(-30, 653, 830, 65)
    c.fillStyle = '#ffffd6'
    c.fillRect(128, 122, 331, 49)
    c.filter = 'none'
    falloff(c, 276, 148, 408, 346, '#ffe39eb3')
    for (let x = 0; x < 768; x += 7) {
      c.fillStyle = '#291b2144'
      c.fillRect(x, 0, 2, 896)
      c.fillStyle = '#ffeabd50'
      c.fillRect(x + 2, 0, 1, 896)
    }
    grain(c, 30)
    c.strokeStyle = '#211b1677'
    c.lineWidth = 23
    c.strokeRect(0, 0, 768, 896)
  })
  function dressDoor(door, back) {
    for (const x of [-2.84, 2.84]) {
      block(door, nickel, x, 0, 0.22, 0.067, 11.1, 0.095, 0.02)
      block(door, ebonite, x * 0.82, 1.84, 0.355, 0.083, 5.54, 0.077, 0.018)
    }
    for (const y of [-0.88, 4.55])
      block(door, ebonite, 0, y, 0.355, 4.76, 0.095, 0.078, 0.017)
    block(door, nickel, 0, -4.82, 0.32, 5.24, 0.91, 0.048, 0.02)
    block(door, nickel, 2.16, -2.04, 0.345, 0.54, 1.18, 0.11, 0.05)
    rod(door, ebonite, 2.16, -2.36, 0.42, 0.083, 0.05).rotation.x = Math.PI / 2
    for (const y of [-4.15, -0.5, 3.97])
      rod(door, nickel, -2.76, y, 0.32, 0.065, 0.56)
    patch(back, 0, -1.27, 0.155, 9.1, 15.8, 0xffffff, 0.78, false, true)
    patch(door, 0, 2, 0.433, 7.2, 7.8, 0xffb055, 0.105)
    patch(door, 0, -5.575, 1.32, 7, 4.4, 0xff9b42, 0.42, true)
    patch(door, 0, -5.57, 0.57, 5.75, 1, 0xffdb91, 0.68, true)
  }
  return {
    grain,
    patch,
    frost,
    dressDoor,
    iron,
    nickel,
    ebonite,
    enamel,
    cloth, carpetShade,
    ceiling,
    random,
  }
}
