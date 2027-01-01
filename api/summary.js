// Private, read-only text summary of recent workouts, for a monthly review.
// Needs ?key=SUMMARY_KEY. Uses the server-only secret key, never sent to the browser.
const NAMES = { bss: 'Bulgarian split squat', rdl: 'RDL', incline: 'Incline DB press', curl: 'Bicep curls', row: 'Seated row', plates: 'Plate circles', situp: 'Incline sit-ups', squat: 'Squat', bench: 'DB bench press', pullup: 'Pull-ups', tri: 'Tricep pulldown', hlr: 'Hanging knee raises', backext: 'Back extensions (90°)', backext45: 'Back extensions (45°)', deadlift: 'Deadlift', ohp: 'Shoulder press', sideplank: 'Side plank', hang: 'Dead hang', captain: "Captain's chair raises" };
const KG = new Set(['row', 'squat', 'rdl', 'tri', 'deadlift']);
module.exports = async (req, res) => {
  const want = process.env.SUMMARY_KEY, url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (!want || req.query.key !== want) return res.status(404).send('Not found');
  if (!url || !key) return res.status(500).send('missing env');
  const headers0 = { apikey: key };
  if (key.startsWith('eyJ')) headers0.Authorization = 'Bearer ' + key;
  // Only the owner's workouts: OWNER_USER_ID if set, otherwise the first account created.
  let owner = (process.env.OWNER_USER_ID || '').trim();
  if (!owner) {
    try {
      const u = await fetch(url + '/auth/v1/admin/users?page=1&per_page=1000', { headers: headers0 });
      const j = u.ok ? await u.json() : null;
      const list = (j && (j.users || j)) || [];
      list.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
      owner = list[0] && list[0].id || '';
    } catch (e) {}
  }
  if (!/^[0-9a-f-]{36}$/i.test(owner)) return res.status(500).send('cannot identify owner account');
  const mine = '&user_id=eq.' + owner;
  // Full backup: every workout, complete data, as compact JSON.
  if (req.query.format === 'json') {
    const r0 = await fetch(url + '/rest/v1/sessions?select=id,start,data&id=neq._meta' + mine + '&order=start.asc', { headers: headers0 });
    if (!r0.ok) return res.status(502).send('database error ' + r0.status);
    const all = await r0.json();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ app: 'gym-log', exportedAt: new Date().toISOString(), count: all.length, sessions: all.map(x => x.data) });
  }
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 90));
  const since = Date.now() - days * 864e5;
  const headers = { apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
  const r = await fetch(url + '/rest/v1/sessions?select=data&start=gte.' + since + mine + '&order=start.asc', { headers });
  if (!r.ok) return res.status(502).send('database error ' + r.status);
  const rows = (await r.json()).map(x => x.data).filter(s => s && s.end);
  let backupLine = 'Last backup: never';
  try {
    const m = await fetch(url + '/rest/v1/sessions?select=data&id=eq._meta' + mine, { headers });
    const md = m.ok ? await m.json() : [];
    const lb = md[0] && md[0].data && md[0].data.lastBackup;
    if (lb) backupLine = 'Last backup: ' + new Date(lb).toISOString().slice(0, 10) + ' (' + Math.floor((Date.now() - lb) / (30.44 * 864e5)) + ' months ago)';
  } catch (e) {}
  const lines = ['Gym log summary, last ' + days + ' days, ' + rows.length + ' finished sessions', backupLine, 'Weights in kg; "2x22kg" means a dumbbell of 22kg in each hand.', ''];
  for (const s of rows) {
    const mins = Math.max(1, Math.round((s.end - s.start) / 60000));
    lines.push(s.date + ' · Workout ' + s.w + ' · ' + mins + ' min');
    for (const e of s.ex || []) {
      const done = (e.sets || []).filter(x => x.d && x.r);
      if (!done.length) { lines.push('  ' + (e.n || NAMES[e.k] || e.k) + ': skipped'); continue; }
      const u = e.u || (e.c && e.c.u) || (KG.has(e.k) ? 'kg' : 'pair');
      const sets = done.map(x => (x.w != null ? (u === 'kg' ? x.w + 'kg' : '2x' + x.w + 'kg') + ' x ' : '') + x.r + (u === 'sec' ? 's' : '')).join(', ');
      lines.push('  ' + (e.n || NAMES[e.k] || e.k) + (e.c ? ' (custom, ' + e.c.u + ')' : '') + ': ' + sets);
    }
    if (s.notes) lines.push('  Notes: ' + s.notes);
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(lines.join('\n'));
};
