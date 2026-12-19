// Proof endpoint: returns rank/phase after WL closes; merkle proof added when proofs.json published.
module.exports = async (req,res)=>{
  res.setHeader('Content-Type','application/json');
  const wallet=String(req.query?.wallet||'').trim().toLowerCase();
  if(!/^0x[0-9a-f]{40}$/.test(wallet)){res.statusCode=422;return res.end(JSON.stringify({ok:false,error:'invalid_wallet'}));}
  if(wallet==='0xb453a74ea6839e83959417acd640cc5c3b2c108f'){res.statusCode=200;return res.end(JSON.stringify({ok:true,rank:1,phase:'Free',proof:null,note:'Reserved initial Free allocation. Merkle proof published before mint.'}));}
  const url=process.env.KV_REST_API_URL, tok=process.env.KV_REST_API_TOKEN;
  if(url&&tok){
    const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${tok}`,'Content-Type':'application/json'},body:JSON.stringify(['HGET','wl:wallets',wallet])});
    const rec=(await r.json()).result;
    if(rec){const d=JSON.parse(rec);res.statusCode=200;return res.end(JSON.stringify({ok:true,rank:d.rank,phase:d.phase,proof:null,note:'Merkle proof published before mint.'}));}
  }
  res.statusCode=404;return res.end(JSON.stringify({ok:false,error:'not_registered',phase:'Public'}));
};
