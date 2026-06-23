import { SlashCommandBuilder } from 'discord.js';
import { spawnCard } from '../services/spawn.js';

const ADMIN_IDS = process.env.ADMIN_IDS?.split(',') ?? [];

export default {
  data: new SlashCommandBuilder()
    .setName('spawn')
    .setDescription('Força o spawn de uma carta (admin only)'),

  async execute(interaction) {
    if (!ADMIN_IDS.includes(interaction.user.id)) {
      return interaction.reply({ content: 'Você não tem permissão para usar esse comando.', flags: 64 });
    }

    await interaction.reply({ content: 'Spawnando...', flags: 64 });
    await spawnCard(interaction.client);
  },
};
