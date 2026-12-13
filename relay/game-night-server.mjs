import {readFile} from 'node:fs/promises';
import {randomBytes, randomInt} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import QRCode from 'qrcode';

const context = {window:{}};
for (const name of ['content.js','words.js','word-hints.js']) {
  runInNewContext(await readFile(new URL(`public/game-night/${name}`,import.meta.url),'utf8'),context);
}
const data = context.window.GAME_NIGHT;
const words = context.window.SPY_WORDS;
const advancedWords = new Set(context.window.SPY_ADVANCED_WORDS);
const wordHints = context.window.SPY_WORD_HINTS;
function roleLayout(count) {
  const setup=data.setup.find(row=>row[0]===count);
  const practice={0:[],1:[5],2:[0,5],3:[0,1,5],4:[0,1,2,5],5:[0,1,2,5,5]};
  return setup?setup.slice(1).flatMap((n,index)=>Array(n).fill(index)):practice[count];
}
const token = () => randomBytes(24).toString('hex');
const fail = (code,message) => { throw Object.assign(new Error(message),{code}); };
const shuffled = array => {
  const copy = [...array];
  for (let i=copy.length-1;i>0;i--) {const j=randomInt(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
};

export function createGameNightHandler({ttl=12*60*60*1000}={}) {
  const rooms = new Map();
  const cleanup = setInterval(() => {for (const [id,r] of rooms) if (Date.now()>=r.expires) rooms.delete(id);},60000);
  cleanup.unref();
  function snapshot(r,me,isHost) {
    const cards = r.cards[r.active] || null;
    const view = {id:r.id,generation:r.generation,game:r.game,capacity:r.capacity,round:r.round,stage:r.stage,active:r.active,
      dealt:!!r.pair||Object.keys(r.roles).length>0,expires:r.expires,serverTime:Date.now(),timer:r.timer,card:cards,
      players:r.players.map(p=>({seat:p.seat,mode:p.mode,alive:p.alive,spectator:!!p.spectator,seen:p.seen,drawn:!!r.cards[p.seat]})),
      me:me?{seat:me.seat,mode:me.mode,card:r.cards[me.seat]||null}:null,
      result:r.stage==='result'?r.result:null,wordLevel:r.wordLevel,
      roleCounts:r.game==='werewolf'?data.roles.map((role,index)=>({zh:role[0],en:role[1],count:roleLayout(r.players.filter(p=>!p.spectator).length).filter(i=>i===index).length})).filter(role=>role.count):[]};
    if (me && !me.spectator && r.pair && r.stage!=='result') view.word={en:r.pair[r.spies.includes(me.seat)?2:0],zh:r.pair[r.spies.includes(me.seat)?3:1]};
    if (me && !me.spectator && r.pair && r.stage!=='result') {
      const related=wordHints[words[r.wordIndex][0]].map((h,i)=>[i<3?'词汇 · Vocabulary':'句子 · Sentence',...h]);
      view.hints=[...(r.wordLevel==='advanced'?related:[...related.slice(0,2),...related.slice(3,5)]),...data.phoneHints.spy.slice(2)];
    }
    if (me && !me.spectator && r.game==='werewolf' && r.roles[me.seat]!==undefined && r.stage!=='result') {
      const role=data.roles[r.roles[me.seat]];
      view.role={zh:role[0],en:role[1],descriptionZh:role[2],descriptionEn:role[3]};
    }
    if (isHost) view.qr=r.qr;
    return view;
  }
  return async (req,res,url,body) => {
    const send = (value,status=200) => {res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
    if (url.pathname==='/api/game-night' && req.method==='POST') {
      if (rooms.size>=100) fail(503,'服务繁忙，请稍后重试');
      if (!['spy','werewolf'].includes(body.game)||!Number.isInteger(body.capacity)||body.capacity<1||body.capacity>10) fail(400,'请选择游戏和1–10人的人数上限');
      let base;try {base=new URL(body.baseUrl);}catch {fail(400,'活动地址无效');}
      if (!['http:','https:'].includes(base.protocol)) fail(400,'活动地址无效');
      base.search='';base.hash='';
      const id=randomBytes(12).toString('hex'),host=token();base.hash=`join=${id}`;
      const qr=await QRCode.toDataURL(base.href,{width:320,margin:2,color:{dark:'#173f64',light:'#ffffff'}});
      const r={id,host,generation:1,game:body.game,capacity:body.capacity,wordLevel:body.wordLevel==='advanced'?'advanced':'daily',qr,players:[],round:1,stage:'lobby',active:1,
        cards:{},pair:null,spies:[],roles:{},used:[],result:null,expires:Date.now()+ttl,timer:{remaining:20000,deadline:null,total:20000}};
      rooms.set(id,r);return send({id,token:host,role:'host',generation:r.generation},201);
    }
    const match=url.pathname.match(/^\/api\/game-night\/([a-f0-9]{24})(?:\/([a-z]+))?$/);
    if (!match) fail(404,'活动入口不存在');
    const [,id,action]=match,r=rooms.get(id);
    if (!r||Date.now()>=r.expires) {rooms.delete(id);fail(410,'活动已结束或服务已重启，请重新扫码');}
    if (action==='info'&&req.method==='GET') return send({game:r.game,capacity:r.capacity,count:r.players.length,stage:r.stage,generation:r.generation});
    if (action==='join'&&req.method==='POST') {
      if (typeof body.deviceId!=='string'||!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(body.deviceId)) fail(400,'请刷新页面后重新扫码');
      if (body.generation!==r.generation) fail(409,'人数已重置，请重新进入活动');
      const deviceId=body.deviceId.toLowerCase(),existing=r.players.find(p=>p.deviceId===deviceId);
      if (existing) return send({id,token:existing.token,role:'player',seat:existing.seat,generation:r.generation});
      if (r.players.length>=r.capacity) fail(409,'人数已满，请联系主持人');
      if (!['expert','beginner'].includes(body.mode)) fail(400,'请先选择英语模式');
      const spectator=r.stage!=='lobby';
      const p={seat:r.players.length+1,token:token(),deviceId,mode:body.mode,alive:!spectator,spectator,seen:false};
      r.players.push(p);return send({id,token:p.token,role:'player',seat:p.seat,generation:r.generation},201);
    }
    const auth=(req.headers.authorization||'').replace(/^Bearer /,'');
    const isHost=auth===r.host,me=r.players.find(p=>p.token===auth);
    if (!isHost&&!me) fail(401,'请重新扫码加入');
    if (!action&&req.method==='GET') return send(snapshot(r,me,isHost));
    if (req.method!=='POST') fail(405,'不支持的操作');
    if (action==='seen') {
      if (!me||me.spectator||(!r.pair&&r.roles[me.seat]===undefined)) fail(409,'还没有可以查看的词语或身份');
      me.seen=true;return send({ok:true});
    }
    if (action==='mode') fail(409,'英语模式在入场时固定，本场活动不能更改');
    if (action==='draw') {
      const p=isHost?r.players.find(p=>p.seat===r.active):me;
      if (!p||!p.alive||r.stage!=='speak') fail(409,'请在发言阶段抽卡');
      if (p.seat!==r.active) fail(409,'请等待轮到自己发言');
      if (p.mode!=='expert') fail(409,'只有英语大神抽取削弱卡，小白可直接发言');
      if (!r.cards[p.seat]) {
        const pool=data.challenges.red;
        r.cards[p.seat]={kind:'red',values:pool[randomInt(pool.length)]};
      }
      return send({ok:true});
    }
    if (!isHost) fail(403,'只有主持人可以操作');
    if (action==='reset') {
      r.generation++;r.players=[];r.round=1;r.stage='lobby';r.active=1;r.pair=null;r.spies=[];r.roles={};r.result=null;r.cards={};r.used=[];
      delete r.wordIndex;
      const seconds=r.game==='spy'?20:45;r.timer={remaining:seconds*1000,total:seconds*1000,deadline:null};
      return send({ok:true,generation:r.generation});
    }
    if (action==='start') {
      if (r.stage!=='lobby'||!r.players.length) fail(409,'请先用一部手机加入，即可开始');
      if (r.game==='spy') {
        const pool=words.map((_,i)=>i).filter(i=>advancedWords.has(words[i][0])===(r.wordLevel==='advanced'));
        let available=pool.filter(i=>!r.used.includes(i));
        if(!available.length){r.used=[];available=pool;}
        const index=available[randomInt(available.length)];r.used.push(index);r.wordIndex=index;
        const pair=words[index];r.pair=randomInt(2)?[pair[2],pair[3],pair[0],pair[1]]:[...pair];
        r.spies=shuffled(r.players.map(p=>p.seat)).slice(0,r.players.length===1?0:r.players.length>=9?2:1);
        r.stage='speak';
      } else {
        const count=r.players.length;
        const roles=shuffled(roleLayout(count));
        r.roles=Object.fromEntries(r.players.map((p,i)=>[p.seat,roles[i]]));r.stage='speak';
      }
      const seconds=r.game==='spy'?20:45;r.timer={remaining:seconds*1000,total:seconds*1000,deadline:null};
      return send({ok:true});
    }
    if (action==='stage') {
      if (!['speak','discuss'].includes(body.stage)||['lobby','result'].includes(r.stage)) fail(409,'请先开局');
      r.stage=body.stage;r.timer={remaining:body.stage==='discuss'?(r.game==='spy'?60000:120000):(r.game==='spy'?20000:45000),deadline:null};
      r.timer.total=r.timer.remaining;return send({ok:true});
    }
    if (action==='select') {
      if (!r.players.some(p=>p.seat===body.seat&&p.alive)) fail(400,'请选择场内玩家');
      r.active=body.seat;return send({ok:true});
    }
    if (action==='next') {
      if (r.stage!=='speak') fail(409,'请先进入发言阶段');
      const alive=r.players.filter(p=>p.alive),current=alive.findIndex(p=>p.seat===r.active);
      if (current===alive.length-1) {r.stage='discuss';r.timer={remaining:r.game==='spy'?60000:120000,deadline:null};}
      else {r.active=alive[current+1].seat;r.timer={remaining:r.game==='spy'?20000:45000,deadline:null};}
      r.timer.total=r.timer.remaining;return send({ok:true});
    }
    if (action==='round') {
      if (!['speak','discuss'].includes(r.stage)) fail(409,'请先完成发词并开始发言');
      r.round++;r.cards={};r.stage='speak';r.active=r.players.find(p=>p.alive).seat;
      r.timer={remaining:r.game==='spy'?20000:45000,deadline:null};r.timer.total=r.timer.remaining;return send({ok:true});
    }
    if (action==='eliminate') {
      if (!['speak','discuss'].includes(r.stage)) fail(409,'请先开始游戏');
      const p=r.players.find(p=>p.seat===body.seat);
      if (!p||!p.alive) fail(400,'请选择场内玩家');
      p.alive=false;
      if (r.game==='spy') {
        const alive=r.players.filter(p=>p.alive),spies=alive.filter(p=>r.spies.includes(p.seat)).length;
        if (!spies||alive.length<=3||spies>=alive.length-spies) {
          r.stage='result';r.result={winner:!spies?'civilian':'spy',pair:r.pair,spies:r.spies};r.timer.deadline=null;
        }
      }
      if (!r.players.find(p=>p.seat===r.active)?.alive) r.active=r.players.find(p=>p.alive)?.seat||1;
      return send({ok:true,team:r.game==='spy'?(r.spies.includes(p.seat)?'spy':'civilian'):null});
    }
    if (action==='reveal') {
      if (!r.pair&&!Object.keys(r.roles).length) fail(409,'请先开始游戏');
      r.stage='result';
      r.result=r.game==='spy'?{winner:'draw',pair:r.pair,spies:r.spies}:{winner:'manual',roles:r.players.filter(p=>r.roles[p.seat]!==undefined).map(p=>({seat:p.seat,zh:data.roles[r.roles[p.seat]][0],en:data.roles[r.roles[p.seat]][1]}))};
      r.timer.deadline=null;return send({ok:true});
    }
    if (action==='newgame') {
      if (!['spy','werewolf'].includes(body.game)) fail(400,'请选择游戏');
      r.game=body.game;r.round=1;r.stage='lobby';r.active=1;r.pair=null;r.spies=[];r.roles={};r.result=null;r.cards={};
      for (const p of r.players) {p.alive=true;p.spectator=false;p.seen=false;}
      r.timer={remaining:r.game==='spy'?20000:45000,deadline:null};r.timer.total=r.timer.remaining;return send({ok:true});
    }
    if (action==='timer') {
      const t=r.timer,now=Date.now();
      const remaining=t.deadline===null?t.remaining:Math.max(0,t.deadline-now);
      if (body.command==='toggle') {
        if (t.deadline!==null&&remaining>0) {t.remaining=remaining;t.deadline=null;}
        else {t.remaining=remaining||t.total;t.deadline=now+t.remaining;}
      } else if (body.command==='reset') {t.remaining=t.total;t.deadline=null;}
      else if (body.command==='preset'&&[20,30,45,60,120].includes(body.seconds)) {t.total=body.seconds*1000;t.remaining=t.total;t.deadline=null;}
      else if (body.command==='double'&&t.deadline===null&&t.remaining===t.total) {
        const standard=r.game==='spy'?20000:45000;
        if (t.total!==standard) fail(409,'只有本次标准发言时间可以加倍');
        t.total=standard*2;t.remaining=t.total;
      } else fail(400,'计时操作无效');
      return send({ok:true});
    }
    if (action==='end') {rooms.delete(id);return send({ok:true});}
    fail(404,'操作不存在');
  };
}
