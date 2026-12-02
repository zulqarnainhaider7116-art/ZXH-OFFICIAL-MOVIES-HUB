# XURVYNA Short Drama — APIShort

The Short Drama screen is wired to the APIShort ShortMax API through a server-side Next.js route. The API key is never sent to the browser.

## Configure

1. Sign in to https://apishort.com/dashboard.
2. Regenerate any key that has been exposed.
3. Add a new key to Vercel Project Settings → Environment Variables:
   - Name: `APISHORT_API_KEY`
   - Value: your private APIShort key
   - Environments: Preview and Production as required
4. Redeploy the relevant environment.

Never paste the key into GitHub, frontend code, chat, screenshots or public logs.

## Implemented ShortMax endpoints

- `GET /api/shortdrama?op=languages`
- `GET /api/shortdrama?op=popular&page=1&lang=en`
- `GET /api/shortdrama?op=new&page=1&lang=en`
- `GET /api/shortdrama?op=hot&page=1&lang=en`
- `GET /api/shortdrama?op=category&category=1&page=1&pageSize=24&lang=en`
- `GET /api/shortdrama?op=search&q=love&lang=en`
- `GET /api/shortdrama?op=detail&id=847688&lang=en`
- `GET /api/shortdrama?op=episodes&id=847688&lang=en`

The proxy allows only the documented ShortMax operations, validates numeric IDs, applies request timeouts, caches catalogue data briefly and keeps the API key server-side.

## Playback limitation

The documented ShortMax endpoint list includes languages, popular, new, hot, category, search, detail and all-episodes endpoints. It does not list a dedicated playback endpoint. The UI only attempts playback if an episode response itself contains a valid HTTPS media URL. Otherwise it displays an explicit metadata-only message rather than a broken play control.

## Free tier and operational limits

APIShort's published guide states a Free tier of 100 requests per day across its platforms/endpoints. This limit and plan terms can change. The buyer must own and maintain their own APIShort account/key and choose a paid plan if their usage requires it.

## Test after configuring the key

1. Open `/api/shortdrama?op=popular&page=1&lang=en`.
2. Confirm a 200 response and inspect the JSON shape.
3. Open the Short Drama section and verify cards, images and search.
4. Open a drama and verify detail and episode lists.
5. Verify playback only if an actual direct media URL is returned.
