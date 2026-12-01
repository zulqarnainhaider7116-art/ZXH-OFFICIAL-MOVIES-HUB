# XURVYNA Download Source Registry

The native app uses a source-discovery layer that is separate from the playback-server list in `native/App.tsx`.

## Current runtime path

1. The player requests metadata from the existing server-side DavidCyril route.
2. The discovery layer normalizes the returned `download`, `downloads`, and `sources` entries.
3. Only HTTPS URLs that identify a media file (known media extension or explicit direct-file flag) are accepted.
4. Extensionless URLs receive a best-effort HEAD check and must return video content, octet-stream, or an attachment disposition.
5. The selected direct URL is handed to the existing native background downloader. The queue remains capped at three simultaneous downloads.

A webpage, embed URL, magnet URI, or streaming-server URL is not accepted as a direct HTTP file.

## Registry status

| Provider | Type | Status | Integration requirement |
|---|---|---|---|
| DavidCyril | Metadata API | Integrated | Existing server-side route; direct-file validation is applied |
| Cinverse | Metadata/download API | Candidate | Server-side API key plus verified search/detail-to-subject mapping |
| 111477 | Direct media host | Manual only | Direct URL supplied by an authorized source; no search API verified |
| MODPRO | Episode link aggregator | Candidate | Authorized endpoint and response contract |
| BBUpload | File host | Candidate | Authorized direct-link resolution contract |
| HubCloud | File host | Candidate | Authorized direct-link resolution contract |
| DriveSeed | File host | Candidate | Verified public API and permitted link-resolution flow |
| Moviesdrive | Link aggregator | Candidate | Authorized endpoint and response contract |
| Moviesmod | Link aggregator | Candidate | Authorized endpoint and response contract |
| 4KHDHub | Link aggregator | Candidate | Authorized endpoint and response contract |
| Katmovies | Link aggregator | Candidate | Authorized endpoint and response contract |
| GoFILE | File host | Candidate | Official integration contract |
| Premium HM | Link aggregator | Candidate | Authorized endpoint and response contract |
| 4K Server | Link aggregator | Candidate | Authorized endpoint and response contract |
| Torrentio / Comet / StremThru Torz | Torrent discovery | Not integrated | Separate torrent engine; never pass magnet links to the HTTP downloader |

## Important

The host list is a discovery registry, not proof that every host exposes a supported API. Unknown endpoints are deliberately not scraped or guessed. Add a provider adapter only after its owner documentation or an authorized request/response capture establishes the endpoint, parameters, authentication model, and response schema. Keep API credentials server-side in environment variables; never put keys in the APK.

The player integration currently uses the DavidCyril route as the only active discovery adapter. The source-selection helper can validate and select among multiple direct candidates when a connected provider returns them. Automatic retry after a native transfer has already started failing still requires a verified provider to return alternate direct URLs and a tested native task-restart implementation.
