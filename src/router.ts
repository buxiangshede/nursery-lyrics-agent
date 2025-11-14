import { RuntimeContext } from '@mastra/core/runtime-context';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { mastra } from './mastra/mastra';
import { lyricsSchema, type LyricsPayload } from './schema';
import type { EnvBindings } from './types';
import { appConfig } from './config';

const LYRICS_AGENT_ID = 'nursery-lyrics-agent';

const requestSchema = z.object({
  prompt: z
    .string({ required_error: 'prompt 是必须的' })
    .min(4, '请至少输入 4 个字符')
    .max(160, '文案不要超过 160 个字符'),
});

const resolveEnvBindings = (bindings?: Partial<EnvBindings>): EnvBindings => {
  const OPENAI_API_KEY = bindings?.OPENAI_API_KEY ?? appConfig.openAIApiKey ?? '';
  const APP_NAME = bindings?.APP_NAME ?? 'nursery-lyrics-agent';

  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY 未配置，无法访问 OpenAI 接口');
  }

  return { OPENAI_API_KEY, APP_NAME };
};

const resolveAllowedOrigin = (requestOrigin?: string) => {
  const origins = appConfig.allowedOrigins;
  const allowCredentials = appConfig.corsAllowCredentials;

  if (!origins.length) {
    return '*';
  }

  if (!requestOrigin) {
    if (origins.includes('*') && !allowCredentials) {
      return '*';
    }

    return origins[0] ?? null;
  }

  if (origins.includes('*')) {
    return allowCredentials ? requestOrigin : '*';
  }

  return origins.includes(requestOrigin) ? requestOrigin : null;
};

export const createApp = () => {
  const app = new Hono<{ Bindings: Partial<EnvBindings> }>();

  app.use(
    '*',
    cors({
      origin: (origin) => resolveAllowedOrigin(origin),
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'Accept'],
      maxAge: 60 * 60, // 1 hour
      credentials: appConfig.corsAllowCredentials,
    }),
  );

  app.get('/health', (c) => {
    const env = resolveEnvBindings(c.env);
    return c.json({ status: 'ok', app: env.APP_NAME });
  });

  app.post('/api/lyrics', async (c) => {
    let body: unknown;

    console.log('Received request to /api/lyrics');
    try {
      body = await c.req.json();
    } catch (error) {
      return c.json({ error: '请求体必须是 JSON' }, 400);
    }

    console.log('Received request body:', body);

    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? '参数错误' }, 422);
    }

    let env: EnvBindings;
    try {
      env = resolveEnvBindings(c.env);
    } catch (error) {
      console.error('环境变量缺失', error);
      return c.json({ error: '服务配置缺失，请联系管理员' }, 500);
    }

    try {
      const agent = mastra.getAgent(LYRICS_AGENT_ID);
      const runtimeContext = new RuntimeContext<{ env: EnvBindings }>();
      runtimeContext.set('env', env);
      console.log('Starting agent generation with prompt:', parsed.data.prompt, 'env--', env);
      const execution = await agent.generate(parsed.data.prompt, { runtimeContext });
      const completed = (await execution.text).trim();
      console.log('Agent completed output:', completed);
      const parsedResult = lyricsSchema.safeParse(JSON.parse(completed));

      // console.log('Agent completed output:', completed);
      if (!parsedResult.success) {
        console.warn('Agent 输出格式不合法', parsedResult.error);
        return c.json({ error: '生成结果格式异常，请稍后重试' }, 502);
      }

      const payload: LyricsPayload = parsedResult.data;

      return c.json(payload);
    } catch (error) {
      console.error('Agent 生成失败', error);
      return c.json({ error: '生成儿歌失败，请稍后重试' }, 500);
    }
  });

  return app;
};
