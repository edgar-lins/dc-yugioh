import 'dotenv/config';
import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.commands = new Collection();

for (const file of readdirSync(join(__dirname, 'commands')).filter(f => f.endsWith('.js'))) {
  const command = await import(join(__dirname, 'commands', file));
  client.commands.set(command.default.data.name, command.default);
}

for (const file of readdirSync(join(__dirname, 'events')).filter(f => f.endsWith('.js'))) {
  const event = await import(join(__dirname, 'events', file));
  const handler = (...args) => event.default.execute(...args, client);
  event.default.once
    ? client.once(event.default.name, handler)
    : client.on(event.default.name, handler);
}

await initDb();
await client.login(process.env.DISCORD_TOKEN);
