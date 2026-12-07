# Upstash Redis (backend)

## AI Helper

The optional AI Helper answers short glucose, diabetes, food, and lifestyle questions and can summarize report aggregates. It sends only counts, glucose summary values, target counts, and the slot with the highest average to the model; it never sends a user's name or email. Without `AI_API_KEY`, the app remains usable and insight requests fall back to a rule-based summary.

For the default provider, create a free API key in [Google AI Studio](https://aistudio.google.com/app/apikey). Set `AI_PROVIDER=gemini`, `AI_API_KEY`, and `AI_MODEL=gemini-3.5-flash-lite` in `server/.env`. The alternative is `AI_PROVIDER=groq`, a Groq API key, and `AI_MODEL=qwen/qwen3.8-27b` (also the Groq default). Keep keys only in the server environment. Free tiers have changing request and token limits, so availability can pause when a provider's quota is reached; the app shows a fallback for report insights.

The helper provides general education, not medical advice. It does not diagnose or give medicine, insulin, dose, or treatment-change instructions; those questions should go to a doctor. General range assumptions (fasting 80–130 mg/dl, after meals below 180 mg/dl) are not personalized. Very low/high readings surface an emergency reminder. AI requests are limited to 10 per user per minute, and provider calls time out after 15 seconds.

## Notes

- Reference glucose ranges are general assumptions: fasting about 80–130 mg/dl and after-meal below about 180 mg/dl. They are not personalized medical targets.

The server can connect to Upstash Redis over its REST API for caching and rate limiting. Create a Redis database in the [Upstash Console](https://console.upstash.com/), then copy its **HTTPS REST URL** and **REST token** from the database details. Add both to `server/.env`:

```env
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
```

Keep the token in the backend environment only; do not put it in the client app or commit it. Both values are required together. Redis remains optional when neither is set. After starting the server, check `http://localhost:5000/api/health/redis`: `200 {"status":"ok"}` means the connection works; `503` means the credentials are missing or Redis could not be reached. The existing `/api/health` checks only that the API is running.

## Daily reminder emails

The BullMQ reminder worker sends daily reading reminders through Resend using a React email component. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `server/.env`; the sender address must be permitted by your Resend account (verify your sending domain for normal delivery).

BullMQ can use Upstash too, but it connects through Redis TCP/TLS rather than the REST API. Set `REDIS_URL` using the Redis connection URL shown in the Upstash database details, typically in the form `rediss://default:<password>@<endpoint>:6379`. The REST URL and token above remain for the app's cache and rate limiter; they do not provide this TCP connection string.
