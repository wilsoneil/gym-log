// Public settings the page needs to reach Supabase. The anon/publishable key is
// safe to expose: row level security keeps each user's rows private.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ url: process.env.SUPABASE_URL || '', anonKey: process.env.SUPABASE_ANON_KEY || '' });
};
