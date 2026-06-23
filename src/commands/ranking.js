import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { pool } from '../db/index.js';

const MEDALS = ['🥇', '🥈', '🥉'];

export default {
  data: new SlashCommandBuilder()
    .setName('ranking')
    .setDescription('Veja os melhores duelistas do servidor'),

  async execute(interaction) {
    await interaction.deferReply();

    const result = await pool.query(
      `SELECT p.discord_id, p.username,
              COUNT(DISTINCT c.card_id) AS unique_count,
              COUNT(*) AS total_count
       FROM players p
       JOIN caught_cards c ON c.player_id = p.id
       GROUP BY p.id
       ORDER BY unique_count DESC, total_count DESC
       LIMIT 10`
    );

    if (result.rows.length === 0) {
      return interaction.editReply('Nenhuma carta foi coletada ainda!');
    }

    const lines = result.rows.map((row, i) => {
      const medal = MEDALS[i] ?? `**${i + 1}.**`;
      return `${medal} <@${row.discord_id}> — ${row.unique_count} cartas únicas (${row.total_count} total)`;
    });

    const embed = new EmbedBuilder()
      .setTitle('Ranking de Duelistas')
      .setDescription(lines.join('\n'))
      .setColor(0xf59e0b);

    await interaction.editReply({ embeds: [embed] });
  },
};
