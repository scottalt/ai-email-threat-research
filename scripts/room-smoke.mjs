// Only run against the isolated local Next server described in docs/room-cutover.md.
import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
const disabled = process.argv.includes('--disabled');
const base = disabled ? 'http://127.0.0.1:4362' : 'http://127.0.0.1:' + (Number(process.env.ROOM_SMOKE_PORT) || 4361);
const officePath = process.argv.includes('--default') ? '/play' : '/play?room=1&office=1';
const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
const player = {id:'fixture',authId:'fixture',displayName:'TESTER',background:'technical',
  researchGraduated:true,researchAnswersSubmitted:30,researchSessionsCompleted:3,
  totalSessions:6,xp:950,level:3,achievements:[],featuredBadges:[],themeId:'phosphor',
  seenMoments:['first_session_complete','first_correct','first_freeplay','pvp_unlock','first_daily','first_research','research_complete','daily_unlock']};
const deck = Array.from({length:10},(_,i)=>({_idx:i,id:'demo'+i,type:'email',
 from:'Example <sender@example.invalid>',subject:'Training card '+i,body:'Local example '+i,difficulty:'easy',authStatus:'unverified'}));
try {
 if(process.argv.includes('--duel'))await duel();
 const entryScenarios = ['missingOffice','deskAccess','deskWalk','classic','phoneEntry','deskEntry','phoneAccess','phoneMystery','phoneSkip','phoneSave','phoneOffice'];
 const modeScenarios = ['phoneModes','wideModes','deadlock'];
 const suites = {
   '--brand':['deskBrand'], '--soak':['deskWalk'], '--fresh':['phoneFresh'], '--story-study':['phoneStudyCase'], '--case':['phoneCase'], '--duel':[], '--deadlock':['deadlock'],
   '--phone-hidpi':['phoneMystery'],
   '--devices':['deskAccess','tabletAccess','phoneAccess','phoneMystery'],
   '--transition':['deskAccess','phoneMystery'], '--signin':['deskAccess','phoneAccess'],
   '--disabled':['disabled','disabledDesk','phoneDisabled'], '--modes':modeScenarios, '--entry':entryScenarios,
 };
 const suite = Object.keys(suites).find(flag=>process.argv.includes(flag));
 const highDpi=suite==='--devices'||suite==='--phone-hidpi';
 const scenarios = suite ? suites[suite] : [...modeScenarios,...entryScenarios,'phoneCase','phoneResearch',
   'phoneRound','research','play','small','blocked','race','switch','loss'];
 for(const scenario of scenarios){
  const modes=modeScenarios.includes(scenario);
  const login=scenario.endsWith('Access')||scenario==='phoneMystery';
  const tablet=scenario==='tabletAccess';
  const mobile=tablet||scenario.startsWith('phone');
  const page=await browser.newPage({hasTouch:mobile||login,isMobile:mobile,reducedMotion:mobile&&!scenario.endsWith('Access')?'reduce':'no-preference',deviceScaleFactor:highDpi&&mobile?2:1,viewport:tablet?{width:820,height:1180}:mobile||scenario==='small'?{width:390,height:844}:scenario==='wideModes'?{width:1920,height:1360}:{width:1440,height:900},serviceWorkers:'block'});
  page.setDefaultTimeout(18000);
  const assets=[],checks=[],deals=[],errors=[];
  let mysteryRequests=0;
  let answers=0,shops=0,advances=0,finishes=0;
  let cloud={run:'initial',flags:0},offline=false;
  const gate=Promise.withResolvers();
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;
   if(url.origin==='http://127.0.0.1:54329'||url.origin==='https://fixture.supabase.co'){
    const user={id:'fixture',app_metadata:{},user_metadata:{}};
    if(path.endsWith('/verify'))return route.fulfill({json:{access_token:'local',refresh_token:'local',expires_in:3600,token_type:'bearer',user}});
    return route.fulfill({json:user});
   }
   if(path==='/api/auth/ensure-user')return route.fulfill({json:{existing:true}});
   if(url.origin!==base)return route.abort();
   if(path.startsWith('/room/') || path.startsWith('/office/')){
    assets.push(path);
    if(scenario==='missingOffice')return route.fulfill({status:404,contentType:'text/html',body:'Unavailable'});
    if(scenario==='blocked')return route.abort();
    if(scenario==='race')return gate.promise.then(()=>route.continue());
   }
   if(!path.startsWith('/api/'))return route.continue();
   let json={};
   if(path==='/api/player/mystery'){
    mysteryRequests++;
    assert.equal(req.headers()['x-office-owner'],'fixture');
    if(offline)return route.abort();
    if(req.method()==='POST'){
     const value=req.postDataJSON();
     assert.deepEqual(Object.keys(value).sort(),['flags','reset','run']);
     assert.equal(value.run,cloud.run);
     cloud=value.reset?{run:'fresh',flags:128}:{...cloud,flags:cloud.flags|value.flags};
    }
    return route.fulfill({json:cloud});
   }
   if(path==='/api/player')json=['phoneStudyCase','research','phoneResearch','phoneEntry','deskEntry'].includes(scenario)?{...player,researchGraduated:false,researchAnswersSubmitted:3,researchSessionsCompleted:0,seenMoments:[...player.seenMoments,'research_brief']}:player;
   if(path.includes('leaderboard'))json=[];
   if(path==='/api/cards/research'){deals.push('research');json=deck}
   if(path==='/api/cards/freeplay'){deals.push(url.searchParams.get('sessionId'));json=deck}
   if(modes){
    if(path==='/api/player')json={...player,dailyResult:{score:8,totalScore:271}};
    if(path==='/api/h2h/stats')json={rankLabel:'BRONZE',rankColor:'#003a0e',rankPoints:0,wins:8,losses:16,winStreak:0,bestWinStreak:3,peakRankPoints:100,ratedMatchesToday:16};
    if(path==='/api/h2h/leaderboard')json={leaderboard:[{position:1,displayName:'RIVAL',rankPoints:100,rankLabel:'SILVER',rankColor:'#00aa28'}]};
    if(path==='/api/roguelike/start')json={runId:'local',currentFloor:0,totalFloors:5,lives:3,maxLives:3,intel:10,score:0,cards:deck.slice(0,3)};
    if(path==='/api/roguelike/local/answer')json={correct:true,cardScore:15,lives:3,intel:15,score:15,streak:1,explanation:'Training',floorCleared:false};
    if(scenario==='deadlock'){
     const floor=n=>({runId:'local',operationName:'TEST',currentFloor:n,totalFloors:5,lives:3,maxLives:3,intel:10,score:answers*15,cards:[...deck.slice(0,4),{...deck[4],subject:'Ghost Badge',body:'Lost badge.\nIn person only.\n\nLATEST REQUEST\nSend a PIN.',evidence:{prompt:'How can badge 61 be reissued?',options:['By phone','In person','By email']}}]});
     if(path==='/api/roguelike/start')json=floor(0);
     if(path.endsWith('/local/answer')){
      if(answers%5===4)assert.equal(req.postDataJSON().evidence,answers===9?undefined:'In person');
      answers++;
      json={...json,score:answers*15,floorCleared:answers%5===0,floorsCleared:Math.floor(answers/5),status:'active',streak:answers};
     }
     if(path.endsWith('/local/shop')){
      if(++shops===1)return route.fulfill({status:503,json:{}});
      json={offerings:[],intel:10,lives:3};
     }
     if(path.endsWith('/local/next-floor')){
      if(++advances===5)return route.abort();
      json=advances===6?{runComplete:true}:floor(advances);
     }
     if(path.endsWith('/local')&&req.method()==='PATCH'){
      finishes++;
      json={finalScore:375,clearanceEarned:20,floorsCleared:5,deaths:0,bestStreak:25,cardsAnswered:25,cardsCorrect:25};
     }
    }
    if(path==='/api/cards/freeplay')return route.fulfill({status:429,json:{error:'Unavailable'}});
   }
   if(path==='/api/cards/check'){
    checks.push(req.postDataJSON());
    json={correct:true,isPhishing:true,pointsEarned:10,streak:1,cardId:'demo0',difficulty:'easy',clues:['Example'],highlights:[],explanation:'Local explanation'};
   }
   return route.fulfill({json});
  });
  if(!login)await page.addInitScript(cookieName=>{
    sessionStorage.setItem('bootSeen','1');
    sessionStorage.setItem('p:fixture:sigint_spoke','1');
    document.cookie=cookieName+'='+encodeURIComponent(JSON.stringify({access_token:'local',refresh_token:'local',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'fixture'}}))+'; path=/play';
  },process.env.NEXT_PUBLIC_SUPABASE_URL==='https://fixture.supabase.co'?'sb-fixture-auth-token':'sb-127-auth-token');
  const next=page.locator('.sigint-box button:not([data-replay])');
  if(!modes)await page.addLocatorHandler(next,()=>next.click(),{noWaitAfter:true});
  try{
   if(scenario==='missingOffice'){
     await page.goto(base+officePath);
     await expect(page.locator('[data-mode=free]')).toBeVisible({timeout:8000});
     await expect(page.locator('iframe[data-office-room]')).toHaveCount(0);
     assert.ok(assets.includes('/office/index.html'));
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(scenario==='deskBrand'){
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[data-office-room]');
     await office.getByRole('button',{name:/START FREEPLAY/}).press('Enter',{timeout:60000});
     await office.getByRole('button',{name:'2x LIKELY'}).waitFor();
     await expect(office.locator('.raster')).toContainText('Brand names are used for realism only. No affiliation or endorsement.');
     await page.screenshot({path:'test-results/office-brand.png'});
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(scenario==='deskWalk'){
     const cycles=process.argv.includes('--soak')?10:2;
     const cdp=await page.context().newCDPSession(page);
     const started=Date.now();
     // Measure completion of GPU work, not just the walk HUD appearing.
     await page.addInitScript(()=>{
       let began;
       window.addEventListener('click',event=>{
         if(event.target.closest('#walk-office,[data-route=story]'))began??=performance.now();
       },true);
       window.walkTimes=[];
       const proto=WebGL2RenderingContext.prototype;
       const fence=proto.fenceSync;
       proto.fenceSync=function(...args){
         if(began!=null&&document.body.hasAttribute('data-walk')){
           const start=began;
           began=null;
           const sync=fence.apply(this,args);
           const check=()=>{
             if(this.clientWaitSync(sync,0,0)===this.TIMEOUT_EXPIRED)return requestAnimationFrame(check);
             this.deleteSync(sync);
             window.walkTimes.push(Math.round(performance.now()-start));
           };
           requestAnimationFrame(check);
         }
         return fence.apply(this,args);
       };
     });
     let documents=0;
     page.on('request',request=>{
       if(new URL(request.url()).pathname==='/office/index.html')documents++;
     });
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     const press=name=>office.getByRole('button',{name,exact:true}).press('Enter',{timeout:60000});
     const body=office.locator('body');
     await office.getByRole('button',{name:'EXPLORE OFFICE'}).waitFor({state:'attached',timeout:60000});
     await expect.poll(()=>body.evaluate(()=>performance.getEntriesByName('office-preloaded').length),{timeout:60000}).toBe(1);
     console.log('Cold entry through office preload (ms)',Date.now()-started);
     assert.equal(mysteryRequests,0);
     await press('EXPLORE OFFICE');
     await office.locator('button[data-route=story]').click();
     for(let i=0;i<cycles;i++){
       await office.locator('body[data-walk]').waitFor({state:'attached'});
       await expect.poll(()=>body.evaluate(()=>window.walkTimes.length),{timeout:15000,intervals:[25]}).toBe(i+1);
       console.log('Stand to GPU frame (ms)',await body.evaluate(()=>window.walkTimes.at(-1)));
       if(!i){
         await office.locator('#incoming-radio div[aria-label*=SIGINT]').waitFor();
         await page.screenshot({path:'test-results/walk-glass.png'});
       }
       await page.keyboard.press('Enter');
       await office.locator('body[data-walk]').waitFor({state:'detached'});
       if(cycles>2&&[1,4,9].includes(i)){
         await cdp.send('HeapProfiler.collectGarbage');
         const heap=await cdp.send('Runtime.getHeapUsage');
         console.log('Cycle',i+1,'JS heap MiB',Math.round(heap.usedSize/1048576),'DOM nodes',(await cdp.send('Memory.getDOMCounters')).nodes);
       }
       if(i+1<cycles)await press('STAND UP');
     }
     await press('BACK TO DESK');
     await office.getByRole('button',{name:'EXPLORE OFFICE'}).waitFor({state:'attached'});
     assert.equal(documents,1);
     assert.deepEqual(deals,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario,documents,'office document');
     continue;
   }
   if(scenario.endsWith('Entry')){
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     const primary=office.getByRole('button',{name:/RESEARCH MODE/});
     await primary.waitFor({state:'attached',timeout:60000});
     assert.equal(await office.locator('#paths,body[data-walk]').count(),0);
     assert.equal(mysteryRequests,0);
     assert.deepEqual(deals,[]);
     if(mobile)await primary.tap();else await primary.press('Enter');
     await page.getByText(/Training card [0-9]/).first().waitFor();
     assert.deepEqual(deals,['research']);
     assert.equal(mysteryRequests,0);
     assert.deepEqual(checks,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(modes){
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     const button=name=>page.getByRole('button',{name});
     const select=async name=>{
       const key=office.getByRole('button',{name,exact:true});
       await key.waitFor({state:'attached',timeout:60000});
       if(mobile)await key.tap();
       else await key.press('Enter');
     };
     await office.locator('body[data-route=desk]').waitFor({state:'attached',timeout:60000});
     if(scenario==='deadlock'){
       await select('DEADLOCK');
       await button(/start operation/i).click();
       for(let i=1;i<=5;i++){
         await page.getByText('TAP TO START').click();
         for(let j=0;j<5;j++){
           await expect(page.getByText('Brand names are used for realism only. No affiliation or endorsement.',{exact:true})).toBeVisible();
           if(j===4){
             await page.getByText('How can badge 61 be reissued?').waitFor();
             assert.equal(await button('Mark as phishing').count(),0);
             await button(i===2?'Skip bonus question':'In person').click();
             await page.getByText(/Is the latest request phishing/).waitFor();
           }
           await button('Mark as phishing').click();
           await button(/Continue to next (card|floor)/).click();
         }
         await page.getByText('FLOOR '+i+' CLEARED').click(); console.log('Floor cleared',i);
         if(i===1||i===5)await button('Retry connection').click();
         if(i<5)await button(/skip.*save intel/i).click();
       }
       await page.getByText('TOWER CLEARED').waitFor();
       assert.deepEqual([answers,shops,advances,finishes],[25,5,6,1]);
       assert.deepEqual(errors,[]);
       console.log('PASS',scenario,{answers,shops,advances,finishes});
       continue;
     }
     await select('PVP');
     const panel=page.locator('[data-panel] > div:has([data-duel])');
     await panel.waitFor();
     await page.getByText(/HALF POINTS/).waitFor();
     // The keyboard can enter the lobby while the camera is still zooming.
     await expect.poll(async()=>{
       const glass=await office.locator('#screen').boundingBox();
       const bounds=await panel.boundingBox();
       return !!glass && !!bounds && (mobile || glass.width>1100) &&
         ['x','y','width','height'].every(key=>Math.abs(glass[key]-bounds[key])<2);
     },{timeout:12000,message:'Game panel should fit the projected monitor'}).toBe(true);
     assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
     await button('Standings').click();
     await page.getByText('RIVAL',{exact:true}).waitFor();
     await button('Expand').click();
     await button('Fit monitor').click();
     await button('Search for opponent').click();
     await button(/cancel/i).click();
     await select('DEADLOCK');
     await button(/upgrades/i).click();
     await button(/close/i).click();
     await button(/start operation/i).click();
     await page.getByText('TAP TO START').click();
     await button('Mark as phishing').click();
     await button('Continue to next card').click();
     await button('Abort mission').click();
     await select('DAILY');
     if(mobile)await office.getByText('271 PTS',{exact:true}).waitFor();
     await select('BACK TO TERMINAL');
     await select('START FREEPLAY   >');
     if(mobile)await office.getByText(/Could not load a full round/).waitFor();
     await select('PVP');
     await button('Back to terminal').click();
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(['phoneStudyCase','phoneCase','phoneFresh'].includes(scenario)){
     // Saved game with both physical clues and the operator briefing already collected.
     if(scenario!=='phoneFresh')cloud.flags=195;
     const office=page.frameLocator('iframe[data-office-room]');
     const tap=name=>office.getByRole('button',{name,exact:true}).tap({timeout:16000});
     await page.goto(base+officePath);
     await tap('EXPLORE OFFICE');
     await office.locator('button[data-route=story]').tap();
     await office.locator('body[data-walk]').waitFor({state:'attached'});
     if(scenario==='phoneFresh'){
       const walk=async key=>{
         await page.keyboard.down(key);
         await page.waitForTimeout(3200);
         await page.keyboard.up(key);
         await page.waitForTimeout(550);
       };
       const look=async(x,y)=>{
         await office.locator('#pan-room').dispatchEvent('pointermove',{pointerType:'mouse',clientX:x,clientY:y});
         await page.waitForTimeout(450);
       };
       const collect=async name=>{
         const action=office.locator('#use-object');
         console.log('Office action',await action.textContent());
         await expect(action).toHaveText(name);
         for(const step of [name,'Turn over','Put away']){
           await expect(action).toHaveText(step);
           await page.keyboard.press('e');
         }
         await expect(office.locator('#operator')).not.toHaveAttribute('data-reading','');
       };
       await look(320,100);
       await walk('w');
       await look(16,342);
       await collect('Unfold printout');
       await look(320,100);
       await walk('s');
       await look(739,100);
       await walk('w');
       await collect('Search coat pocket');
       await expect.poll(()=>cloud.flags&3).toBe(3);
     }
     await page.keyboard.press('Enter');
     if(scenario==='phoneFresh')await tap('ALL OPTIONS');
     await tap('CASE 06 / 03:12');
     await tap('CALL EXT. 06');
     await tap('BACK TO TERMINAL');
     for(let shift=1;shift<=3;shift++){
       if(scenario==='phoneStudyCase'){
         await tap('RESEARCH MODE   >');
         for(let i=0;i<10;i++){
           await page.getByRole('button',{name:/likely/i}).first().tap({timeout:10000});
           await page.locator('[data-answer=phishing]').tap({timeout:10000});
           await page.locator('[data-room-feedback] [data-room-key]').tap({timeout:10000});
         }
         await page.locator('[data-return-to-desk]').tap({timeout:10000});
       }else{
         await tap('START FREEPLAY   >');
         for(let i=0;i<10;i++){
           await expect(office.locator('#pocket')).toContainText('Brand names are used for realism only. No affiliation or endorsement.');
           await tap('2x LIKELY');
           await tap('PHISHING');
           await expect(office.getByRole('button',{name:/NEXT MESSAGE|DEBRIEF/})).toBeVisible();
           await expect(office.locator('#pocket')).toContainText('Brand names are used for realism only. No affiliation or endorsement.');
           await tap(i===9?'DEBRIEF   >':'NEXT MESSAGE   >');
         }
         await tap('RETURN TO TERMINAL');
       }
       await expect.poll(()=>cloud.flags&(128<<shift)).toBe(128<<shift);
       if(shift<3){
         assert.equal(cloud.flags&16,0);
         await tap('SHIFT LOG / '+shift+' OF 3');
         await tap(shift===1?'INBOX':'PHONE');
         await tap(shift===1?'LOCAL TAPE':'RADIO');
         await tap('BACK TO TERMINAL');
       }
       console.log('Shift cleared',shift);
     }
     await tap('THE LAST CALL');
     await tap(scenario==='phoneStudyCase'?'ANSWER / UNTIMED':'ANSWER / 45 SEC');
     if(scenario==='phoneFresh'){
       await expect(office.locator('#pocket')).toContainText('SIGNAL LOST',{timeout:60000});
       assert.equal(cloud.flags&32,0);
       await tap('ANSWER / UNTIMED');
     }
     await tap('TRUST THE VOICE');
     assert.equal(cloud.flags&32,0);
     await tap('CALL THE DIRECTORY');
     await tap('ERASE THE TAPE');
     await tap('ISOLATE THE RADIO');
     await tap('PLAY THE NEW FILE');
     await expect(office.locator('#pocket')).toContainText('SIGINT 07');
     await tap('BACK TO TERMINAL');
     await office.getByRole('button',{name:'CASE 06 / CLOSED'}).waitFor();
     await expect.poll(()=>cloud.flags&52).toBe(52);
     assert.deepEqual([deals.length,checks.length,errors],[3,30,[]]);
     console.log('PASS case closure after three complete shifts');
     continue;
   }
   if(scenario==='phoneSave'){
     await page.addInitScript(()=>{
       if(!sessionStorage.seeded){
         localStorage.setItem('tt.office.relay.1','3');
         sessionStorage.seeded='yes';
       }
     });
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     const menu=office.locator('#paths');
     await page.goto(base+officePath);
     await office.getByRole('button',{name:'EXPLORE OFFICE'}).tap({timeout:60000});
     await menu.waitFor({timeout:60000});
     assert.equal(cloud.flags,0);
     await menu.locator('[data-import]').tap();
     offline=true;
     await office.locator('#case-confirm [data-yes]').tap();
     await office.getByText(/Sync pending/).waitFor();
     assert.equal(cloud.flags,0);
     offline=false;
     await office.locator('body').evaluate(()=>window.dispatchEvent(new Event('online')));
     await office.getByText('Game saved',{exact:true}).waitFor();
     assert.equal(cloud.flags,131);
     await page.evaluate(()=>localStorage.clear());
     await page.reload();
     await office.getByRole('button',{name:'EXPLORE OFFICE'}).tap({timeout:60000});
     await menu.waitFor({timeout:60000});
     await expect(menu).toContainText(/Verify the message/i);
     await menu.locator('[data-reset]').tap();
     await office.locator('[data-cancel]').tap();
     assert.equal(cloud.flags,131);
     await menu.locator('[data-reset]').tap();
     await office.locator('#case-confirm [data-yes]').tap();
     await office.locator('body[data-walk]').waitFor({state:'attached'});
     assert.equal(cloud.flags,128);
     assert.deepEqual(deals,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(scenario==='phoneSkip'){
     await page.goto(base+officePath);
     const skip=page.getByRole('button',{name:'Use Classic view',exact:true});
     await skip.waitFor();
     const hint=page.locator('#classic-description');
     assert.equal(await skip.getAttribute('aria-describedby'),'classic-description');
     assert.match(await hint.innerText(),/3D office.*2D.*Back to office.*Mystery/s);
     await skip.tap();
     await page.getByText('Back to office',{exact:true}).waitFor();
     assert.equal(await page.locator('[data-office-room]').count(),0);
     assert.deepEqual(deals,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(login){
     const coldStart=Date.now();
     await page.addInitScript(()=>{
       const proto=WebGL2RenderingContext.prototype;
       const fence=proto.fenceSync;
       window.roomFrames=0;
       proto.fenceSync=function(...args){
         window.roomFrames++;
         return fence.apply(this,args);
       };
     });
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     await page.getByRole('button',{name:'Use Classic view',exact:true}).waitFor();
     await page.locator('[data-glass]').waitFor({state:'attached',timeout:60000});
     await page.locator('dialog[aria-label="Starting Threat Terminal"]').waitFor({state:'detached'});
     if(highDpi){
       const files=assets.filter(path=>path.startsWith('/office/'));
       console.log(scenario,'cold sign-in ready ms',Date.now()-coldStart,'unique office requests',new Set(files).size);
       const reflections=files.filter(path=>path.endsWith('.hdr'));
       assert.ok(reflections.length<=1,'Reflection map downloaded twice');
       if(reflections.length&&scenario.startsWith('phone')){
         const bytes=await office.locator('body').evaluate((_,path)=>performance.getEntriesByName(location.origin+path)[0]?.decodedBodySize,reflections[0]);
         assert.ok(bytes>0&&bytes<500000,'Phone must use the compact reflection map');
       }
     }
     assert.deepEqual(await page.locator('.crt-active').first().evaluate(el=>[
       getComputedStyle(el,'::before').display,getComputedStyle(el,'::after').display,
       getComputedStyle(el.querySelector('.scanline-sweep')).display,getComputedStyle(el).animationName
     ]),['none','none','none','none']);
     assert.equal(await page.locator('main.crt').evaluate(el=>getComputedStyle(el).animationName),'none');
     if(scenario.endsWith('Access')){
       const frames=()=>office.locator('body').evaluate(()=>window.roomFrames);
       const start=await frames();
       await expect.poll(frames,{timeout:12000}).toBeGreaterThan(start+2);
     }
     await office.locator('body').evaluate(el=>el.dataset.retained='yes');
     await page.getByText(/Sign in or create/).tap();
     const email=page.getByLabel('Email address');
     if(scenario.endsWith('Access')){
       await page.evaluate(()=>{
         window.gaps=[];
         window.typingFrames=[];
         const room=document.querySelector('[data-office-room]').contentWindow;
         document.addEventListener('input',()=>window.typingFrames.push(room.roomFrames));
         let last=performance.now();
         function frame(){
           const now=performance.now();
           window.gaps.push(now-last);
           last=now;
           if(window.gaps.length<600)requestAnimationFrame(frame);
         }
         requestAnimationFrame(frame);
       });
       await email.pressSequentially('demo@example.invalid',{delay:60});
       await expect(email).toHaveValue('demo@example.invalid');
       const rendered=await page.evaluate(()=>window.typingFrames.at(-1)-window.typingFrames[0]);
       console.log(scenario,'room frames during typing',rendered);
       assert.ok(rendered>=2,'Office stopped rendering during continuous typing');
       console.log(scenario,'longest frame gap while typing (ms)',await page.evaluate(()=>Math.round(Math.max(...window.gaps))));
       assert.equal(await office.locator('body').evaluate(()=>performance.getEntriesByName('office-preloaded').length),1);
     }else await email.fill('demo@example.invalid');
     await page.getByText(/SEND CODE/).tap();
     // Sign-in must not wait for a mystery download.
     assert.equal(mysteryRequests,0);
     assert.equal(await office.locator('body[data-walk], #operator').count(),0);
     assert.equal(await page.evaluate(()=>localStorage.getItem('tt.office.relay.1')),null);
     await page.getByLabel('Verification code').fill('123456');
     const verified=Date.now();
     await page.getByText(/VERIFY/).tap();
     await office.getByRole('button',{name:/START FREEPLAY/}).waitFor();
     assert.equal(mysteryRequests,0);
     assert.equal(await office.locator('body').getAttribute('data-retained'),'yes');
     assert.deepEqual(deals,[]);
     console.log(scenario,'verify to menu ms',Date.now()-verified);
     if(scenario==='phoneMystery'||scenario==='deskAccess'){
       const entered=Date.now();
       await office.getByRole('button',{name:'EXPLORE OFFICE'}).press('Enter');
       await office.locator('#paths').waitFor();
       console.log('Explore to options ms',Date.now()-entered);
       if(!mobile){
         await office.locator('button[data-route=desk]').click();
         assert.deepEqual(errors,[]);
         console.log('PASS',scenario);
         continue;
       }
       await office.locator('button[data-route=story]').tap({timeout:60000});
       await office.locator('body[data-walk]').waitFor({state:'attached'});

       console.log('Explore to walking ms',Date.now()-entered);
       // Approach the scrap with the same gestures as a phone player.
       const input=await page.context().newCDPSession(page);
       const touch=(type,x,y)=>input.send('Input.dispatchTouchEvent',{
         type,touchPoints:x==null?[]:[{x,y}]
       });
       const stick=await office.locator('.stick').boundingBox();
       const use=office.locator('#use-object');
       await touch('touchStart',65,250);
       await touch('touchMove',50,600);
       await touch('touchEnd');
       // Walk slowly enough to stop on a small target. Sample the prompt every frame.
       await touch('touchStart',stick.x+stick.width/2,stick.y+stick.height/2-15);
       try{
         await office.locator('body').evaluate(async body=>{
           const start=performance.now();
           const prompt=body.querySelector('#use-object');
           while(!prompt.textContent.includes('Read scrap') || !prompt.getClientRects().length){
             if(performance.now()-start>15000)throw Error('Did not reach scrap');
             await new Promise(requestAnimationFrame);
           }
         });
       }finally{await touch('touchEnd');}
       await use.tap();
       await office.locator('#read-detail').tap();
       const sheet=office.locator('#detail-sheet');
       await sheet.waitFor();
       assert.equal(await sheet.evaluate(canvas=>canvas.width),1440);
       assert.equal(await office.locator('#field-goal').isVisible(),false);
       await use.tap();
       await use.filter({hasText:'Toss in bin'}).waitFor();
       await page.keyboard.press('z');
       await sheet.waitFor({state:'hidden'});
       await use.tap();
       await office.locator('#field-goal').waitFor();
       const body=office.locator('body');
       assert.equal(await body.getAttribute('data-retained'),'yes');
       assert.equal(await body.evaluate(()=>performance.getEntriesByName('office-preloaded').length),1);
       await page.keyboard.press('Enter');
       const stand=office.getByRole('button',{name:'STAND UP',exact:true});
       await stand.waitFor();
       const before=Date.now();
       await stand.tap();
       await office.locator('body[data-walk]').waitFor({state:'attached'});
       console.log('Warm stand up including Playwright tap (ms)',Date.now()-before);
       assert.equal(await body.getAttribute('data-retained'),'yes');
       await page.keyboard.press('Enter');
       await office.getByRole('button',{name:'BACK TO DESK',exact:true}).tap();
       await office.getByRole('button',{name:'EXPLORE OFFICE'}).waitFor();
       assert.equal(await body.getAttribute('data-retained'),'yes');

     }
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(scenario==='phoneOffice'){
     await page.goto(base+officePath);
     const office=page.frameLocator('iframe[title="Threat Terminal office"]');
     const tap=name=>office.getByRole('button',{name,exact:true}).tap({timeout:60000});
     const desk=()=>office.locator('button[data-route=desk]').tap({timeout:60000});
     const roundTrip=async()=>{
       await tap('READER');
       await page.getByText('Classic view',{exact:true}).tap();
       await page.getByText('Back to office',{exact:true}).tap();
     };
     await tap('CLASSIC VIEW');
     await page.getByText('Back to office',{exact:true}).waitFor();
     await page.reload();
     await page.getByText('Back to office',{exact:true}).tap();
     await tap('EXPLORE OFFICE');
     await desk();
     await tap('START FREEPLAY   >');
     await roundTrip();
     await page.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'SW_UPDATED'}})));
     await tap('2x LIKELY');
     await tap('PHISHING');
     await tap('NEXT MESSAGE   >');
     assert.equal(deals.length,1);
     assert.equal(checks.length,1);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   const classicPath = mobile ? '/play?room=1&office=1&phone=1' : scenario==='disabledDesk' ? '/play?room=1' : '/play';
   await page.goto(disabled ? base+classicPath : base+'/play'+(scenario==='classic'?'?room=0':mobile?'?room=1&phone=1':'?room=1'));
   if(['play','research','switch','loss'].includes(scenario)){
     if(scenario!=='play')await page.getByRole('button',{name:'Skip opening'}).click();
     if(scenario==='play'){
       await page.waitForSelector('[data-state=desk]');
       const lamp=page.locator('#lamp');
       await lamp.click();
       assert.equal(await lamp.getAttribute('aria-pressed'),'false');
       await page.locator('#lamp-chain').click();
       assert.equal(await lamp.getAttribute('aria-pressed'),'true');
       await page.locator('#blinds').click();
       assert.equal(await page.locator('#blinds').getAttribute('aria-expanded'),'false');
       await page.keyboard.press('KeyG');
     }
     await page.getByRole('button',{name:'Power on monitor'}).click();
     await page.waitForSelector('[data-state=ready]');
   }
   const free=page.locator('[data-mode=free]');
   if(['research','phoneResearch'].includes(scenario)){
     const exit=page.getByRole('button',{name:'Classic view'});
     await exit.waitFor();
     await page.getByRole('button',{name:/research mode/i}).click();
     await exit.waitFor({state:'detached'});
     await page.getByText(/Training card [0-9]/).first().waitFor();
     assert.deepEqual(deals,['research']);
     assert.equal(checks.length,0);
     assert.equal(await page.locator('[data-room-canvas]').count(),0);
     assert.deepEqual(errors,[]);
     console.log('PASS',scenario);
     continue;
   }
   if(scenario!=='race')await free.waitFor();
   if(scenario==='phoneRound'){
     await page.waitForSelector('[data-pilot=phone]');
     await free.tap();
     await page.getByRole('button',{name:/guessing/i}).tap();
     const answer=page.getByRole('button',{name:/phishing/i});
     const original=await answer.elementHandle();
     await page.getByRole('button',{name:'Classic view'}).tap();
     assert(await original.evaluate(el=>el.isConnected));
     await answer.tap();
     await page.getByRole('button',{name:/next transmission/i}).waitFor();
     assert.equal(deals.length,1);
     assert.equal(checks.length,1);
     assert.equal(checks[0].sessionId,deals[0]);
     assert.equal(assets.length,0);
   }else if(disabled){
    await expect(free).toBeVisible();
    assert.equal(mysteryRequests,0);
    assert.equal(await page.locator('iframe[title="Threat Terminal office"]').count(),0);
    assert.equal(await page.locator('[data-pilot]').count(),0);
    assert.equal(assets.length,0);
   }else if(scenario==='race'){
    await page.getByRole('button',{name:'Open without 3D'}).click();
    await free.click();
    await page.locator('[data-state=phone]').waitFor({state:'attached'});
    gate.resolve();
    await page.getByText('Training card 0').waitFor();
    assert.equal(deals.length,1);
    assert.equal(await page.locator('[data-room-canvas]').count(),0);
   }else if(['classic','small','blocked'].includes(scenario)){
    if(scenario==='classic')assert.equal(await page.locator('[data-pilot],iframe[title="Threat Terminal office"]').count(),0);
    else await page.waitForSelector('[data-state=phone]',{state:'attached'});
    assert.equal(assets.length,scenario==='blocked'?1:0);
   }else{
    const exit=page.getByRole('button',{name:'Classic view'});
    await exit.waitFor();
    if(scenario==='play'){
      await page.getByRole('button',{name:'Desk view'}).click();
      await page.locator('#rx-voice').click();
      assert.equal(await page.locator('#rx-voice').getAttribute('aria-pressed'),'false');
      await page.locator('#rx-play').click();
      await page.waitForSelector('#rx-voice[aria-pressed=true]');
      await page.getByRole('button',{name:'Zoom in'}).click();
    }
    await free.hover();
    await page.screenshot({path:'test-results/pilot-menu.png'});
    await free.click();
    const choice=page.getByRole('button',{name:/certain|likely|guessing/i}).first();
    if(scenario==='play'){
      await choice.waitFor();
      await page.locator('#crt-dial').click();
      await page.locator('#crt-dial').press('ArrowUp');
      await page.getByText('LIKELY',{exact:true}).waitFor();
    }else await choice.click();
    const answer=page.getByRole('button',{name:/phishing/i});
    await answer.waitFor();
    await page.screenshot({path:"test-results/pilot-round.png"});
    if(scenario==='play'){
      await page.getByRole('button',{name:'Power off monitor'}).click();
      assert.equal(await answer.count(),0);
      await page.getByRole('button',{name:'Power on monitor'}).click();
      await page.getByRole('button',{name:'Enlarge screen'}).click();
      await page.getByRole('button',{name:'Back to office'}).click();
      await answer.click();
      await page.getByRole('button',{name:/next transmission/i}).click();
      await page.getByText('Training card 1').waitFor();
      assert(await exit.isVisible());
    }else{
    const original=await answer.elementHandle();
    if(scenario==='switch')await exit.click();
    else await page.locator('[data-room-canvas]').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    if(scenario==='loss')await page.waitForSelector('[data-state=phone]');
    else await exit.waitFor({state:'detached'});
    assert(await original.evaluate(el=>el.isConnected));
    await answer.click();
    await page.locator('main').getByRole('button',{name:/next/i}).first().waitFor();
    }
    assert.equal(deals.length,1);assert.equal(checks.length,1);
    assert.ok(deals[0]);assert.equal(checks[0].sessionId,deals[0]);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',scenario,assets.length);
  }catch(err){
    console.log(assets.slice(0,3), (await page.locator('body').innerText()).slice(-510));
    throw err;
  }finally{gate.resolve();await page.close()}
 }
} finally {await browser.close()}

async function duel(){
 const players={alpha:{...player,id:'alpha',authId:'alpha',displayName:'ALPHA'},bravo:{...player,id:'bravo',authId:'bravo',displayName:'BRAVO'}};
 const joined=new Set(),accepted=new Set(),errors=[];
 const match={player1Id:'alpha',player2Id:'bravo',player1CardsCompleted:0,player2CardsCompleted:0,status:'active',winnerId:null,player1TimeMs:5200,player2TimeMs:1850,player1PointsDelta:10,player2PointsDelta:-5};
 const pages=await Promise.all(Object.keys(players).map(async id=>{
   const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.routeWebSocket('**/*',ws=>ws.close());
   await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    if(url.origin==='https://fixture.supabase.co')return route.fulfill({json:{id,app_metadata:{},user_metadata:{}}});
    if(url.origin!==base)return route.abort();
    if(!path.startsWith('/api/'))return route.continue();
    let json={};
    if(path==='/api/player')json=players[id];
    if(path==='/api/h2h/stats')json={rankPoints:100,rankLabel:'SILVER',wins:1,losses:1};
    if(path==='/api/h2h/queue'){
      if(req.method()==='POST')joined.add(id);
      json={matched:joined.size===2,matchId:'dual'};
    }
    if(path==='/api/h2h/cards')json=deck.slice(0,5);
    if(path==='/api/h2h/match/dual'){
      json={match,players,answers:[],reviewCards:[]};
      if(req.method()==='PATCH'&&req.postDataJSON().action==='ready'){
        accepted.add(id);
        json={opponentReady:accepted.size===2};
      }
    }
    if(path==='/api/h2h/match/dual/answer'){
      const field=id==='alpha'?'player1CardsCompleted':'player2CardsCompleted';
      if(++match[field]===5){match.winnerId=id;match.status='complete'}
      json={correct:true,matchOver:!!match.winnerId,winnerId:match.winnerId,myPointsDelta:10};
    }
    return route.fulfill({json});
   });
   await page.addInitScript(id=>{
     sessionStorage.setItem('bootSeen','1');
     document.cookie='sb-fixture-auth-token='+encodeURIComponent(JSON.stringify({access_token:'local',refresh_token:'local',expires_at:Math.floor(Date.now()/1000)+3600,user:{id}}))+'; path=/play';
   },id);
   await page.goto(base+officePath);
   await page.frameLocator('iframe[data-office-room]').getByRole('button',{name:'PVP',exact:true}).press('Enter',{timeout:60000});
   await page.getByRole('button',{name:'Search for opponent'}).click();
   return page;
 }));
 try{
   await Promise.all(pages.map(p=>p.getByRole('button',{name:/accept match/i}).click()));
   const answer=p=>p.getByRole('button',{name:/^phishing$/i}).click();
   await Promise.all(pages.map(answer));
   for(let i=1;i<5;i++)await answer(pages[0]);
   await pages[0].getByText('VICTORY',{exact:true}).waitFor();
   await pages[1].getByText('DEFEATED',{exact:true}).waitFor();
   await pages[1].getByText(/ALPHA finished first/).waitFor();
   assert.deepEqual([match.player1CardsCompleted,match.player2CardsCompleted,errors],[5,1,[]]);
   console.log('PASS two clients, polling fallback, 5 to 1');
 }catch(error){
   for(const p of pages)console.log((await p.locator('body').innerText()).slice(-240));
   console.log(errors);
   throw error;
 }
}
