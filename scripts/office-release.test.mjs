import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('lib/room-preview.ts','utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
test('rollout applies on entry only and honors Classic and the build gate', () => {
  let percent = '10', bucket = '9';
  const env = { NEXT_PUBLIC_ROOM_PREVIEW: '1', NEXT_PUBLIC_OFFICE_DEFAULT: '1' };
  const location = { pathname: '/play', search: '' };
  let page = { getAttribute: () => percent };
  const api = {};
  vm.runInNewContext(source, {
    exports: api, process: { env }, window: { location }, URLSearchParams,
    document: { querySelector: () => page },
    localStorage: { getItem: () => bucket, setItem: (_, value) => { bucket = value; } }
  });
  assert.equal(api.officeRequested(), true);
  percent = '0';
  assert.equal(api.officeRequested(), true);
  page = { ...page };
  location.search = '?room=1&office=1';
  assert.equal(api.officeRequested(), false);
  for(const [limit, slot, expected] of [['10','10',false],['10','0',true],['101','0',false],['100','99',true]]){
    page = { ...page };
    percent = limit;
    bucket = slot;
    assert.equal(api.officeRequested(),expected);
  }
  location.search = '?room=0';
  assert.equal(api.roomRequested(),false);
  location.search = '?room=1&office=1';
  env.NEXT_PUBLIC_ROOM_PREVIEW = '0';
  assert.equal(api.roomRequested(),false);
});

test('worker activation keeps tabs open and ignores non-static requests',async()=>{
  const listeners = {}, deleted = [];
  const origin = 'https://local.invalid';
  vm.runInNewContext(readFileSync('public/sw.js','utf8'),{
    URL, self:{location:{origin},clients:{claim(){}},addEventListener:(k,f)=>{listeners[k]=f}},
    caches:{keys:async()=>['other','threat-terminal-v4'],delete:k=>deleted.push(k)}
  });
  let done;
  listeners.activate({waitUntil:p=>{done=p}});
  await done;
  assert.deepEqual(deleted,['threat-terminal-v4']);
  for(const path of ['/play','/api/player','/office/index.html','/play?_rsc=test']){
    listeners.fetch({request:{method:'GET',url:origin+path},respondWith:()=>assert.fail(path)});
  }
});

// Exercise the actual route handlers against isolated session and storage fixtures.
function fixtureRoute(path, records) {
  const exports = {};
  const services = {
    cookies: async () => ({}),
    NextResponse: Response,
    createServerClient: () => ({auth:{getUser:async()=>({data:{user:{id:records.current}}})}}),
    getSupabaseAdminClient: () => ({
      from: () => ({
        select(){return this}, eq(){return this},
        single: async()=>({data:{id:records.current}}),
        maybeSingle: async()=>({data:{id:'local',player1_id:'a',player2_id:'b'}})
      })
    }),
    redis: {
      get: async key=>records.get(key),
      set: async (key,value,options)=>{assert.equal(options.ex,60);records.set(key,value)}
    }
  };
  const code = ts.transpileModule(readFileSync(path,'utf8'), {
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText;
  vm.runInNewContext(code,{exports,require:()=>services,process:{env:{}},console});
  return exports;
}
test('both lobby participants can confirm readiness without realtime',async()=>{
  const records=new Map();
  const {PATCH}=fixtureRoute('app/api/h2h/match/[id]/route.ts',records);
  async function ready(id){
    records.current=id;
    return PATCH({json:async()=>({action:'ready'})},{params:{id:'local'}});
  }
  assert.equal((await ready('other')).status,404);
  assert.equal(records.size,0);
  assert.equal((await (await ready('a')).json()).opponentReady,false);
  assert.equal((await (await ready('b')).json()).opponentReady,true);
  assert.equal((await (await ready('a')).json()).opponentReady,true);
  assert.equal(records.size,2);
});
test('lost final floor response is replayable only before finalization',async()=>{
  const state={playerId:'a',status:'completed'};
  const records=new Map([['roguelike:run:local',state]]);
  records.current='a';
  const {POST}=fixtureRoute('app/api/roguelike/[runId]/next-floor/route.ts',records);
  const retry=()=>POST({},{params:{runId:'local'}});
  assert.equal((await (await retry()).json()).runComplete,true);
  state.completedAt=123;
  assert.equal((await retry()).status,409);
  assert.equal(records.size,1);
});

test('production only recognizes a dedicated beta invitation within rollout', () => {
  const env = { NEXT_PUBLIC_ROOM_PREVIEW:'1', NEXT_PUBLIC_OFFICE_DEFAULT:'1', NEXT_PUBLIC_OFFICE_BETA_ONLY:'1' };
  const location = { pathname:'/play', search:'' };
  let page = {getAttribute: () => '100'};
  const api = {};
  vm.runInNewContext(source, { exports:api, process:{env}, window:{location}, URLSearchParams,
    document:{querySelector:()=>page} });
  for(const search of ['', '?room=1&office=1', '?room=0&beta=office', '?beta=office&beta=office']){
    location.search = search;
    assert.equal(api.roomRequested(), false);
  }
  location.search = '?beta=office';
  assert.equal(api.officeRequested(), true);
  env.NEXT_PUBLIC_ROOM_PREVIEW = '0';
  assert.equal(api.officeRequested(), false);
  env.NEXT_PUBLIC_ROOM_PREVIEW = '1';
  page = {getAttribute: () => '0'};
  assert.equal(api.officeRequested(), false);
});
