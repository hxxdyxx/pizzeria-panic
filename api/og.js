/**
 * Serves a random HSC OG social card.
 * og:image points here so each fresh share pulls a different design.
 */
module.exports = (req, res) => {
  // Weight card 5 (Pizzeria Panic) more heavily for this property
  const pool = [1, 2, 3, 4, 5, 5];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Surrogate-Control', 'no-store');
  res.redirect(302, `/og-${pick}.png`);
}
