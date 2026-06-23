import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { pool } from '../db/index.js';

export default {
  data: new SlashCommandBuilder()
    .setName('favoritar')
    .setDescription('Define sua carta favorita')
    .addStringOption(option =>
      option.setName('carta').setDescription('Nome da carta para favoritar').setRequired(true).setAutocomplete(true)
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();

    const playerResult = await pool.query(
      'SELECT id FROM players WHERE discord_id = $1',
      [interaction.user.id]
    );

    if (playerResult.rows.length === 0) return interaction.respond([]);

    const choices = await pool.query(
      `SELECT DISTINCT card_name FROM caught_cards
       WHERE player_id = $1 AND LOWER(card_name) LIKE $2
       ORDER BY card_name LIMIT 25`,
      [playerResult.rows[0].id, `${focused}%`]
    );

    await interaction.respond(choices.rows.map(r => ({ name: r.card_name, value: r.card_name })));
  },

  async execute(interaction) {
    await interaction.deferReply();

    const cardName = interaction.options.getString('carta').trim();

    const playerResult = await pool.query(
      'SELECT id FROM players WHERE discord_id = $1',
      [interaction.user.id]
    );

    if (playerResult.rows.length === 0) {
      return interaction.editReply('Você ainda não coletou nenhuma carta!');
    }

    const playerId = playerResult.rows[0].id;

    const cardResult = await pool.query(
      `SELECT id, card_id, card_name, is_holo, image_url FROM caught_cards
       WHERE player_id = $1 AND LOWER(card_name) = LOWER($2)
       LIMIT 1`,
      [playerId, cardName]
    );

    if (cardResult.rows.length === 0) {
      return interaction.editReply(`Você não tem **${cardName}** no seu deck!`);
    }

    const card = cardResult.rows[0];

    await pool.query(
      'UPDATE players SET favorite_caught_id = $1 WHERE id = $2',
      [card.id, playerId]
    );

    const embed = new EmbedBuilder()
      .setTitle(`${card.is_holo ? '🌈 ' : ''}${card.card_name} é agora sua favorita!`)
      .setColor(card.is_holo ? 0xffd700 : 0x8b0000)
      .setFooter({ text: 'Aparece no seu /perfil.' });

    if (card.image_url) embed.setImage(card.image_url);

    await interaction.editReply({ embeds: [embed] });
  },
};
