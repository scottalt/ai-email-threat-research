// One shift of memory. Nothing leaves the room or survives a reload.
const noticed=new Set()
const last=new Map()
let rounds=0
function pick(id,lines){
 const earlier=last.get(id)
 const options=lines.filter(line=>line!==earlier)
 const line=options[Math.floor(Math.random()*options.length)]
 last.set(id,line)
 return line
}
export function notice(id,msg){
 const again=noticed.has(id)
 noticed.add(id)
 if(id==='cup')return again?pick(id,[
   "Still cold. I checked. With my eyes.",
   "You keep picking it up. I keep hoping the coffee comes back.",
   "Careful. That ring is how I know where the mug goes."
 ]):"Two sugars. M always stirred three times. I could set my clock by it."
 if(id==='disk'&&again)return "Easy. That's the only photo I have of my source code."
 if(id==='office6'&&again)return pick(id,[
   "That's our own room coming back down the line. Hear the fan?",
   "Still no answer. I can hear you breathing twice."
 ])
 if(id==='office7'&&again)return pick(id,[
   "October. That's when they cut this line. Nobody told the fax.",
   "03:12 again. At least the machine is consistent."
 ])
 if(id==='lock'&&again)return "Still locked. I like your optimism."
 return msg
}
export function halfway(){
 if(noticed.has('cup'))return ["Halfway. If you make coffee, leave hers where it is.",'quiet']
 if(noticed.has('disk'))return ["Halfway. Plenty of room left on that floppy. Probably.",'wry']
 return [pick('half',[
  "Halfway. I'd stretch my legs if I could find them.",
  "Five down. I took the liberty of counting twice.",
  "Halfway. Take a breath. I'll keep an ear on the rain."
 ]),'wry']
}
export function opening(solved){
 rounds++
 if(rounds===1)return solved?["Remember 03:12. Inspect shows where a reply goes.",'quiet']:["Use Inspect to see the addresses. Then set confidence.",'plain']
 return [pick('return',[
   "Another shift? Good. The rain was running out of things to say.",
   "I kept your chair warm. Well. The monitor did.",
   "Back already. I was just about to start talking to the lamp."
 ]),'wry']
}
export function reaction({result,index,streak},lastMiss){
 if(!result.correct){
  if(lastMiss===index-1)return [pick('pair',[
   "Take a breath. I'll hold the next one. Read the analysis.",
   "We've got time. Show Mail brings that one back."
  ]),'soft']
  if(result.card.isPhishing)return [pick('miss',[
   "That one slipped through. I've kept a copy under Show Mail.",
   "That was phishing. Let's put the mail beside the analysis.",
   "A miss. It happens. Show Mail lets you take another look."
  ]),'soft']
  return [pick('false',[
   "That one was real. Which bit made you hesitate?",
   "False alarm. I'd rather you ask. Take another look at Show Mail.",
   "Genuine, as it turns out. The analysis is worth a look."
  ]),'soft']
 }
 if(lastMiss===index-1)return [pick('recovery',[
   "There you are. Knew you'd get the next one.",
   "Good recovery. I'm leaving that one on the highlight reel.",
   "That's it. You didn't let the last one rattle you."
 ]),'bright']
 if(streak===3)return [pick('three',[
   "Three straight. I'm trying very hard to look unimpressed.",
   "Three in a row. My little green light is getting ideas."
 ]),'wry']
 if(streak===7)return ["Seven. All right, I'm impressed.",'bright']
 if(!index)return [pick('first',[
   "Good start. Show Mail lets you take a victory lap.",
   "One for you. Zero for the inbox. Show Mail if you want a replay."
 ]),'bright']
 return null
}
