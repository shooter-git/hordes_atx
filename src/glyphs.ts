// Characters past Latin-1, for text the game shows. One of them written out in
// the bundle makes Safari hold the whole script at two bytes a letter, 14 MB
// more; JSON.parse keeps them escaped where a minifier would unfold them.
// tests/glyphs.test.ts looks for strays.
export const [right, left, up, down, bullet, dots, apostrophe, minus, dash, drop, bolt, pin, bars] = JSON.parse(
  '"\\u2192\\u2190\\u2191\\u2193\\u2022\\u2026\\u2019\\u2212\\u2013\\u25bc\\u26a1\\u25c6\\u2161"'
) as string
