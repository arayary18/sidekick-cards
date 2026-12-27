export default async function handler(req, res) {
  const { kind, id } = req.query;
  if (!['sealed','reveal'].includes(kind) || !/^\d+$/.test(id||'') || +id < 1 || +id > 1111) {
    return res.status(404).json({ error: 'not found' });
  }
  const r = await fetch(`https://raw.githubusercontent.com/arayary18/sidekick-cards/main/pocket-pack/${kind}/${id}`);
  if (!r.ok) return res.status(502).json({ error: 'upstream' });
  const text = (await r.text()).split('https://sidekick-cards.vercel.app').join('https://pocket-pack-1111.vercel.app');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  return res.status(200).send(text);
}
