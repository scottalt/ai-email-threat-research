// Only handles presentation controls. The host owns persistence and speech.
export function bindDevices(root,actions){
 const lamp=root.querySelector('#lamp'),voice=root.querySelector('#rx-voice'),play=root.querySelector('#rx-play')
 lamp.onclick=()=>actions.lamp()
 voice.onclick=()=>actions.voice()
 play.onclick=()=>actions.play()
 return ({intro,lit,enabled,powered,hasRoom})=>{
  lamp.hidden=intro||!hasRoom
  const chain=root.querySelector('#lamp-chain')
  if(chain)chain.hidden=lamp.hidden||chain.classList.contains('dock')
  voice.hidden=play.hidden=intro
  play.disabled=!powered
  lamp.setAttribute('aria-pressed',lit)
  voice.setAttribute('aria-pressed',enabled)
  voice.textContent=enabled?'Voice':'Muted'
  lamp.title=lit?'Turn lamp off':'Turn lamp on'
  voice.title=enabled?'Mute SIGINT':'Enable SIGINT'
  play.title=powered?'Play SIGINT message':'Power on the terminal first'
 }
}
