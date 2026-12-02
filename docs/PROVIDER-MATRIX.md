# Provider and Integration Matrix

This document distinguishes implemented code from verified third-party service behaviour. Provider names and URLs are configuration/integration references, not guarantees of availability or permission to redistribute content.

| Provider / module | Current code status | Release requirement |
|---|---|---|
| TMDB | Server-side API proxy exists | Buyer supplies own key; validate terms and attribution |
| DavidCyril | Server route and native discovery adapter exist | Test direct-file response, headers, redirects and rights |
| Cinverse | Candidate only | Do not advertise as integrated until documented API, mapping and tests exist |
| APIShort / ShortMax | Server-side ShortMax popular/new/hot/category/search/detail/episodes proxy with web and native discovery UIs | Buyer API key and real response validation required; documented ShortMax endpoints do not list a dedicated playback endpoint |
| Live TV | HLS playback path exists | Buyer supplies licensed channel URLs and tests each one |
| External embed servers | URL builders exist in web/native code | Test individually; external service can change without notice |
| Browser downloads | Local queue/link list only | Not a native background download manager |
| Native downloads | Background transfer engine exists | Real-device acceptance tests required |

## Rules

- Do not place private API keys in client-side code or commit them to Git.
- Do not treat an observed network host as a documented API.
- Do not scrape, bypass access controls, or download content without authorization.
- Do not describe a source as direct until content-type/attachment checks or a real transfer confirms it.
- Record the date and environment for each successful provider test.
