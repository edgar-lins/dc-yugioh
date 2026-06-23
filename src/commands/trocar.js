import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { pool } from '../db/index.js';

export const pendingTrades = new Map();

const TRADE_TIMEOUT_MS = 5 * 60 * 1000;

export default {
  data: new SlashCommandBuilder()
    .setName('trocar')
    .setDescription('Propõe uma troca de cartas com outro jogador')
    .addUserOption(option =>
      option.setName('usuario').setDescription('Jogador com quem quer trocar').setRequired(true)
    )
    .addStringOption(option =>
      option.setName('minha-carta').setDescription('Carta que você vai oferecer').setRequired(true).setAutocomplete(true)
    )
    .addStringOption(option =>
      option.setName('carta-deles').setDescription('Carta que você quer receber').setRequired(true).setAutocomplete(true)
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused(true);
    const value = focused.value.toLowerCase();

    if (focused.name === 'minha-carta') {
      const playerResult = await pool.query(
        'SELECT id FROM players WHERE discord_id = $1',
        [interaction.user.id]
      );
      if (playerResult.rows.length === 0) return interaction.respond([]);

      const choices = await pool.query(
        `SELECT DISTINCT card_name FROM caught_cards
         WHERE player_id = $1 AND LOWER(card_name) LIKE $2
         ORDER BY card_name LIMIT 25`,
        [playerResult.rows[0].id, `${value}%`]
      );
      return interaction.respond(choices.rows.map(r => ({ name: r.card_name, value: r.card_name })));
    }

    if (focused.name === 'carta-deles') {
      const target = interaction.options.getUser('usuario');
      if (!target) return interaction.respond([]);

      const playerResult = await pool.query(
        'SELECT id FROM players WHERE discord_id = $1',
        [target.id]
      );
      if (playerResult.rows.length === 0) return interaction.respond([]);

      const choices = await pool.query(
        `SELECT DISTINCT card_name FROM caught_cards
         WHERE player_id = $1 AND LOWER(card_name) LIKE $2
         ORDER BY card_name LIMIT 25`,
        [playerResult.rows[0].id, `${value}%`]
      );
      return interaction.respond(choices.rows.map(r => ({ name: r.card_name, value: r.card_name })));
    }
  },

  async execute(interaction) {
    await interaction.deferReply();

    const target = interaction.options.getUser('usuario');
    const myCardName = interaction.options.getString('minha-carta').trim();
    const theirCardName = interaction.options.getString('carta-deles').trim();

    if (target.id === interaction.user.id) {
      return interaction.editReply({ content: 'Você não pode trocar com você mesmo!', flags: 64 });
    }

    if (target.bot) {
      return interaction.editReply({ content: 'Você não pode trocar com um bot!', flags: 64 });
    }

    const [senderResult, receiverResult] = await Promise.all([
      pool.query('SELECT id FROM players WHERE discord_id = $1', [interaction.user.id]),
      pool.query('SELECT id FROM players WHERE discord_id = $1', [target.id]),
    ]);

    if (senderResult.rows.length === 0) {
      return interaction.editReply('Você não tem nenhuma carta para trocar!');
    }

    if (receiverResult.rows.length === 0) {
      return interaction.editReply(`**${target.displayName}** ainda não coletou nenhuma carta!`);
    }

    const senderId = senderResult.rows[0].id;
    const receiverId = receiverResult.rows[0].id;

    const [myCard, theirCard] = await Promise.all([
      pool.query(
        `SELECT id, card_id, card_name, is_holo, image_url FROM caught_cards
         WHERE player_id = $1 AND LOWER(card_name) = LOWER($2) LIMIT 1`,
        [senderId, myCardName]
      ),
      pool.query(
        `SELECT id, card_id, card_name, is_holo, image_url FROM caught_cards
         WHERE player_id = $1 AND LOWER(card_name) = LOWER($2) LIMIT 1`,
        [receiverId, theirCardName]
      ),
    ]);

    if (myCard.rows.length === 0) {
      return interaction.editReply(`Você não tem **${myCardName}** no seu deck!`);
    }

    if (theirCard.rows.length === 0) {
      return interaction.editReply(`**${target.displayName}** não tem **${theirCardName}** no deck!`);
    }

    const mine = myCard.rows[0];
    const theirs = theirCard.rows[0];
    const tradeId = `${interaction.user.id}-${Date.now()}`;

    const timeout = setTimeout(async () => {
      if (!pendingTrades.has(tradeId)) return;
      pendingTrades.delete(tradeId);

      const embed = new EmbedBuilder()
        .setTitle('Proposta expirada')
        .setDescription(`A troca entre ${interaction.user} e ${target} não foi respondida a tempo.`)
        .setColor(0x808080);

      await interaction.editReply({ embeds: [embed], components: [] }).catch(() => {});
    }, TRADE_TIMEOUT_MS);

    pendingTrades.set(tradeId, {
      fromUserId: interaction.user.id,
      toUserId: target.id,
      myCaughtId: mine.id,
      theirCaughtId: theirs.id,
      myCardName: mine.card_name,
      theirCardName: theirs.card_name,
      timeout,
    });

    const embed = new EmbedBuilder()
      .setTitle('Proposta de troca!')
      .setDescription(`${interaction.user} quer trocar com ${target}!`)
      .addFields(
        {
          name: `${interaction.user.displayName} oferece`,
          value: `${mine.is_holo ? '🌈 ' : ''}**${mine.card_name}**`,
          inline: true,
        },
        { name: '⇄', value: '​', inline: true },
        {
          name: `${target.displayName} oferece`,
          value: `${theirs.is_holo ? '🌈 ' : ''}**${theirs.card_name}**`,
          inline: true,
        }
      )
      .setColor(0xf59e0b)
      .setFooter({ text: `Apenas ${target.displayName} pode responder • Expira em 5 minutos` });

    if (mine.image_url)  embed.setThumbnail(mine.image_url);
    if (theirs.image_url) embed.setImage(theirs.image_url);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`trade:accept:${tradeId}`)
        .setLabel('Aceitar')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`trade:decline:${tradeId}`)
        .setLabel('Recusar')
        .setStyle(ButtonStyle.Danger)
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
  },
};
