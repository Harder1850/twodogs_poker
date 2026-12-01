// Portrait picker — maps avatar traits to images.
// Add more data URLs or file paths here as the set grows.
// Current set covers core species + a few signature combos.

const PORTRAITS = {
  // Core species defaults
  stetson: 'portraits/stetson.jpg',
  derby: 'portraits/derby.jpg',
  coyote: 'portraits/coyote.jpg',
  cat: 'portraits/cat.jpg',
  legendary: 'portraits/legendary.jpg',
  // Expanded set
  wolf: 'portraits/wolf.jpg',
  bowler: 'portraits/bowler.jpg',
  rottweilerStetson: 'portraits/rottweiler-stetson.jpg',
  coyoteDerby: 'portraits/coyote-derby.jpg',
  catBandana: 'portraits/cat-bandana.jpg',
  rareEyepatch: 'portraits/rare-eyepatch.jpg'
};

function pickPortrait(avatar) {
  if (!avatar || !avatar.traits) return PORTRAITS.stetson;
  const t = avatar.traits;
  const species = (t.species && t.species.value || '').toLowerCase();
  const hat = (t.hat && t.hat.value || '').toLowerCase();
  const accessory = (t.accessory && t.accessory.value || '').toLowerCase();

  // Legendary / rare signature first
  if (avatar.rarity === 'Legendary') return PORTRAITS.legendary;
  if (accessory.includes('eyepatch') || hat.includes('flaming')) return PORTRAITS.rareEyepatch;

  // Species + notable combos
  if (species.includes('wolf')) return PORTRAITS.wolf;
  if (species.includes('rottweiler')) {
    return hat.includes('stetson') ? PORTRAITS.rottweilerStetson : PORTRAITS.derby;
  }
  if (species.includes('coyote')) {
    return hat.includes('derby') ? PORTRAITS.coyoteDerby : PORTRAITS.coyote;
  }
  if (species.includes('cat')) {
    return hat.includes('bandana') ? PORTRAITS.catBandana : PORTRAITS.cat;
  }
  // Default brown outlaw variants
  if (hat.includes('bowler')) return PORTRAITS.bowler;
  return PORTRAITS.stetson;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { PORTRAITS, pickPortrait };
else window.Portraits = { PORTRAITS, pickPortrait };
