// TwoDogs Poker — Outlaw Avatar Engine
// Generates unique characters with traits, names, stories, and rarity.
// Design principles baked in: silhouette, shape language, limited palette, value contrast.
// Structured so the same data can drive 2D portraits today and 3D models / animations later.

(function (root) {
  'use strict';

  const THEMES = {
    wildWest: {
      species: [
        {
          value: 'brown outlaw dog',
          weight: 35,
          story: 'a trail-worn hound',
          model: 'dog_brown',
          shape: 'broad square muzzle and shoulders',
          palette: 'warm browns dominant, tan hat, gold accent',
          silhouette: 'wide Stetson or hat, blocky head, cigar sticking out'
        },
        {
          value: 'black Rottweiler',
          weight: 25,
          story: 'a no-nonsense enforcer',
          model: 'rottweiler',
          shape: 'heavy square head and neck',
          palette: 'black dominant, red band accent, gold tooth',
          silhouette: 'blocky head, derby or wide hat, thick neck'
        },
        {
          value: 'coyote',
          weight: 20,
          story: 'a sly desert runner',
          model: 'coyote',
          shape: 'long triangular muzzle, lean silhouette',
          palette: 'tan and gray dominant, muted accents',
          silhouette: 'pointed ears, long snout, wide-brim hat'
        },
        {
          value: 'one-eyed cat',
          weight: 12,
          story: 'a sharp-eyed dealer',
          model: 'cat_gray',
          shape: 'rounder head, sharp eyes',
          palette: 'gray dominant, gold eyepatch accent',
          silhouette: 'pointed ears, bandana or small hat, one eye covered'
        },
        {
          value: 'gray wolf',
          weight: 8,
          story: 'a lone mountain hunter',
          model: 'wolf_gray',
          shape: 'angular head, strong triangular ears',
          palette: 'cool grays dominant, dark hat',
          silhouette: 'tall ears, long muzzle, wide hat'
        }
      ],
      hat: [
        { value: 'tan Stetson', weight: 30, slot: 'head' },
        { value: 'black derby with red band', weight: 22, slot: 'head' },
        { value: 'wide-brimmed hat with bullet holes', weight: 18, slot: 'head' },
        { value: 'bowler with feather', weight: 15, slot: 'head' },
        { value: 'bandana tied as a hat', weight: 10, slot: 'head' },
        { value: 'flaming Stetson', weight: 5, rare: true, slot: 'head', effect: 'fire' }
      ],
      accessory: [
        { value: 'glowing cigar', weight: 28, slot: 'mouth', effect: 'smoke' },
        { value: 'toothpick', weight: 22, slot: 'mouth' },
        { value: 'gold tooth', weight: 18, slot: 'mouth' },
        { value: 'red bandana', weight: 15, slot: 'neck' },
        { value: 'gold earring', weight: 10, slot: 'ear' },
        { value: 'ornate gold eyepatch', weight: 5, rare: true, slot: 'face' },
        { value: 'glowing cigar and gold chains', weight: 2, rare: true, slot: 'mouth+neck', effect: 'smoke' }
      ],
      mark: [
        { value: 'none', weight: 40 },
        { value: 'small scar', weight: 30 },
        { value: 'scar over one eye', weight: 20 },
        { value: 'dual scars', weight: 8 },
        { value: 'glowing eye', weight: 2, rare: true, effect: 'glow' }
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

  const FIRST = ['Dusty', 'Hank', 'Wyatt', 'Cal', 'Reno', 'Jesse', 'Boone', 'Tucker', 'Cole', 'Rex', 'Sly', 'Nico', 'Boone', 'Shade', 'Voss'];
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
    if (traits.accessory && /gold tooth/i.test(traits.accessory.value)) nick = 'Goldtooth';
    else if (traits.mark && /eye/i.test(traits.mark.value)) nick = 'One-Eye';
    else if (traits.accessory && /cigar/i.test(traits.accessory.value)) nick = 'Cigar';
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

  function build3DHints(traits) {
    return {
      baseModel: traits.species.model || 'generic',
      slots: {
        head: traits.hat.value,
        mouth: /cigar|toothpick|gold tooth/i.test(traits.accessory.value) ? traits.accessory.value : null,
        neck: /bandana|chains/i.test(traits.accessory.value) ? traits.accessory.value : null,
        face: /eyepatch|scar|eye/i.test(traits.accessory.value + ' ' + traits.mark.value) ? traits.mark.value || traits.accessory.value : null
      },
      effects: [
        traits.hat.effect,
        traits.accessory.effect,
        traits.mark.effect
      ].filter(Boolean),
      idle: 'breathing',
      win: 'tip_hat',
      lose: 'slump'
    };
  }

  function buildPrompt(traits) {
    const s = traits.species;
    const mark = traits.mark.value !== 'none' ? traits.mark.value + ', ' : '';
    return `Anthropomorphic ${s.value} poker avatar, ${s.shape}, ${traits.hat.value}, ${traits.accessory.value}, ${mark}${traits.expression.value}, strong readable silhouette (${s.silhouette}), limited palette (${s.palette}), high value contrast on face and hat, dark saloon background, warm lantern lighting, stylized detailed illustration, circular portrait, high quality character art`;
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
    const modelHints = build3DHints(traits);
    const prompt = buildPrompt(traits);

    return {
      id,
      name,
      story,
      traits,
      rarity,
      prompt,
      theme,
      modelHints,
      created: new Date().toISOString()
    };
  }

  function getOrCreateAvatar(theme = 'wildWest') {
    const key = 'twodogs-avatar-v3';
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
