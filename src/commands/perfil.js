import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { pool } from '../db/index.js';

export default {
  data: new SlashCommandBuilder()
    .setName('perfil')
    .setDescription('Veja seu perfil de duelista')
    .addUserOption(option =>
      option.setName('usuario').setDescription('Ver o perfil de outro jogador').setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const target = interaction.options.getUser('usuario') ?? interaction.user;

    const playerResult = await pool.query(
      'SELECT id FROM players WHERE discord_id = $1',
      [target.id]
    );

    if (playerResult.rows.length === 0) {
      const isSelf = target.id === interaction.user.id;
      return interaction.editReply(
        isSelf
          ? 'Você ainda não coletou nenhuma carta!'
          : `**${target.displayName}** ainda não coletou nenhuma carta!`
      );
    }

    const playerId = playerResult.rows[0].id;

    const [statsResult, firstResult, favoriteResult, rankResult, favCardResult] = await Promise.all([
      pool.query(
        `SELECT COUNT(*) AS total, COUNT(DISTINCT card_id) AS unique_count,
                COUNT(*) FILTER (WHERE is_holo) AS holo_count
         FROM caught_cards WHERE player_id = $1`,
        [playerId]
      ),
      pool.query(
        `SELECT card_name, is_holo FROM caught_cards
         WHERE player_id = $1 ORDER BY caught_at ASC LIMIT 1`,
        [playerId]
      ),
      pool.query(
        `SELECT card_name, COUNT(*) AS count FROM caught_cards
         WHERE player_id = $1
         GROUP BY card_name ORDER BY count DESC LIMIT 1`,
        [playerId]
      ),
      pool.query(
        `SELECT COUNT(*) + 1 AS position FROM (
           SELECT player_id, COUNT(DISTINCT card_id) AS unique_count
           FROM caught_cards GROUP BY player_id
         ) ranking
         WHERE unique_count > (
           SELECT COUNT(DISTINCT card_id) FROM caught_cards WHERE player_id = $1
         )`,
        [playerId]
      ),
      pool.query(
        `SELECT c.card_id, c.card_name, c.is_holo, c.image_url
         FROM players p
         JOIN caught_cards c ON c.id = p.favorite_caught_id
         WHERE p.id = $1`,
        [playerId]
      ),
    ]);

    const stats = statsResult.rows[0];
    const first = firstResult.rows[0];
    const mostCaught = favoriteResult.rows[0];
    const rank = rankResult.rows[0].position;
    const favCard = favCardResult.rows[0] ?? null;

    const firstLabel = first
      ? `${first.is_holo ? '🌈 ' : ''}${first.card_name}`
      : '—';

    const mostCaughtLabel = mostCaught
      ? `${mostCaught.card_name} (×${mostCaught.count})`
      : '—';

    const embed = new EmbedBuilder()
      .setTitle(`Perfil de ${target.displayName}`)
      .setThumbnail(target.displayAvatarURL())
      .setColor(0x8b0000)
      .addFields(
        { name: 'Ranking', value: `#${rank} no servidor`, inline: true },
        { name: 'Cartas únicas', value: `${stats.unique_count}`, inline: true },
        { name: 'Total coletado', value: `${stats.total}`, inline: true },
        { name: 'Holos', value: `🌈 ${stats.holo_count}`, inline: true },
        { name: 'Primeira carta', value: firstLabel, inline: true },
        { name: 'Mais coletada', value: mostCaughtLabel, inline: true },
        { name: 'Favorita', value: favCard ? `${favCard.is_holo ? '🌈 ' : ''}${favCard.card_name}` : '—', inline: true },
      );

    if (favCard?.image_url) embed.setImage(favCard.image_url);

    await interaction.editReply({ embeds: [embed] });
  },
};
