import { buildColecaoPage } from '../commands/colecao.js';
import { pendingTrades } from '../commands/trocar.js';
import { buildHelpPage } from '../commands/help.js';
import { pool } from '../db/index.js';
import { EmbedBuilder } from 'discord.js';

export default {
  name: 'interactionCreate',
  async execute(interaction, client) {
    if (interaction.isAutocomplete()) {
      const command = client.commands.get(interaction.commandName);
      if (command?.autocomplete) await command.autocomplete(interaction).catch(() => interaction.respond([]));
      return;
    }

    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (err) {
        console.error(err);
        const reply = { content: 'Ocorreu um erro ao executar o comando.', flags: 64 };
        if (interaction.deferred || interaction.replied) {
          await interaction.editReply(reply);
        } else {
          await interaction.reply(reply);
        }
      }
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith('trade:')) {
      const [, action, ...rest] = interaction.customId.split(':');
      const tradeId = rest.join(':');
      const trade = pendingTrades.get(tradeId);

      if (!trade) {
        return interaction.reply({ content: 'Esta proposta já expirou ou foi respondida.', flags: 64 });
      }

      if (interaction.user.id !== trade.toUserId) {
        return interaction.reply({ content: 'Esta proposta não é para você!', flags: 64 });
      }

      clearTimeout(trade.timeout);
      pendingTrades.delete(tradeId);

      if (action === 'decline') {
        const embed = new EmbedBuilder()
          .setTitle('Troca recusada')
          .setDescription(`**${trade.theirCardName}** por **${trade.myCardName}** — recusada por ${interaction.user}.`)
          .setColor(0xef4444);
        return interaction.update({ embeds: [embed], components: [] });
      }

      await interaction.deferUpdate();

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const [checkMine, checkTheirs] = await Promise.all([
          client.query('SELECT player_id FROM caught_cards WHERE id = $1', [trade.myCaughtId]),
          client.query('SELECT player_id FROM caught_cards WHERE id = $1', [trade.theirCaughtId]),
        ]);

        if (checkMine.rows.length === 0 || checkTheirs.rows.length === 0) {
          await client.query('ROLLBACK');
          const embed = new EmbedBuilder()
            .setTitle('Troca falhou')
            .setDescription('Uma das cartas não está mais disponível.')
            .setColor(0xef4444);
          return interaction.editReply({ embeds: [embed], components: [] });
        }

        const fromPlayerId = checkMine.rows[0].player_id;
        const toPlayerId = checkTheirs.rows[0].player_id;

        await Promise.all([
          client.query('UPDATE caught_cards SET player_id = $1 WHERE id = $2', [toPlayerId, trade.myCaughtId]),
          client.query('UPDATE caught_cards SET player_id = $1 WHERE id = $2', [fromPlayerId, trade.theirCaughtId]),
        ]);

        await client.query('COMMIT');

        const embed = new EmbedBuilder()
          .setTitle('Troca realizada!')
          .setDescription(`**${trade.myCardName}** foi para ${interaction.user} e **${trade.theirCardName}** foi para <@${trade.fromUserId}>!`)
          .setColor(0x22c55e);

        await interaction.editReply({ embeds: [embed], components: [] });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith('colecao:')) {
      const [, page, targetUserId] = interaction.customId.split(':');

      await interaction.deferUpdate();

      const target = await client.users.fetch(targetUserId).catch(() => null);
      if (!target) return;

      const result = await buildColecaoPage(target, parseInt(page));
      if (!result) return;

      await interaction.editReply({ embeds: result.embeds, components: [result.row] });
      return;
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'help:menu') {
      const sectionKey = interaction.values[0];
      const { embed, menu } = buildHelpPage(sectionKey);
      await interaction.update({ embeds: [embed], components: [menu] });
    }
  },
};
