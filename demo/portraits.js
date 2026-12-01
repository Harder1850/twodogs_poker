// Portrait picker — maps avatar traits to images.
// Place the high-quality portraits in demo/portraits/ using the names below.
// The same trait data is structured for future 3D models.

const PORTRAITS = {
  stetson: 'portraits/stetson.jpg',
  derby: 'portraits/derby.jpg',
  coyote: 'portraits/coyote.jpg',
  cat: 'portraits/cat.jpg',
  legendary: 'portraits/legendary.jpg',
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

  if (avatar.rarity === 'Legendary' || hat.includes('flaming')) return PORTRAITS.legendary;
  if (accessory.includes('eyepatch')) return PORTRAITS.rareEyepatch;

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
  if (hat.includes('bowler')) return PORTRAITS.bowler;
  return PORTRAITS.stetson;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { PORTRAITS, pickPortrait };
else window.Portraits = { PORTRAITS, pickPortrait };
