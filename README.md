# dc-yugioh

Bot do Discord para colecionar cartas de Yu-Gi-Oh!. Cartas aparecem automaticamente no servidor em intervalos aleatórios — seja rápido para coletar antes dos seus amigos!

## Funcionalidades

- Spawn automático com intervalo aleatório (20–60 min)
- **Cartas dos Deuses** (Slifer, Obelisco, Ra, Exodia) com 3% de chance e despawn de 5 minutos
- **Cartas holo** com chance de 1/500 — exibe arte alternativa quando disponível
- Embeds coloridos pelo tipo da carta (Efeito, Fusão, Sincronia, XYZ, Feitiço, Armadilha...)
- ATK/DEF, Level/Rank/Link exibidos no spawn
- Notificação de cargo para spawns especiais (divina/holo)
- Despawn automático com edição do embed
- Anti-race condition na coleta (transação atômica no banco)

## Comandos

| Comando | Descrição |
|---|---|
| `/coletar` | Coleta a carta que está no campo |
| `/colecao` | Veja seu deck (ou de outro jogador) com paginação |
| `/perfil` | Card com ranking, stats e carta favorita |
| `/favoritar <carta>` | Define sua carta favorita |
| `/ranking` | Top 10 duelistas do servidor |
| `/trocar @usuario <minha> <deles>` | Propõe uma troca real entre dois jogadores |
| `/help` | Guia interativo para novos jogadores |
| `/spawn` | Força um spawn (admin only) |

## Stack

- **Node.js** + **discord.js v14**
- **PostgreSQL** (via `pg`)
- **YGOPRODeck API** — dados e imagens das cartas

## Configuração

### 1. Pré-requisitos

- Node.js 18+
- PostgreSQL
- Bot criado no [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Instalação

```bash
git clone <repo>
cd dc-yugioh
npm install
```

### 3. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```env
DISCORD_TOKEN=        # Token do bot
DISCORD_CLIENT_ID=    # ID da aplicação
DISCORD_GUILD_ID=     # ID do servidor
DATABASE_URL=         # postgresql://localhost/dc_yugioh
SPAWN_CHANNEL_ID=     # Canal onde as cartas vão aparecer
ADMIN_IDS=            # IDs separados por vírgula (para /spawn)
NOTIFY_ROLE_ID=       # Cargo mencionado em spawns especiais
```

### 4. Banco de dados

```bash
createdb dc_yugioh
```

O schema é aplicado automaticamente na inicialização do bot.

### 5. Registrar slash commands

```bash
npm run deploy
```

### 6. Iniciar

```bash
npm start
```

## Convidar o bot

No Discord Developer Portal, vá em **OAuth2 → URL Generator** e selecione os scopes:
- `bot`
- `applications.commands`

Permissões necessárias:
- Send Messages
- Embed Links
- Read Message History
