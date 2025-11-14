import { serve } from '@hono/node-server';
import { createApp } from './router';
import type { EnvBindings } from './types';

declare global {
  interface ImportMeta {
    readonly main?: boolean;
  }
}

const app = createApp();

const workerExport = {
  fetch: (request: Request, env: EnvBindings, ctx: ExecutionContext) => app.fetch(request, env, ctx),
};

const createLocalExecutionContext = (): ExecutionContext<EnvBindings> => ({
  waitUntil: (promise: Promise<unknown>) => {
    promise.catch((error) => console.error('waitUntil promise rejected', error));
  },
  passThroughOnException() {
    // no-op for Node runtime
  },
  props: {} as EnvBindings,
});

const runLocalServer = () => {
  const port = Number(process.env.PORT ?? 8787);
  const envBindings: EnvBindings = {
    OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
    APP_NAME: process.env.APP_NAME ?? 'nursery-lyrics-agent',
  };

  // if (!envBindings.OPENAI_API_KEY) {
  //   console.error('OPENAI_API_KEY 未设置，本地模式无法调用 OpenAI');
  //   process.exit(1);
  // }

  const ctx = createLocalExecutionContext();

  serve({
    port,
    fetch: (request) => workerExport.fetch(request, envBindings, ctx),
  });

  console.log(`Local server listening on http://127.0.0.1:${port}`);
};

if (import.meta.main) {
  runLocalServer();
}

export default workerExport;
