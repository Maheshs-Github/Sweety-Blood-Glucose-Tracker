# Upstash Redis (backend)

The server can connect to Upstash Redis over its REST API for caching and rate limiting. Create a Redis database in the [Upstash Console](https://console.upstash.com/), then copy its **HTTPS REST URL** and **REST token** from the database details. Add both to `server/.env`:

```env
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
```

Keep the token in the backend environment only; do not put it in the client app or commit it. Both values are required together. Redis remains optional when neither is set. After starting the server, check `http://localhost:5000/api/health/redis`: `200 {"status":"ok"}` means the connection works; `503` means the credentials are missing or Redis could not be reached. The existing `/api/health` checks only that the API is running.

## Daily reminder emails

The BullMQ reminder worker sends daily reading reminders through Resend using a React email component. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `server/.env`; the sender address must be permitted by your Resend account (verify your sending domain for normal delivery).

BullMQ can use Upstash too, but it connects through Redis TCP/TLS rather than the REST API. Set `REDIS_URL` using the Redis connection URL shown in the Upstash database details, typically in the form `rediss://default:<password>@<endpoint>:6379`. The REST URL and token above remain for the app's cache and rate limiter; they do not provide this TCP connection string.
