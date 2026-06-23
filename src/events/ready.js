import { scheduleNextSpawn } from '../services/spawn.js';

export default {
  name: 'clientReady',
  once: true,
  execute(client) {
    console.log(`Bot online como ${client.user.tag}`);
    scheduleNextSpawn(client);
  },
};
