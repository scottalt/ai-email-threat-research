// Keep the flash and the arrival of sound on the same visible scene clock.
export function storm(onThunder,random=Math.random){
 let next,at,arrival,previous
 const strike={light:0,x:0,range:0}
 return (time,enabled)=>{
  strike.light=0
  if(!enabled||time-previous>2||time<previous){
   next=at=arrival=previous=undefined
   return strike
  }
  previous=time
  next??=time+9+random()*7
  if(time>=next){
   at=time
   strike.range=.85+random()*1.65 // kilometres
   strike.x=895+random()*245
   arrival=at+strike.range/.343
   next=at+38+random()*68
  }
  if(at!==undefined){
   const t=time-at
   // One diffuse sheet flash with a longer illuminated cloud tail.
   strike.light=(1-Math.exp(-t*31))*Math.exp(-t*4.6)*1.56/Math.sqrt(strike.range)
   if(t>1.65)at=undefined
  }
  if(time>=arrival){
   arrival=undefined
   onThunder(strike.range)
  }
  return strike
 }
}
