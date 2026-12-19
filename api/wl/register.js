// Sidekick Cards WL register — Vercel serverless. Closed until WL_OPEN_AT.
// Storage: Vercel KV REST (KV_REST_API_URL/KV_REST_API_TOKEN) required in production.
// Local test: WL_ALLOW_MEMORY=1 uses in-memory store (dummy test only, deleted with process).
const OPEN_AT = process.env.WL_OPEN_AT || '2026-12-19T12:00:00Z';
const CLOSE_AT = process.env.WL_CLOSE_AT || '2026-12-20T12:00:00Z';
const RESERVED = { wallet: '0xb453a74ea6839e83959417acd640cc5c3b2c108f', rank: 1, phase: 'Free' };
const mem = globalThis.__wlMem || (globalThis.__wlMem = { list: [], hits: new Map() });
function phase(rank){ return rank<=99?'Free':rank<=399?'GTD':rank<=699?'FCFS':'Public'; }
async function kv(cmd){
  const url=process.env.KV_REST_API_URL, tok=process.env.KV_REST_API_TOKEN;
  if(!url||!tok) return null;
  const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${tok}`,'Content-Type':'application/json'},body:JSON.stringify(cmd)});
  if(!r.ok) throw new Error('kv_error');
  return (await r.json()).result;
}
module.exports = async (req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.method!=='POST'){res.statusCode=405;return res.end(JSON.stringify({ok:false,error:'method_not_allowed'}));}
  const now=new Date();
  if(now<new Date(OPEN_AT)||now>=new Date(CLOSE_AT)){res.statusCode=403;return res.end(JSON.stringify({ok:false,error:'wl_not_open',opensAt:OPEN_AT,closesAt:CLOSE_AT}));}
  const ip=(req.headers['x-forwarded-for']||'local').split(',')[0].trim();
  const hits=(mem.hits.get(ip)||[]).filter(t=>Date.now()-t<60000); hits.push(Date.now()); mem.hits.set(ip,hits);
  if(hits.length>10){res.statusCode=429;return res.end(JSON.stringify({ok:false,error:'rate_limited'}));}
  let body=req.body; if(typeof body==='string'){try{body=JSON.parse(body)}catch{body={}}}
  const wallet=String(body?.wallet||'').trim().toLowerCase(), email=String(body?.email||'').trim().toLowerCase();
  if(!/^0x[0-9a-f]{40}$/.test(wallet)){res.statusCode=422;return res.end(JSON.stringify({ok:false,error:'invalid_wallet'}));}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){res.statusCode=422;return res.end(JSON.stringify({ok:false,error:'invalid_email'}));}
  if(wallet===RESERVED.wallet){res.statusCode=409;return res.end(JSON.stringify({ok:false,error:'wallet_already_registered',rank:1,phase:'Free'}));}
  const registeredAt=now.toISOString();
  if(process.env.KV_REST_API_URL){
    const existing=await kv(['HGET','wl:wallets',wallet]);
    if(existing){const d=JSON.parse(existing);res.statusCode=409;return res.end(JSON.stringify({ok:false,error:'wallet_already_registered',rank:d.rank,phase:d.phase}));}
    const n=await kv(['INCR','wl:counter']); const rank=Number(n)+1; // rank1 reserved 08f
    const rec={wallet,email,rank,phase:phase(rank),registeredAt};
    await kv(['HSET','wl:wallets',wallet,JSON.stringify(rec)]); await kv(['RPUSH','wl:list',JSON.stringify(rec)]);
    res.statusCode=200;return res.end(JSON.stringify({ok:true,rank,phase:rec.phase,registeredAt,message:'Registered. Keep your rank; merkle proof is published before mint.'}));
  }
  if(process.env.WL_ALLOW_MEMORY==='1'){
    const ex=mem.list.find(x=>x.wallet===wallet);
    if(ex){res.statusCode=409;return res.end(JSON.stringify({ok:false,error:'wallet_already_registered',rank:ex.rank,phase:ex.phase}));}
    const rank=mem.list.length+2; const rec={wallet,email,rank,phase:phase(rank),registeredAt}; mem.list.push(rec);
    res.statusCode=200;return res.end(JSON.stringify({ok:true,rank,phase:rec.phase,registeredAt,message:'Registered. Keep your rank; merkle proof is published before mint.'}));
  }
  res.statusCode=503;return res.end(JSON.stringify({ok:false,error:'storage_not_configured'}));
};
