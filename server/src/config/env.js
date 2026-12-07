require('dotenv/config');

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const env = {
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL: requireEnv('DATABASE_URL'),
  JWT_SECRET: requireEnv('JWT_SECRET'),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  REDIS_URL: process.env.REDIS_URL ? process.env.REDIS_URL.trim() : '',
  RESEND_API_KEY: process.env.RESEND_API_KEY ? process.env.RESEND_API_KEY.trim() : '',
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL
    ? process.env.RESEND_FROM_EMAIL.trim()
    : '',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase(),
  AI_API_KEY: process.env.AI_API_KEY ? process.env.AI_API_KEY.trim() : '',
  AI_MODEL: process.env.AI_MODEL || ((process.env.AI_PROVIDER || 'gemini').trim().toLowerCase() === 'groq' ? 'qwen/qwen3.8-27b' : 'gemini-3.5-flash-lite'),
};

if (Boolean(env.UPSTASH_REDIS_REST_URL) !== Boolean(env.UPSTASH_REDIS_REST_TOKEN)) {
  throw new Error(
    'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must both be set to enable Redis.',
  );
}

module.exports = env;

