// TwoDogs Poker — Outlaw Avatar Engine
// Generates unique characters with traits, names, stories, and rarity.
// Designed so themes can be swapped later (wildWest → space, etc.)
// and so the same data can drive 2D, 2.5D, or future 3D models.

(function (root) {
  'use strict';

  const THEMES = {
    wildWest: {
      species: [
        { value: 'brown outlaw dog', weight: 35, story: 'a trail-worn hound' },
        { value: 'black Rottweiler', weight: 25, story: 'a no-nonsense enforcer' },
        { value: 'coyote', weight: 20, story: 'a sly desert runner' },
        { value: 'one-eyed cat', weight: 12, story: 'a sharp-eyed dealer' },
        { value: 'gray wolf', weight: 8, story: 'a lone mountain hunter' }
      ],
      hat: [
        { value: 'tan Stetson', weight: 30 },
        { value: 'black derby with red band', weight: 22 },
        { value: 'wide-brimmed hat with bullet holes', weight: 18 },
        { value: 'bowler with feather', weight: 15 },
        { value: 'bandana tied as a hat', weight: 10 },
        { value: 'flaming Stetson', weight: 5, rare: true }
      ],
      accessory: [
        { value: 'glowing cigar', weight: 28 },
        { value: 'toothpick', weight: 22 },
        { value: 'gold tooth', weight: 18 },
        { value: 'red bandana', weight: 15 },
        { value: 'gold earring', weight: 10 },
        { value: 'ornate gold eyepatch', weight: 5, rare: true },
        { value: 'glowing cigar and gold chains', weight: 2, rare: true }
      ],
      mark: [
        { value: 'none', weight: 40 },
        { value: 'small scar', weight: 30 },
        { value: 'scar over one eye', weight: 20 },
        { value: 'dual scars', weight: 8 },
        { value: 'glowing eye', weight: 2, rare: true }
      ],
      expression: [
        { value: 'determined', weight: 30 },
        { value: 'sly grin', weight: 25 },
        { value: 'intense stare', weight: 20 },
        { value: 'smirk', weight: 15 },
        { value: 'confident tip of the hat', weight: 10 }
      ]
    }
  };

  const FIRST = ['Dusty', 'Hank', 'Wyatt', 'Cal', 'Reno', 'Jesse', 'Boone', 'Tucker', 'Cole', 'Rex', 'Sly', 'One-Eye', 'Goldtooth', 'Scar', 'Nico'];
  const LAST = ['McGraw', 'Callahan', 'Rivers', 'Black', 'Holt', 'Cade', 'Voss', 'Kane', 'Mercer', 'Dawson', 'Flint', 'Crowe'];
  const NICK = ['Goldtooth', 'One-Eye', 'Scar', 'The Cigar', 'Bullet', 'Lucky', 'Dust', 'Fast', 'Silent', 'Red'];

  function weightedPick(list, rand) {
    const total = list.reduce((s, item) => s + item.weight, 0);
    let r = rand() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[list.length - 1];
  }

  function generateName(traits, rand) {
    const first = FIRST[Math.floor(rand() * FIRST.length)];
    const last = LAST[Math.floor(rand() * LAST.length)];
    let nick = '';
    if (traits.accessory && traits.accessory.value.includes('gold tooth')) nick = 'Goldtooth';
    else if (traits.mark && traits.mark.value.includes('eye')) nick = 'One-Eye';
    else if (traits.accessory && traits.accessory.value.includes('cigar')) nick = 'Cigar';
    else if (rand() < 0.35) nick = NICK[Math.floor(rand() * NICK.length)];
    return nick ? `${first} "${nick}" ${last}` : `${first} ${last}`;
  }

  function buildStory(traits, rarity) {
    const speciesStory = traits.species.story || 'an outlaw';
    let story = `A ${speciesStory} who rides with a ${traits.hat.value} and ${traits.accessory.value}.`;
    if (traits.mark && traits.mark.value !== 'none') {
      story += ` Marked by a ${traits.mark.value}.`;
    }
    if (rarity === 'Legendary') story += ' Legends say the cards bend when this one sits down.';
    else if (rarity === 'Rare') story += ' The table goes quiet when this outlaw takes a seat.';
    else story += ' Just another gun looking for a pot.';
    return story;
  }

  function generateAvatar(theme = 'wildWest', rand = Math.random) {
    const t = THEMES[theme];
    if (!t) throw new Error('Unknown theme: ' + theme);

    const traits = {
      species: weightedPick(t.species, rand),
      hat: weightedPick(t.hat, rand),
      accessory: weightedPick(t.accessory, rand),
      mark: weightedPick(t.mark, rand),
      expression: weightedPick(t.expression, rand)
    };

    const rareCount = Object.values(traits).filter(tr => tr.rare).length;
    const rarity = rareCount >= 2 ? 'Legendary' : rareCount === 1 ? 'Rare' : 'Common';

    const id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'av-' + Date.now() + '-' + Math.floor(rand() * 1e6);
    const name = generateName(traits, rand);
    const story = buildStory(traits, rarity);

    const prompt = `Anthropomorphic ${traits.species.value} poker avatar, ${traits.hat.value}, ${traits.accessory.value}, ${traits.mark.value !== 'none' ? traits.mark.value + ', ' : ''}${traits.expression.value}, dark saloon background, stylized detailed illustration, circular portrait, high quality character art`;

    return {
      id,
      name,
      story,
      traits,
      rarity,
      prompt,
      theme,
      created: new Date().toISOString()
    };
  }

  function getOrCreateAvatar(theme = 'wildWest') {
    const key = 'twodogs-avatar';
    try {
      const saved = localStorage.getItem(key);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    const avatar = generateAvatar(theme);
    try { localStorage.setItem(key, JSON.stringify(avatar)); } catch (e) {}
    return avatar;
  }

  const api = { generateAvatar, getOrCreateAvatar, THEMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Outlaws = api;
})(typeof window !== 'undefined' ? window : globalThis);
