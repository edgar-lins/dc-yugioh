const HOLO_CHANCE = 1 / 500;
const GOD_CHANCE = 0.03;

const GOD_CARD_NAMES = [
  'Slifer the Sky Dragon',
  'Obelisk the Tormentor',
  'The Winged Dragon of Ra',
  'Exodia the Forbidden One',
  'Left Leg of the Forbidden One',
  'Right Leg of the Forbidden One',
  'Left Arm of the Forbidden One',
  'Right Arm of the Forbidden One',
];

const CARD_TYPE_COLORS = {
  divine:   0xffd700,
  link:     0x00bfff,
  xyz:      0x2a2a2a,
  synchro:  0xe0e0e0,
  fusion:   0x7851a9,
  ritual:   0x4169e1,
  pendulum: 0x00cc99,
  spell:    0x1a8a4f,
  trap:     0xbc1a85,
  normal:   0xd4a017,
  effect:   0xf57600,
};

export function getCardColor(type) {
  if (!type) return CARD_TYPE_COLORS.effect;
  const t = type.toLowerCase();
  if (t.includes('divine')) return CARD_TYPE_COLORS.divine;
  if (t.includes('link'))   return CARD_TYPE_COLORS.link;
  if (t.includes('xyz'))    return CARD_TYPE_COLORS.xyz;
  if (t.includes('synchro')) return CARD_TYPE_COLORS.synchro;
  if (t.includes('fusion')) return CARD_TYPE_COLORS.fusion;
  if (t.includes('ritual')) return CARD_TYPE_COLORS.ritual;
  if (t.includes('pendulum')) return CARD_TYPE_COLORS.pendulum;
  if (t.includes('spell'))  return CARD_TYPE_COLORS.spell;
  if (t.includes('trap'))   return CARD_TYPE_COLORS.trap;
  if (t === 'normal monster') return CARD_TYPE_COLORS.normal;
  return CARD_TYPE_COLORS.effect;
}

export async function fetchRandomCard() {
  const isGod = Math.random() < GOD_CHANCE;

  let data;
  if (isGod) {
    const name = GOD_CARD_NAMES[Math.floor(Math.random() * GOD_CARD_NAMES.length)];
    const res = await fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error(`YGOProDeck error: ${res.status}`);
    const json = await res.json();
    data = json.data[0];
  } else {
    const res = await fetch('https://db.ygoprodeck.com/api/v7/randomcard.php');
    if (!res.ok) throw new Error(`YGOProDeck error: ${res.status}`);
    const json = await res.json();
    data = Array.isArray(json.data) ? json.data[0] : json;
  }

  const isHolo = Math.random() < HOLO_CHANCE;
  const images = data.card_images ?? [];
  // Se a carta tem arte alternativa e caiu holo, usa a arte alternativa
  const imageIndex = images.length > 1 && isHolo ? 1 : 0;
  const imageUrl = images[imageIndex]?.image_url ?? null;

  const level = data.level ?? data.rank ?? data.linkval ?? null;
  let levelLabel = null;
  if (data.level)   levelLabel = `Lv.${data.level}`;
  if (data.rank)    levelLabel = `Rank ${data.rank}`;
  if (data.linkval) levelLabel = `Link-${data.linkval}`;

  return {
    id: data.id,
    name: data.name,
    type: data.type,
    attribute: data.attribute ?? null,
    race: data.race ?? null,
    level,
    levelLabel,
    atk: data.atk ?? null,
    def: data.def ?? null,
    color: getCardColor(data.type),
    imageUrl,
    isHolo,
    isGod,
  };
}
