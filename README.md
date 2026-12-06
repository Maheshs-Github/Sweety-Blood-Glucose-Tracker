# Upstash Redis (backend)

The server can connect to Upstash Redis over its REST API. Create a Redis database in the [Upstash Console](https://console.upstash.com/), then copy its **HTTPS REST URL** and **REST token** from the database details. Add both to `server/.env`:

```env
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
```

Keep the token in the backend environment only; do not put it in the client app or commit it. Both values are required together. Redis remains optional when neither is set. After starting the server, check `http://localhost:5000/api/health/redis`: `200 {"status":"ok"}` means the connection works; `503` means the credentials are missing or Redis could not be reached. The existing `/api/health` checks only that the API is running.
