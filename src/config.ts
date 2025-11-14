import { config as loadEnv } from 'dotenv'

loadEnv()

const numberFromEnv = (value: string | undefined, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const parseAllowedOrigins = (value: string | undefined) => {
  if (!value?.trim()) {
    return ['*']
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export const appConfig = {
  // port: numberFromEnv(process.env.PORT, 8787),
  openAIApiKey: process.env.OPENAI_API_KEY ?? '',
  allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
  corsAllowCredentials: process.env.CORS_ALLOW_CREDENTIALS === 'true',
  // allowMockData: process.env.ALLOW_MOCK_DATA === 'true',
  // logLevel: process.env.LOG_LEVEL ?? 'info',
}

if (!appConfig.openAIApiKey) {
  console.warn('[config] OPENAI_API_KEY 未配置，Mastra 将无法连通 GPT-4o-mini')
}

if (appConfig.corsAllowCredentials && appConfig.allowedOrigins.includes('*')) {
  console.warn('[config] CORS 允许携带凭证时最好配置具体的 ALLOWED_ORIGINS')
}
