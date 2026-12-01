# XURVYNA Short Drama setup

The Short Drama section uses Syln's unified API through the server-only Next.js route at /api/shortdrama.

## Configure the API token

1. Create a free Syln account at https://syln.dev/.
2. Create an API token in the account panel. The token is shown only once.
3. In Vercel, open the XURVYNA project → Settings → Environment Variables.
4. Add SYLN_TOKEN with the token value for Production (and Preview if needed).
5. Redeploy after saving the variable.

Never use a NEXT_PUBLIC_ prefix for this token and never commit the real token to GitHub.

## Free Lite plan

The currently documented Lite plan is free, includes all listed platforms and unlimited bandwidth, and is limited to 60 playback-URL issues per hour per key and up to 480p. Browse calls also consume a smaller share of that hourly allowance. The API returns short-lived signed playback URLs (currently 300 seconds); the app requests them only when an episode is played.

## Important IP allowlist requirement

Syln documents that Lite tokens must be restricted to exactly one allowed IP address. The token must therefore allow the actual outbound IP used by the deployed server. Vercel serverless outbound addresses may not be static on every plan/configuration; verify the project's outbound-IP arrangement before relying on the integration. If the deployed function's IP changes, update the token allowlist or use a hosting setup with a stable outbound IP. Do not work around this by exposing the token in browser code.

## Routes used

- GET /v1/platforms
- GET /v1/catalog?content_type=short_drama&has_media=true
- GET /v1/search?content_type=short_drama&has_media=true&q=...
- GET /v1/titles/{platform}:{id}
- GET /v1/titles/{platform}:{id}/episodes
- GET /v1/titles/{platform}:{id}/play/{episode}

Playback links are temporary and are not stored. Episode rows without available resolutions are shown as unavailable.
