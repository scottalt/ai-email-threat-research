import {goal} from './journal.js'
import {halfway,opening,reaction} from './companion.js'
import {caseScreen,relay,shiftLog} from './relay.js'
﻿/* An illuminated texture on the original cabinet mesh. All hit tests use the
   actual glass UVs. No session data, scoring or deal generation lives here. */
export function bootOffice({ scene, el, crt, speak, silence, clickFx, reduced, firstShift, mystery, changeShift }) {
  const {surface,tube} = scene.mountDisplay()
  const c = surface.getContext('2d', { alpha: false })
  c.scale(2, 2)
  const green = '#9bffbe',
    ice = '#e0f9e9',
    muted = '#94bfb2',
    gold = '#ffc06b',
    red = '#ff8b78',
    dark = '#061513'
  let state,
    level = 0,
    controls = [],
    hover = '',
    page = 0,
    details = false,
    wide = false,
    review = -1,
    previous = ''
  const raster = el.querySelector('.raster')
  raster.replaceChildren()
  el.style.setProperty('background', 'transparent', 'important')
  el.style.setProperty('box-shadow', 'none', 'important')
  raster.style.setProperty('background', 'transparent', 'important')
  const semantic = document.createElement('div')
  semantic.style.cssText =
    'position:absolute;inset:0;opacity:0;pointer-events:none;overflow:hidden'
  raster.append(semantic)
  const pocket=document.createElement('div')
  pocket.id='pocket'
  el.parentElement.append(pocket)
  const brandNotice='Brand names are used for realism only. No affiliation or endorsement.'
  const showNotice=()=>state?.mode!=='research'&&['playing','feedback','summary'].includes(state?.phase)
  const compact=()=>innerWidth/innerHeight<=1.1
  let parts=[],buttonText=false
  // On phones the DOM pocket covers the glass and the room stops rendering.
  // Lay out controls there without painting the hidden 2000x1300 canvas.
  const covered=()=>compact()&&!wide&&document.body.classList.contains('flat')
  let blind=false,stale=false,laidOut,jetReady=false
  const wrapped=new Map()
  const action = (name, n) => window.command?.(name, n)
  function rect(x, y, w, h, color) {
    if(blind)return
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function text(
    t,
    x,
    y,
    size = 22,
    color = ice,
    align = 'left',
    max = 900,
    bold = false,
  ) {
    if(!buttonText&&compact()&&t)parts.push({label:String(t),color,size,y})
    if(blind)return
    c.fillStyle = color
    c.textAlign = align
    c.font = (bold ? 'bold ' : '') + size + 'px jet,monospace'
    c.fillText(String(t ?? ''), x, y, max)
  }
  function key(name, x, y, w, h, run, color = green, primary = false) {
    const hot = hover === name
    const control={name,x,y,w,h,run,color,primary}
    controls.push(control)
    if(compact()&&name!=='DESK VIEW'&&name!=='ZOOM IN')parts.push(control)
    buttonText=true
    rect(x, y, w, h, hot ? ice : primary ? color : '#33584d')
    if (!primary && !hot) rect(x + 1.5, y + 1.5, w - 3, h - 3, '#102d26')
    text(
      name,
      x + w / 2,
      y + h / 2 + 8,
      h > 55 ? 26 : 20,
      hot || primary ? dark : color,
      'center',
      w - 20,
      true,
    )
    buttonText=false
  }
  function rows(str, width, size) {
    const id=size+' '+width+' '+str
    if(wrapped.has(id))return wrapped.get(id)
    c.font = size + 'px jet,monospace'
    const out = []
    for (const para of str.split('\n')) {
      let line = ''
      for (let word of para.split(/\s+/)) {
        if (c.measureText(line + ' ' + word).width > width && line) {
          out.push(line)
          line = ''
        }
        while (c.measureText(word).width > width) {
          let n = Math.floor(width / (size * 0.65))
          out.push(word.slice(0, n))
          word = word.slice(n)
        }
        line += (line ? ' ' : '') + word
      }
      out.push(line)
    }
    // Fallback metrics must not outlive the font load.
    if(jetReady||=document.fonts.check('20px jet')){
      if(wrapped.size>3)wrapped.clear()
      wrapped.set(id,out)
    }
    return out
  }
  function documentText(str, y, count = 6) {
    const lines = rows(str, 858, 23)
    const pages = Math.max(1, Math.ceil(lines.length / count))
    page = Math.min(page, pages - 1)
    const slice=lines.slice(page*count,(page+1)*count)
    if(compact())parts.push({label:slice.join(' '),size:16,color:ice})
    buttonText=true
    slice
      .forEach((line, i) => text(line, 70, y + 31 * i, 23, ice, 'left', 854))
    buttonText=false
    if (pages > 1) {
      text(page + 1 + ' / ' + pages, 687, 455, 18, muted, 'right')
      if (page) key('PREV', 703, 425, 96, 40, () => page--)
      if (page < pages - 1) key('MORE', 810, 425, 116, 40, () => page++)
    }
  }
  function briefing(){
    const study=state.progress<30
    text('SIGINT   /   NIGHT SHIFT',68,151,24,gold)
    if(!mystery){
      text('Read each email and decide if it is genuine.',68,225,26,ice)
      text('Set your confidence, then choose PHISHING or LEGIT.',68,289,25,green)
      text('After each call, review your feedback.',68,355,24,ice)
      return
    }
    text('M left her coat here. At 03:12, the relay went dark.',68,202,25,ice)
    text('Her badge just opened the lobby. Who is wearing it?',68,241,25,ice)
    text('Read each email. Set your confidence first,',68,298,24,green)
    text('then choose PHISHING or LEGIT.',68,334,24,green)
    text(study?'Three ten-email shifts. Check Shift Log after each.':'Three Freeplay rounds. Open Shift Log after each.',68,386,22,gold)
  }
  function skyline() {
    if(!blind)skylineArt()
    text('NIGHT SHIFT     /     01', 73, 156, 21, gold)
    text('THREAT', 68, 242, 89, ice, 'left', 580, true)
    text('TERMINAL', 68, 326, 89, green, 'left', 565, true)
    text(mystery?'GOAL   /   '+goal():state.progress<30?'Help researchers study phishing detection.':'MAIL DEFENSE    /    SELECT MODE',74,376,21,mystery?gold:muted)
  }
  function skylineArt() {
    c.save()
    c.beginPath()
    c.rect(46, 105, 908, 300)
    c.clip()
    const sky = c.createLinearGradient(0, 105, 0, 404)
    sky.addColorStop(0, '#0b2528')
    sky.addColorStop(0.58, '#155152')
    sky.addColorStop(1, '#e08c54')
    rect(46, 105, 908, 300, sky)
    for (let y = -92; y < 92; y += 4) {
      const dx = Math.floor(Math.sqrt(92 ** 2 - y * y))
      rect(745 - dx, 241 + y, dx * 2, y > 30 ? 3 : 4, '#ffd27e')
    }
    for (let i = 0; i < 56; i++)
      rect(
        60 + ((i * 113) % 882),
        115 + ((i * 37) % 103),
        (i % 3) + 1,
        2,
        '#a3e5d3',
      )
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 34; i++) {
        const x = 44 + i * 30 - j * 11,
          w = 24 + ((i * 17 + j) % 27),
          y = 308 + j * 34 - ((i * 31 + j * 57) % 82)
        rect(x, y, w, 413 - y, ['#305453', '#193b39', '#0a211f'][j])
        for (let z = 4; z < w - 2; z += 7)
          for (let v = y + 6; v < 401; v += 9)
            if ((z * 13 + v * 7 + i * 3) % 17 < 4)
              rect(x + z, v, 3, 4, (z + v) % 3 ? '#70ab93' : '#f5c278')
      }
    for (let i = 0; i < 4; i++)
      rect(824 - i * 7, 164 + i * 22, 5 + i * 14, 230 - i * 22, '#0a2224')
    rect(825, 136, 2, 40, '#0a2224')
    rect(823, 135, 6, 5, red)
    for (let y = 217; y < 342; y += 9)
      for (let x = 808; x < 845; x += 7) if ((x + y) % 3) rect(x, y, 3, 4, gold)
    const shade = c.createLinearGradient(0, 0, 804, 0)
    shade.addColorStop(0, '#051917')
    shade.addColorStop(0.53, '#061d1aef')
    shade.addColorStop(1, '#09201b00')
    rect(46, 105, 908, 300, shade)
    c.restore()
  }
  let caseView=0, restored=false
  let nudge, reminded=false, researchReturn=false, lastMiss=-2
  const sound=detail=>document.body.dispatchEvent(new CustomEvent('office-sfx',{detail}))
  let remaining=0, clock
  function setScene(view){
    caseView=view
    if(![6,7,9,10].includes(view)){
      clearInterval(clock)
      remaining=0
    }
  }
  function takeCall(timed){
    setScene(6)
    sound('knock')
    if(!timed)return
    remaining=45
    clock=setInterval(()=>{
      if(!mystery||state?.phase!=='start'||![6,7,9,10].includes(caseView)){
        clearInterval(clock);return
      }
      if(document.hidden||document.body.hasAttribute('data-paused'))return
      remaining--
      if(!remaining){
        setScene(13);sound('line');draw();sync()
        return
      }
      if([30,15,5].includes(remaining))sound('knock')
      // Keep focus, scroll and touch targets stable while time passes.
      draw()
      const readout=pocket.querySelector('[data-countdown]')
      if(readout)readout.textContent=countdown()
    },1000)
  }
  function countdown(){
    return (remaining>30?'LIFT RISING':remaining>15?'YOUR FLOOR':remaining>5?'HALLWAY':'AT THE DOOR')+' / '+remaining+'s'
  }
  function nextLead(progress){
    if(!mystery)return progress<30?'Select Research to begin a round.':'Pick Freeplay for another round or try Daily.'
    if(relay.closed||relay.complete)return relay.lead
    if(relay.both)return 'Open Case 06. Compare the printout with the directory.'
    if(!relay.paper)return 'Look under the desk. M left a printout by the bin.'
    return 'Try the coat by the door. M kept a card in the pocket.'
  }
  function reviewTip(result){
    if(result.correct)return result.card.isPhishing?'You caught it. Read the analysis for the tell.':'That one was real. Keep the same care on the next one.'
    return result.card.isPhishing?'That one got through. Try Show Mail, then compare the analysis.':'That was genuine. Check which detail made you suspicious.'
  }
  function ask(){
    clearTimeout(nudge)
    if(state.phase==='start'){
      if(caseView===9||caseView===10)return speak('Keep the recording. Cut the source off from the door lock.')
      if(caseView===6||caseView===7)return speak('Use a number you already trust. A voice alone is not proof.')
      if(caseView===2)return speak('Read both addresses. Where would your reply actually go?')
      if(caseView===4&&relay.tape)return speak(!relay.decoded?'Check the seconds on both recordings.':!relay.traced&&relay.shifts>=2?'TX means transmit. Which device actually sent the voice?':relay.lead)
      if(firstShift||details)return speak('Set your confidence before you decide. You can change it until you answer.')
      return speak(nextLead(state.progress))
    }
    if(state.phase==='playing'){
      if(details)return speak('Compare the full addresses. Use Message to read the request again.')
      if(level)return speak('Now choose Phishing or Legit. You can still change your confidence.')
      return speak('Inspect shows the full addresses. Then choose how sure you are.')
    }
    if(state.phase==='feedback')return speak(details?'Switch back to Analysis to compare your reasoning.':reviewTip(state.result))
    if(state.phase==='summary'){
      const miss=state.results.findIndex(r=>!r.correct)
      speak(review>=0?'Pick another number to compare, or return to the terminal.':miss>=0?'Try message '+(miss+1)+'. I saved the explanation for you.':nextLead(state.progress))
    }
  }
  function say([line,mood]){speak(line,null,mood)}
  function guide(data){
    clearTimeout(nudge)
    if(previous)silence()
    if(data.phase==='start'){
      if(researchReturn){researchReturn=false;sound('ring');speak(nextLead(data.progress),null,'quiet')}
      else if(!firstShift&&previous===''&&mystery)speak(nextLead(data.progress))
    }
    if(data.phase==='playing'){
      if(!data.index){
        reminded=false;lastMiss=-2
        say(opening(mystery&&relay.complete))
      }else if(data.index===Math.floor(data.total/2))say(halfway())
      else if(data.index===data.total-1)speak('Last message. Then we can review the shift.')
      if(!reminded)nudge=setTimeout(()=>{
        if(state?.phase!=='playing'||level||document.hidden||document.body.dataset.paused||!crt.on)return
        reminded=true
        speak('Still reading? When ready, turn the dial or pick a confidence level.')
      },22000)
    }
    if(data.phase==='feedback'&&data.result){
      const reply=reaction(data,lastMiss)
      if(reply)say(reply)
      if(!data.result.correct)lastMiss=data.index
    }
    if(data.phase==='summary'){
      const miss=data.results?.findIndex(r=>!r.correct)??-1
      if(mystery&&!relay.closed)sound(relay.shifts===3?'ring':'knock')
      if(restored)say(["It sounds like her. Open The Last Call. Let's make sure.",'quiet'])
      else if(miss>=0)say(['I bookmarked message '+(miss+1)+' for us. Pick its number to review it.','soft'])
      else say(["Perfect. Give me a second. I've never had to polish this many green lights.",'bright'])
    }
  }
  window.addEventListener('relay-update',()=>{if(state?.phase==='start'){draw();sync()}})
  function draw(force) {
    if (!state) return
    blind=stale=force!==true&&covered()
    controls = []
    parts=[]
    const { phase, name, index, total, points, mail, result, results, streak } =
      state
    if(!blind){
      const bg = c.createRadialGradient(400, 200, 20, 500, 300, 620)
      bg.addColorStop(0, '#12342c')
      bg.addColorStop(1, '#051412')
      rect(0, 0, 1000, 650, bg)
    }
    if(['start','playing','feedback','summary'].includes(phase))key('ASK SIGINT',52,41,146,44,ask,green)
    text(
      phase === 'start' || phase === 'daily_complete'
        ? name.toUpperCase() + '   LV ' + state.level
        : points + ' PTS   /   ' + streak + ' STREAK',
      209,
      71,
      19,
      muted,
      'left',
      234,
    )
    key(state.sound ? 'SFX ON' : 'SFX OFF', 462, 41, 121, 44, () => action('audio'), gold)
    key(wide ? 'ZOOM IN' : 'DESK VIEW', 595, 41, 174, 44, () => {
      wide = !wide
      scene.setView(wide ? 'title' : 'app', reduced)
    })
    if(mystery&&phase==='start'&&remaining)text(countdown(),940,71,19,gold,'right',215)
    else if(mystery&&phase==='start')key('STAND UP',781,41,159,44,standUp,gold)
    else if(phase==='start')key('CLASSIC VIEW',781,41,159,44,()=>action('classic'),muted)
    else key('READER', 781, 41, 159, 44, () => action('reader'), muted)
    rect(49, 96, 902, 2, '#437260')
    if(phase==='start'&&[4,5].includes(caseView)){
      shiftLog({text,key,green,ice,muted,gold,speak,close:()=>caseView=0},caseView===5,v=>caseView=v)
    }else if(phase==='start'&&caseView){
      caseScreen({text,key,green,ice,muted,gold,red,speak,takeCall,close:()=>setScene(0)},caseView,setScene)
    }else if (phase === 'start') {
      if(firstShift||details)briefing()
      else skyline()
      if(mystery&&!details&&!firstShift)key('QUEST LOG / INVENTORY',645,242,285,52,()=>window.dispatchEvent(new Event('case-notes')),green)
      if(mystery&&!details&&!firstShift)key('BACK TO DESK',645,304,285,52,()=>changeShift(false),muted)
      if(mystery&&!details&&!firstShift&&relay.ending)key(relay.closed?'CASE 06 / CLOSED':'THE LAST CALL',645,117,285,52,()=>{setScene(relay.closed?8:12);sound('ring')},gold)
      if(mystery&&!details&&!firstShift)key('SHIFT LOG / '+relay.shifts+' OF 3',645,181,285,52,()=>{caseView=4},ice)
      if(mystery&&!relay.ending&&!details&&!firstShift){
        key(relay.complete?'CASE 06 / VERIFIED':'CASE 06 / 03:12',645,119,285,52,()=>{caseView=relay.complete?3:1},gold)
      }
      if (details) {
        text('Use the dial or select a confidence level on screen.',53,466,23)
        key('BACK', 50, 524, 900, 69, () => (details = false))
      } else if(firstShift){
        const study=state.progress<30
        key(study?'RESEARCH MODE   >':'START FREEPLAY   >',52,421,595,77,()=>action(study?'study':'start'),green,true)
        key('ALL OPTIONS',663,421,284,77,()=>{firstShift=false})
        key('BACK TO DESK',619,519,328,55,()=>changeShift(false),muted)
        key('QUEST LOG',52,519,235,55,()=>window.dispatchEvent(new Event('case-notes')))
        key('REPLAY SIGINT',298,519,308,55,()=>speak('M never signed out. Read the mail, set your confidence, then make your call.'))
        text(state.dealError||'3D BETA ? IN TESTING   /   GAME PROGRESS IS SAVED',500,605,16,state.dealError?gold:muted,'center')
      } else {
        const capped = state.progress >= 30
        key(capped ? 'START FREEPLAY   >' : 'RESEARCH MODE   >', 52, 421, 595, 77,
          () => action(capped ? 'start' : 'study'), green, true)
        key('HOW TO PLAY', 663, 421, 284, 77, () => {details=true;speak('Read the mail. Set your confidence, then choose phishing or legit.')})
        const modes = [
          ['DAILY', 'daily', 20, gold],
          ['PVP', 'duel', 10, '#ffa6cf'],
          ['DEADLOCK', 'survival', 30, red],
          mystery ? ['READER', 'reader', 0, '#96def4'] : ['EXPLORE OFFICE', 'shift', 0, muted],
        ]
        modes.forEach(([label,id,at,color],i)=>{
          const x = 52 + i*226
          if(state.progress >= at) key(label,x,513,217,61,()=>id==='shift'?changeShift(true):action(id),color)
          else text(label+' / '+at,x+108,551,19,muted,'center',209)
        })
        text(state.dealError||(mystery?nextLead(state.progress):'Office mystery optional. Classic View skips 3D on this device.'),500,605,16,state.dealError?gold:muted,'center')
      }
    } else if (phase === 'daily_complete') {
      text('DAILY   /   '+new Date().toISOString().slice(0,10),53,161,24,gold)
      text('Daily complete',52,240,51,green)
      rect(52,277,890,2,'#437260')
      text(points+' PTS',52,360,48,green)
      text((state.dailyCorrect??0)+' / '+total+' correct',934,360,31,ice,'right')
      text('The next challenge opens at midnight UTC.',53,444,26,muted)
      key('BACK TO TERMINAL',52,509,893,70,()=>action('home'),green,true)
    } else if (phase === 'playing' && mail) {
      text((state.mode === 'daily' ? 'DAILY   /   ' : 'INBOX   /   ') + (index + 1) + ' OF ' + total, 55, 141, 22, gold)
      key(details ? 'MESSAGE' : 'INSPECT', 632, 109, 180, 45, () => {
        details = !details
        page = 0
      })
      key('QUIT', 825, 109, 118, 45, () => action('quit'), muted)
      text(mail.subject || 'Message', 56, 195, 32, ice, 'left', 884, true)
      text(mail.from, 57, 231, 21, green, 'left', 875)
      rect(56, 247, 886, 2, '#36594e')
      const links = mail.body.match(/(?:https?:\/\/|www\.)[^\s)]+/g) || []
      const evidence = [
        'From: ' + mail.from,
        mail.replyTo && 'Reply-to: ' + mail.replyTo,
        mail.sentAt && 'Sent: ' + mail.sentAt,
        mail.attachmentName && 'Attachment: ' + mail.attachmentName,
        ...links.map((l) => 'Link: ' + l),
      ].filter(Boolean)
      documentText(details ? evidence.join('\n') : mail.body, 283, 5)
      text('CONFIDENCE', 55, 453, 20, gold)
      for (const [i, v] of ['1x GUESS', '2x LIKELY', '3x CERTAIN'].entries())
        key(
          v,
          52 + i * 302,
          476,
          292,
          48,
          () => action('dial', i + 1),
          green,
          level === i + 1,
        )
      if (level) {
        key('PHISHING', 52, 537, 442, 65, () => action('phishing'), red, true)
        key('LEGIT', 505, 537, 442, 65, () => action('legit'), green, true)
      } else
        text(
          'Select confidence or turn the dial.',
          500,
          582,
          22,
          muted,
          'center',
        )
    } else if (phase === 'feedback' && result) {
      const color = result.correct ? green : red
      text(
        'SIGINT   /   ANALYSIS     ' + (index + 1) + ' OF ' + total,
        58,
        154,
        23,
        gold,
      )
      text(
        result.correct ? 'GOOD CALL' : 'MISSED CALL',
        52,
        232,
        66,
        color,
        'left',
        670,
        true,
      )
      text(
        (result.pointsEarned > 0 ? '+' : '') + result.pointsEarned + ' PTS',
        935,
        224,
        34,
        color,
        'right',
      )
      text(result.card.isPhishing ? 'PHISHING' : 'LEGITIMATE', 57, 273, 24, ice)
      documentText(details ? result.card.body : result.card.explanation, 320, 4)
      key(details ? 'ANALYSIS' : 'SHOW MAIL', 53, 507, 300, 76, () => {
        details = !details
        page = 0
      })
      key(
        index + 1 === total ? 'DEBRIEF   >' : 'NEXT MESSAGE   >',
        370,
        507,
        578,
        76,
        () => action('next'),
        green,
        true,
      )
    } else if (phase === 'summary' && results) {
      const hits = results.filter((x) => x.correct).length
      text('SHIFT COMPLETE', 52, 174, 48, green, 'left', 870, true)
      text(
        hits + ' / ' + total + ' CORRECT     ' + points + ' PTS',
        55,
        228,
        30,
        ice,
      )
      results.forEach((r, i) =>
        key(
          String(i + 1),
          54 + 89 * i,
          259,
          78,
          52,
          () => {
            review = i
            page = 0
          },
          r.correct ? green : red,
          i === review,
        ),
      )
      if(restored&&review<0)text('NEW   /   Open THE LAST CALL at the terminal.',59,450,22,gold)
      if (review < 0){
        const miss=results.findIndex(r=>!r.correct)
        text(miss<0?'All clear. Select any message to review it.':'Review a red number. Start with message '+(miss+1)+'.',59,377,24,muted)
        if(!restored)text(nextLead(state.progress),59,450,22,gold)
      }
      else documentText(results[review].card.explanation, 356, 3)
      key(
        'RETURN TO TERMINAL',
        53,
        510,
        894,
        78,
        () => action('home'),
        green,
        true,
      )
    } else
      text(
        phase === 'checking' ? 'CHECKING TRANSMISSION ...' : 'CONNECTING ...',
        500,
        340,
        30,
        green,
        'center',
      )
    if(showNotice())text(brandNotice,500,625,18,ice,'center',856)
    if(!blind)tube.refresh()
    blind=false
  }
  const focusedName=()=>!compact()&&document.hasFocus()&&semantic.contains(document.activeElement)
    ?document.activeElement.textContent:''
  // Rebuilding the controls restores keyboard focus, which highlights that
  // control. Highlight it in the first paint instead of painting twice.
  function repaint(){
    const held=focusedName(),before=hover
    if(held)hover=held
    draw()
    if(held&&held!==before&&!controls.some(k=>k.name===held)){
      hover=before
      if(controls.some(k=>k.name===before))draw()
    }
    sync()
  }
  // Game republishes on profile refreshes. An identical frame needs no work,
  // and rebuilding the phone controls can swallow a tap already in progress.
  const same=(a,b)=>{
    const keys=new Set([...Object.keys(a),...Object.keys(b)])
    for(const k of keys){
      if(k==='mail'&&a.mail&&b.mail?!same(a.mail,b.mail):a[k]!==b[k])return false
    }
    return true
  }
  let welcomed=false
  function update(data, confidence) {
    if(firstShift&&!welcomed&&data.phase==='start'){
      welcomed=true
      speak('Read the mail. Pick your confidence, then tell me if it’s phishing.')
    }
    if(mystery&&data.phase==='playing'&&['freeplay','research','daily'].includes(data.mode)){
      firstShift=false
      relay.mark(64)
    }
    const id = data.mode + data.phase + data.index
    const live=state&&id===previous
    if(live&&level===confidence&&same(state,data)){
      state=data
      crt.sync(false,level||1)
      return
    }
    if(data.phase!=='summary')restored=false
    if(mystery&&data.phase==='summary'&&previous!==id&&data.total===10&&data.index===9){
      const study=data.mode==='research'
      if(study||(['daily','freeplay'].includes(data.mode)&&data.results?.length===10)){
        const wasOpen=relay.ending
        relay.finishShift()
        researchReturn=study
        restored=!wasOpen&&relay.ending
      }
    }
    if (['roguelike','h2h','research'].includes(data.mode)) {
      clearTimeout(nudge)
      if(state)silence()
      if(wide){wide=false;scene.setView('app',true)}
      previous=id
      state=null
      controls=[]
      pocket.hidden=true;pocket.replaceChildren();semantic.replaceChildren()
      rect(0,0,1000,650,dark)
      tube.refresh()
      return
    }
    if (id !== previous) {
      if(data.phase==='start'&&mystery&&relay.both)firstShift=false
      guide(data)
      previous = id
      pocket.scrollTop=0
      caseView=0
      details = false
      page = 0
      review = -1
      hover = ''
    }
    state = data
    level = confidence
    // Turning the dial renders the room at once. Paint the new confidence first
    // so that render carries it, instead of waiting for the next room frame.
    if(!live)crt.sync(false, level || 1)
    repaint()
    if(live)crt.sync(false, level || 1)
  }
  function activate(k) {
    if (!crt.on || !k || document.getElementById('paths')) return
    clickFx()
    if(k.name!=='ASK SIGINT')clearTimeout(nudge)
    k.run()
    if(state?.phase==='start'&&k.name!=='ASK SIGINT')pocket.scrollTop=0
    hover = ''
    // Standing hides the controls. The sit-down handler redraws them.
    if(k.run===standUp&&document.body.hasAttribute('data-walk'))return
    repaint()
  }
  function sync() {
    laidOut=compact()
    pocket.hidden=!state||!crt.on||!compact()||wide
    semantic.hidden=compact()
    if(compact()){
      pocket.replaceChildren(...parts.map(item=>{
        const node=document.createElement(item.run?'button':'p')
        node.textContent=item.name||item.label
        if(item.run){
          node.onclick=()=>activate(item)
          if(/^([1-9]|10)$/.test(item.name))node.classList.add('number')
          if(item.y===41)node.classList.add('utility')
          node.classList.toggle('selected',item.primary)
          if(!item.primary)node.style.color=item.color
        }else{
          node.style.color=item.color
          if(item.size>=30)node.style.fontSize='20px'
          if(item.y===71&&remaining&&item.label===countdown())node.dataset.countdown=''
          if(item.y===71)node.classList.add('identity')
        }
        return node
      }))
      return
    }
    const focused = semantic.contains(document.activeElement)
      ? document.activeElement.textContent
      : null
    semantic.replaceChildren(
      ...(showNotice()?[brandNotice]:[]),
      ...controls.map((k) => {
        const button = document.createElement('button')
        button.textContent = k.name
        button.onclick = (e) => {
          e.stopPropagation()
          activate(k)
        }
        button.onfocus = () => {
          if(hover === k.name)return
          hover = k.name
          draw()
        }
        return button
      }),
    )
    if (focused)
      Array.from(semantic.children)
        .find((b) => b.textContent === focused)
        ?.focus({ preventScroll: true })
  }
  function locate(e) {
    const point = tube.hit(e.clientX, e.clientY)
    return (
      point &&
      controls.find(
        (k) =>
          point[0] >= k.x &&
          point[0] < k.x + k.w &&
          point[1] >= k.y &&
          point[1] < k.y + k.h,
      )
    )
  }
  el.onpointermove = (e) => {
    const name = locate(e)?.name || ''
    if (hover !== name) {
      hover = name
      el.style.cursor = name ? 'pointer' : 'default'
      draw()
    }
  }
  el.onpointerleave = () => {
    if(!hover)return
    hover = ''
    draw()
  }
  el.onclick = (e) => activate(locate(e))
  window.addEventListener('keydown', (e) => {
    if (
      document.querySelector('#explore[aria-expanded=true]') ||
      !crt.on ||
      e.repeat ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest('input,dialog') ||
      (e.target.closest('button')&&e.key.toLowerCase()!=='h') ||
      document.querySelector('#keepsake[open]')
    )
      return
    const name = {
      h: 'ASK SIGINT',
      p: 'PHISHING',
      l: 'LEGIT',
      i: 'INSPECT',
      d: wide ? 'ZOOM IN' : 'DESK VIEW',
    }[e.key.toLowerCase()]
    const k = controls.find((k) =>
      name
        ? k.name === name
        : /^[123]$/.test(e.key)
          ? k.name.startsWith(e.key + 'x')
          : e.key === 'Enter' && /^(START FREEPLAY|RESEARCH MODE|NEXT MESSAGE|DEBRIEF|RETURN TO TERMINAL)/.test(k.name),
    )
    if (k) {
      e.preventDefault()
      activate(k)
    }
  })
  function standUp(){
    if(!mystery||state?.phase!=='start')return
    // The walk camera shows the glass before any later draw can reach it.
    if(stale)draw(true)
    setScene(0)
    wide=true
    pocket.hidden=true
    scene.beginShift()
    try{
      scene.setView('title',true)
      document.getElementById('walk-office')?.click()
    }finally{scene.endShift()}
  }
  window.addEventListener('leave-seat',standUp)
  document.body.addEventListener('look-around',({detail})=>{
    if(!detail && wide && state?.phase==='start'){
      wide=false
      scene.setView('app',reduced||compact())
      draw();sync()
    }
  })
  // The texture has a fixed size. Only crossing the phone breakpoint changes
  // it, so browser bars and keyboards must not rebuild the controls.
  window.addEventListener('resize', () => {
    if(state&&compact()!==laidOut)repaint()
  })
  // Paint a skipped frame if another path uncovers the glass.
  new MutationObserver(()=>{if(stale&&!covered())draw()})
    .observe(document.body,{attributes:true,attributeFilter:['class']})
  document.fonts.ready.then(()=>draw())
  return { draw: update, shift(story,first){
    mystery=story
    firstShift=first
    wide=false
    previous=''
    clearTimeout(nudge)
    if(!story)scene.setView('app',true)
    update(...window.terminal.latest)
  }, lead:()=>state?.phase==='start'?nextLead(state.progress):null, power: () => {tube.refresh();if(state)sync()} }
}
