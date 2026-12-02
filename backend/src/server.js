import { assertValidEnv, env } from './config/env.js';
import { createApp } from './app.js';

assertValidEnv(env);

const app = createApp();

app.listen(env.port, () => {
  console.log(`N.E.W.S backend listening on port ${env.port} (${env.nodeEnv})`);
});
