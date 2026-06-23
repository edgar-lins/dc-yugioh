import { EmbedBuilder } from 'discord.js';
import { fetchRandomCard } from './ygoprodeckapi.js';
import { pool } from '../db/index.js';

const MIN_MS = 20 * 60 * 1000;
const MAX_MS = 60 * 60 * 1000;
const DESPAWN_MS = 15 * 60 * 1000;
const GOD_DESPAWN_MS = 5 * 60 * 1000;

function randomInterval() {
  return Math.floor(Math.random() * (MAX_MS - MIN_MS + 1)) + MIN_MS;
}

export function scheduleNextSpawn(client) {
  const delay = randomInterval();
  console.log(`Próximo spawn em ~${Math.round(delay / 60000)} minutos.`);
  setTimeout(() => spawnCard(client), delay);
}

function scheduleDespawn(client, spawnId, message, cardName, isGod) {
  const delay = isGod ? GOD_DESPAWN_MS : DESPAWN_MS;

  setTimeout(async () => {
    const result = await pool.query(
      'DELETE FROM active_spawn WHERE id = $1 RETURNING *',
      [spawnId]
    );

    if (result.rows.length === 0) return;

    const fled = new EmbedBuilder()
      .setTitle(isGod ? '💨 A Carta dos Deuses desapareceu!' : 'A carta desapareceu!')
      .setDescription(`**${cardName}** não foi coletada a tempo e sumiu do campo...`)
      .setColor(0x808080)
      .setFooter({ text: 'Tente ser mais rápido da próxima vez!' });

    await message.edit({ embeds: [fled] }).catch(() => {});
  }, delay);
}

export async function spawnCard(client) {
  try {
    const channel = await client.channels.fetch(process.env.SPAWN_CHANNEL_ID);
    if (!channel) {
      console.error('Canal de spawn não encontrado.');
      return scheduleNextSpawn(client);
    }

    await pool.query('DELETE FROM active_spawn');

    const card = await fetchRandomCard();

    let title, color, description;

    if (card.isHolo && card.isGod) {
      title = '🌟 Uma Carta dos Deuses em versão HOLO apareceu!';
      color = 0xffd700;
      description = '**DIVINA E HOLO!** Use **/coletar** agora!\n⚠️ Ela desaparece em **5 minutos**!';
    } else if (card.isGod) {
      title = '⚡ Uma Carta dos Deuses apareceu!';
      color = 0xffd700;
      description = 'Uma carta divina surgiu no campo! Use **/coletar** agora!\n⚠️ Ela desaparece em **5 minutos**!';
    } else if (card.isHolo) {
      title = '🌈 Uma carta HOLO apareceu!';
      color = 0xffd700;
      description = 'Use **/coletar** para adicioná-la ao seu deck!\nSeja rápido!';
    } else {
      title = 'Uma carta apareceu no campo!';
      color = card.color;
      description = 'Use **/coletar** para adicioná-la ao seu deck!\nSeja rápido!';
    }

    const footerParts = [`#${card.id}`, card.type];
    if (card.attribute) footerParts.push(card.attribute);
    if (card.levelLabel) footerParts.push(card.levelLabel);
    if (card.atk !== null) footerParts.push(`ATK ${card.atk} / DEF ${card.def ?? '?'}`);
    if (card.isGod)  footerParts.push('⚡ DIVINA');
    if (card.isHolo) footerParts.push('🌈 HOLO');

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(color)
      .setFooter({ text: footerParts.join(' • ') });

    if (card.imageUrl) embed.setImage(card.imageUrl);

    const shouldNotify = (card.isGod || card.isHolo) && process.env.NOTIFY_ROLE_ID;
    const content = shouldNotify ? `<@&${process.env.NOTIFY_ROLE_ID}>` : undefined;

    const message = await channel.send({ content, embeds: [embed] });

    const { rows } = await pool.query(
      `INSERT INTO active_spawn (card_id, card_name, card_type, card_attribute, is_holo, is_god, image_url, channel_id, message_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [card.id, card.name, card.type, card.attribute, card.isHolo, card.isGod, card.imageUrl, process.env.SPAWN_CHANNEL_ID, message.id]
    );

    scheduleDespawn(client, rows[0].id, message, card.name, card.isGod);
  } catch (err) {
    console.error('Erro no spawn:', err);
  } finally {
    scheduleNextSpawn(client);
  }
}
