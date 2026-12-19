// Printed at the inspection resolution. Coordinates are in 768-unit paper space.
export function documentArt(c,h,lines) {
 const [title,...body]=lines
 const ink='#222e31',red='#953827',blue='#254e57'
 const rect=(x,y,w,d,color)=>{c.fillStyle=color;c.fillRect(x,y,w,d)}
 const type=(str,x,y,size,color=ink,font='monospace',weight='bold',width=657)=>{
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.fillText(str,x,y,width)
 }
 const rule=y=>rect(43,y,680,2,'#45382692')
 const bars=(x,y)=>{for(let i=0;i<74;i++)rect(x+i*4,y,1+(i*37%3),54,ink)}
 const stamp=(text,x,y)=>{
  c.save();c.translate(x,y);c.rotate(-.14);c.globalAlpha=.8
  c.lineWidth=4;c.strokeStyle=red;c.strokeRect(0,0,246,60)
  type(text,12,43,34,red,'monospace','bold',220)
  c.restore()
 }
 const note=title==='SHIFT HANDOVER'||title==='P.S.'||title.startsWith('I took')
 if(note){
  rect(0,0,768,110,'#9b78421c')
  for(let y=207;y<h;y+=97)rect(0,y,768,2,'#48678350')
  rect(74,0,2,h,'#bf534e68')
  type('NIGHT DESK     /     PERSONAL',95,70,24,red)
  lines.forEach((line,i)=>{
   c.save();c.translate(96,189+i*122);c.rotate([-.016,.009,-.02,-.009][i])
   type(line,0,0,i?49:55,'#1a3556','"Segoe Print", cursive','italic',615);c.restore()
  })
  type('M.',551,h-125,72,blue,'"Segoe Print", cursive','italic')
  c.save();c.translate(385,h*.59);c.rotate(-.012)
  const crease=c.createLinearGradient(0,-24,0,24)
  for(const [t,col] of [[0,'#24180000'],[.46,'#3018002c'],[.54,'#fffdea99'],[1,'#fffdea00']])crease.addColorStop(t,col)
  rect(-412,-24,824,48,crease);c.restore()
  return true
 }
 if(title==='IDENTIFICATION'){
  rect(0,0,768,178,blue)
  type('RELAY OPERATIONS',46,67,32,'#bdd5c6')
  type(title,44,143,67,'#fff4d7')
  for(let i=0;i<52;i++){
   c.strokeStyle='#325c6029';c.beginPath()
   c.ellipse(384,400,280,70,i*.061,0,Math.PI*2);c.stroke()
  }
  rect(287,194,194,32,'#3a3835')
  type(body[0],44,505,61);rule(548)
  type(body[1],44,668,89,red);type(body[2],47,737,39)
  rect(0,h-187,768,110,ink)
  rect(0,h-69,768,69,blue);type('SIGNALS     /     STAFF ONLY',52,h-27,27,'#f1ddaf')
  return true
 }
 if(title==='RELAY REPORT'||title.startsWith('WIRE')||title==='TEST 86'||title==='COPY  01'){
  for(let y=23;y<h;y+=42)for(const x of [16,751]){
   c.fillStyle='#4735248a';c.beginPath();c.arc(x,y,6,0,7);c.fill()
  }
  type('TT  /  06        AUTOMATIC TRANSCRIPT',52,57,23,blue)
  rule(80);type(title,47,157,62,red);rule(187)
  body.forEach((s,i)=>type(s,48,263+i*85,44))
  rule(h-139);bars(51,h-103);stamp(title.startsWith('WIRE')?'RECEIVED':'FILE COPY',453,h-85)
  return true
 }
 if(title==='LOCAL NEWS'||title==='MISSING'){
  type(title,47,120,86,title==='MISSING'?red:ink,'Georgia')
  rule(151);rule(157)
  type(body[0],44,243,60,ink,'Georgia')
  type(body[1],46,304,40,ink,'Georgia','italic')
  type(body[2],46,359,36,red)
  for(let j=0;j<3;j++)for(let i=0;i<25;i++){
   for(let k=0;k<6;k++)rect(48+j*230+k*33,399+i*9,13+((j*39+i*31+k*7)%18),4,'#3c291887')
  }
  return true
 }
 if(title.startsWith('DISK')){
  rect(0,0,768,120,blue);type(title,43,86,63,'#fff6d9')
  type('1.44 MB',531,80,38,'#fff6d9')
  type(body[0],47,247,76,ink,'Arial','bold italic')
  rule(289);bars(48,346);stamp(body[1],445,371)
  return true
 }
 return false
}
