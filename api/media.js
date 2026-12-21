export default async function handler(req, res) {
  const { kind, id } = req.query;
  const num = parseInt(id, 10);
  if (!num || num < 1 || num > 999) return res.status(404).send('not found');
  const conf = {
    'aegis-img': [`aegis/img/${num}.svg`, 'image/jpeg'],
    'aegis-anim': [`aegis/anim/${num}.b64`, 'video/mp4'],
    'sidekick-img': [`sidekick/img/${num}.svg`, 'image/jpeg'],
    'sidekick-anim': [`sidekick/anim/${num}.b64`, 'video/mp4'],
  }[kind];
  if (!conf) return res.status(404).send('not found');
  const r = await fetch(`https://raw.githubusercontent.com/arayary18/sidekick-cards/main/${conf[0]}`);
  if (!r.ok) return res.status(404).send('not found');
  const text = await r.text();
  const b64 = kind.endsWith('img') ? (text.match(/base64,([A-Za-z0-9+/=]+)/) || [])[1] : text.trim();
  if (!b64) return res.status(502).send('bad media');
  const buf = Buffer.from(b64, 'base64');
  res.setHeader('Content-Type', conf[1]);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.status(200).send(buf);
}
