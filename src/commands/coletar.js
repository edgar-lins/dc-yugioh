import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { pool } from '../db/index.js';
import { getCardColor } from '../services/ygoprodeckapi.js';

export default {
  data: new SlashCommandBuilder()
    .setName('coletar')
    .setDescription('Coleta a carta que está no campo!'),

  async execute(interaction) {
    await interaction.deferReply();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const spawnResult = await client.query(
        'DELETE FROM active_spawn WHERE id = (SELECT id FROM active_spawn LIMIT 1) RETURNING *'
      );

      if (spawnResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return interaction.editReply('Nenhuma carta no campo agora... Aguarde uma aparecer!');
      }

      const spawn = spawnResult.rows[0];

      await client.query(
        `INSERT INTO players (discord_id, username)
         VALUES ($1, $2)
         ON CONFLICT (discord_id) DO UPDATE SET username = $2`,
        [interaction.user.id, interaction.user.username]
      );

      const playerResult = await client.query(
        'SELECT id FROM players WHERE discord_id = $1',
        [interaction.user.id]
      );
      const playerId = playerResult.rows[0].id;

      await client.query(
        `INSERT INTO caught_cards (player_id, card_id, card_name, card_type, is_holo, image_url)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [playerId, spawn.card_id, spawn.card_name, spawn.card_type, spawn.is_holo, spawn.image_url]
      );

      await client.query('COMMIT');

      const isHolo = spawn.is_holo;
      const color = isHolo ? 0xffd700 : getCardColor(spawn.card_type);

      const embed = new EmbedBuilder()
        .setTitle(isHolo
          ? `🌈 ${interaction.user.displayName} coletou uma carta HOLO!`
          : `${interaction.user.displayName} coletou uma carta!`)
        .setDescription(`**${spawn.card_name}** foi adicionada ao seu deck!`)
        .setColor(color)
        .setFooter({ text: 'Use /colecao para ver seu deck.' });

      if (spawn.image_url) embed.setThumbnail(spawn.image_url);

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
