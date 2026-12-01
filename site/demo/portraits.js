// Portrait picker — maps avatar traits to images.
// Use the closest available portrait for generated trait combinations.

const PORTRAITS = {
  stetson: 'portraits/stetson.jpg',
  derby: 'portraits/derby.jpg',
  coyote: 'portraits/coyote.jpg',
  cat: 'portraits/cat.jpg',
  legendary: 'portraits/legendary.jpg'
};

function pickPortrait(avatar) {
  if (!avatar || !avatar.traits) return PORTRAITS.stetson;
  const t = avatar.traits;
  const species = (t.species && t.species.value || '').toLowerCase();
  const hat = (t.hat && t.hat.value || '').toLowerCase();
  if (avatar.rarity === 'Legendary' || hat.includes('flaming')) return PORTRAITS.legendary;
  if (species.includes('rottweiler')) return PORTRAITS.derby;
  if (species.includes('coyote') || species.includes('wolf')) return PORTRAITS.coyote;
  if (species.includes('cat')) return PORTRAITS.cat;
  return PORTRAITS.stetson;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { PORTRAITS, pickPortrait };
else window.Portraits = { PORTRAITS, pickPortrait };
