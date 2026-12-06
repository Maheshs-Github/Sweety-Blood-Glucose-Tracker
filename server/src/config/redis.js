const { Redis } = require('@upstash/redis');
const env = require('./env');

const isTest = process.env.NODE_ENV === 'test';

const redis =
  !isTest && env.UPSTASH_REDIS_REST_URL
    ? new Redis({
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

module.exports = redis;
