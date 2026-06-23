import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { pool } from '../db/index.js';

const PAGE_SIZE = 15;

export async function buildColecaoPage(target, page) {
  const playerResult = await pool.query(
    'SELECT id FROM players WHERE discord_id = $1',
    [target.id]
  );

  if (playerResult.rows.length === 0) return null;

  const playerId = playerResult.rows[0].id;

  const cardsResult = await pool.query(
    `SELECT card_name, card_id,
            COUNT(*) AS count,
            COUNT(*) FILTER (WHERE is_holo) AS holo_count
     FROM caught_cards
     WHERE player_id = $1
     GROUP BY card_name, card_id
     ORDER BY card_name ASC`,
    [playerId]
  );

  const cards = cardsResult.rows;
  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const slice = cards.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const uniqueCount = cards.length;
  const totalCount = cards.reduce((sum, c) => sum + parseInt(c.count), 0);

  const list = slice
    .map(c => {
      const holo = parseInt(c.holo_count) > 0 ? ' 🌈' : '';
      const qty = parseInt(c.count) > 1 ? ` ×${c.count}` : '';
      return `• **${c.card_name}**${holo}${qty}`;
    })
    .join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`Deck de ${target.displayName}`)
    .setDescription(list)
    .setThumbnail(target.displayAvatarURL())
    .setColor(0x8b0000)
    .setFooter({
      text: `${uniqueCount} cartas únicas • ${totalCount} total • Página ${currentPage}/${totalPages}`,
    });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`colecao:${currentPage - 1}:${target.id}`)
      .setLabel('← Anterior')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),
    new ButtonBuilder()
      .setCustomId(`colecao:${currentPage + 1}:${target.id}`)
      .setLabel('Próximo →')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );

  return { embeds: [embed], row };
}

export default {
  data: new SlashCommandBuilder()
    .setName('colecao')
    .setDescription('Veja seu deck de cartas')
    .addUserOption(option =>
      option
        .setName('usuario')
        .setDescription('Ver o deck de outro jogador')
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const target = interaction.options.getUser('usuario') ?? interaction.user;
    const isSelf = target.id === interaction.user.id;

    const result = await buildColecaoPage(target, 1);

    if (!result) {
      const msg = isSelf
        ? 'Você ainda não coletou nenhuma carta! Aguarde uma aparecer no servidor.'
        : `**${target.displayName}** ainda não coletou nenhuma carta!`;
      return interaction.editReply(msg);
    }

    await interaction.editReply({ embeds: result.embeds, components: [result.row] });
  },
};
