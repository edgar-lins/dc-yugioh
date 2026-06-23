import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';

const SECTIONS = {
  intro: {
    label: '🎮 Introdução',
    embed: () =>
      new EmbedBuilder()
        .setTitle('🎮 Bem-vindo ao YuGiBot!')
        .setDescription(
          'Este bot traz cartas de Yu-Gi-Oh! para o seu servidor! Cartas aparecem aleatoriamente e você precisa ser o mais rápido para coletá-las.\n\n' +
          'Monte seu deck, encontre holos raríssimas, troque com amigos e dispute o ranking do servidor!'
        )
        .addFields(
          { name: '⏱️ Quando aparecem?', value: 'Uma carta aparece a cada **20 a 60 minutos** de forma aleatória. Fique de olho no canal!' },
          { name: '⌛ Por quanto tempo?', value: 'Cada carta fica disponível por **15 minutos**. Se ninguém coletar, ela desaparece!' },
          { name: '🗺️ Por onde começar?', value: 'Use o menu abaixo para navegar pelas seções e aprender tudo sobre o bot.' }
        )
        .setColor(0x8b0000)
        .setFooter({ text: 'Use o menu abaixo para navegar • YuGiBot' }),
  },

  coletar: {
    label: '🎯 Como coletar',
    embed: () =>
      new EmbedBuilder()
        .setTitle('🎯 Como coletar cartas')
        .setDescription('Coletar é simples, mas requer atenção e velocidade!')
        .addFields(
          {
            name: '1️⃣ Fique de olho no canal',
            value: 'Quando uma carta aparecer, o bot vai postar um embed com a imagem dela.',
          },
          {
            name: '2️⃣ Use /coletar',
            value: 'Digite `/coletar` o mais rápido que puder! O primeiro a usar o comando leva a carta.',
          },
          {
            name: '3️⃣ Só um vence',
            value: 'Apenas o primeiro jogador consegue coletar. Se chegar tarde, a carta já foi para outro deck!',
          },
          {
            name: '⚠️ Cuidado com o tempo!',
            value: 'Cartas normais ficam por **15 minutos**. Cartas dos Deuses são mais urgentes — desaparecem em apenas **5 minutos**!',
          },
          {
            name: '🔔 Notificações',
            value: 'Quando uma **Carta dos Deuses** ou **carta holo** aparecer, o bot vai mencionar um cargo especial. Garanta que você tem esse cargo para não perder nada!',
          },
          {
            name: '💡 Dica',
            value: 'Ative as notificações do canal de cartas para não perder nenhum spawn!',
          }
        )
        .setColor(0x3ddc84)
        .setFooter({ text: 'Use o menu abaixo para navegar • YuGiBot' }),
  },

  colecao: {
    label: '📦 Seu deck',
    embed: () =>
      new EmbedBuilder()
        .setTitle('📦 Gerenciando seu deck')
        .setDescription('Veja, organize e exiba suas cartas coletadas!')
        .addFields(
          {
            name: '📖 /colecao',
            value: 'Veja todas as suas cartas em ordem alfabética. Use os botões **← Anterior** e **Próximo →** para navegar.\n`/colecao` → seu deck\n`/colecao @usuario` → deck de outra pessoa',
          },
          {
            name: '🪪 /perfil',
            value: 'Veja seu card de duelista com ranking, total coletado, holos, primeira carta, mais coletada e favorita.\n`/perfil` → seu perfil\n`/perfil @usuario` → perfil de outra pessoa',
          },
          {
            name: '⭐ /favoritar',
            value: 'Defina uma carta do seu deck como favorita. Ela vai aparecer em destaque no seu `/perfil`!\n`/favoritar Dark Magician`',
          },
          {
            name: '🏆 /ranking',
            value: 'Veja os 10 maiores duelistas do servidor, ordenados por número de cartas únicas.',
          }
        )
        .setColor(0x3b82f6)
        .setFooter({ text: 'Use o menu abaixo para navegar • YuGiBot' }),
  },

  trocas: {
    label: '🤝 Trocas',
    embed: () =>
      new EmbedBuilder()
        .setTitle('🤝 Sistema de Trocas')
        .setDescription('Troque cartas com seus amigos do servidor!')
        .addFields(
          {
            name: '📤 Como propor',
            value: 'Use `/trocar @usuario minha-carta:X carta-deles:Y` para propor uma troca.\nExemplo: `/trocar @Yugi minha-carta:Blue-Eyes carta-deles:Dark Magician`',
          },
          {
            name: '📥 Como aceitar ou recusar',
            value: 'O bot valida que os dois têm as cartas e posta um embed mostrando a troca. Só o destinatário pode clicar em **Aceitar** ou **Recusar**.',
          },
          {
            name: '🔄 É uma troca de verdade',
            value: 'Ao aceitar, as duas cartas trocam de dono ao mesmo tempo!',
          },
          {
            name: '⏳ Prazo',
            value: 'A proposta expira em **5 minutos** se não for respondida. Nada muda nos decks.',
          },
          {
            name: '💡 Dica',
            value: 'Use o `/colecao` para ver quais cartas você tem duplicadas antes de propor uma troca.',
          }
        )
        .setColor(0xf59e0b)
        .setFooter({ text: 'Use o menu abaixo para navegar • YuGiBot' }),
  },

  segredos: {
    label: '✨ Raridades',
    embed: () =>
      new EmbedBuilder()
        .setTitle('✨ Raridades & Segredos')
        .setDescription('Nem toda carta é igual. Fique atento!')
        .addFields(
          {
            name: '⚡ Cartas dos Deuses',
            value: 'Slifer, Obelisco, Ra e as peças de Exodia têm **3% de chance** de aparecer. Embed **dourado** e título especial. Atenção: desaparecem em **5 minutos**!',
          },
          {
            name: '🌈 Carta Holo',
            value: 'Versões holográficas raríssimas. Chance de **1 em 500**. Embed **dourado** e título especial. Cartas com arte alternativa mostram a arte rara!',
          },
          {
            name: '🌟 Divina Holo',
            value: 'Uma Carta dos Deuses em versão holo. A combinação mais rara de todas. Quase impossível de ver!',
          },
          {
            name: '📸 Como identificar no /colecao',
            value: 'Holos aparecem com 🌈 ao lado do nome no seu deck.',
          },
          {
            name: '🏅 Dica de duelista',
            value: 'Pegue o cargo de notificação do servidor para ser avisado quando Cartas dos Deuses e holos aparecerem!',
          }
        )
        .setColor(0xffd700)
        .setFooter({ text: 'Use o menu abaixo para navegar • YuGiBot' }),
  },
};

function buildMenu(currentKey) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('help:menu')
      .setPlaceholder('Escolha uma seção...')
      .addOptions(
        Object.entries(SECTIONS).map(([key, section]) => ({
          label: section.label,
          value: key,
          default: key === currentKey,
        }))
      )
  );
}

export function buildHelpPage(sectionKey) {
  const section = SECTIONS[sectionKey] ?? SECTIONS.intro;
  return { embed: section.embed(), menu: buildMenu(sectionKey) };
}

export default {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Aprenda a jogar com o YuGiBot!'),

  async execute(interaction) {
    const { embed, menu } = buildHelpPage('intro');
    await interaction.reply({ embeds: [embed], components: [menu] });
  },
};
