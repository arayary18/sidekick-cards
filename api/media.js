export default async function handler(req, res) {
  const { kind, id } = req.query;
  const num = parseInt(id, 10);
  const conf = {
    'aegis-img': [`aegis/img/${num}.svg`, 'image/jpeg'],
    'aegis-anim': [`aegis/anim/${num}.b64`, 'video/mp4'],
    'sidekick-img': [`sidekick/img/${num}.svg`, 'image/jpeg'],
    'sidekick-anim': [`sidekick/anim/${num}.b64`, 'video/mp4'],
    'pocket-img': [`pocket-pack/img/${num}.b64`, 'image/webp'],
    'pocket-anim': [`pocket-pack/anim/${num}.b64`, 'video/mp4'],
    'pocket-sealed': [`pocket-pack/img/sealed.b64`, 'image/webp'],
  }[kind];
  if (!conf) return res.status(404).send('not found');
  if (kind !== 'pocket-sealed' && (!num || num < 1 || num > 1111)) return res.status(404).send('not found');
  const r = await fetch(`https://raw.githubusercontent.com/arayary18/sidekick-cards/main/${conf[0]}`);
  if (r.ok) {
    const text = await r.text();
    const b64 = kind.endsWith('img') && !kind.startsWith('pocket') ? (text.match(/base64,([A-Za-z0-9+/=]+)/) || [])[1] : text.trim();
    if (b64) {
      res.setHeader('Content-Type', conf[1]);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(Buffer.from(b64, 'base64'));
    }
  }
  const ipfs = {
    'sidekick-img': [`bafybeihck45fhehseymduwjtq47g5pdhahuinu4m2x3rypexjulks3jtqa/${num}.webp`, 'image/webp'],
    'sidekick-anim': [`bafybeifnk2sjgcnm5uoihebeynz4qhjzkjr3cwzdvpjhr2ml6shuelqqoe/${num}.mp4`, 'video/mp4'],
  }[kind];
  if (!ipfs) return res.status(404).send('not found');
  for (const gw of ['https://ipfs.io/ipfs/', 'https://dweb.link/ipfs/', 'https://gateway.pinata.cloud/ipfs/']) {
    try {
      const g = await fetch(gw + ipfs[0]);
      if (g.ok) {
        const buf = Buffer.from(await g.arrayBuffer());
        res.setHeader('Content-Type', ipfs[1]);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.status(200).send(buf);
      }
    } catch (e) {}
  }
  return res.status(502).send('media unavailable');
}
