# XURVYNA Native Architecture

## Update ownership

- `app/navigation`: route registration and navigation transitions only.
- `app/providers`: app-wide theme and query-cache providers.
- `features/<feature>/screens`: feature screens and route-level UI.
- `features/<feature>/components`: UI owned by one feature.
- `features/<feature>/hooks`: feature state and lifecycle logic.
- `features/<feature>/services`: feature-specific operations.
- `players/<player>`: playback UI and player lifecycle for one media type.
- `services/api/tmdb`: TMDB catalog API client and types.
- `services/api/shortDrama`: short-drama data adapters and normalizers.
- `services/api/liveTV`: live-TV directory requests.
- `shared/components`: reusable UI primitives only.
- `shared/hooks`: reusable hooks used by multiple features.
- `shared/storage`: storage keys and persistence helpers.
- `shared/permissions`: Android permission helpers and permission UI.
- `shared/theme`: shared palette and style tokens.
- `data`: static collection, category, and server configuration.

## Change rules

1. Keep screen-specific state and UI inside its feature.
2. Keep API requests inside `services/api` or a feature service; do not duplicate endpoints in screens.
3. Keep player logic inside `players`; screens should navigate to a player route.
4. Keep persistent keys in `shared/storage`; do not introduce ad-hoc AsyncStorage keys.
5. Shared UI belongs in `shared/components` only when at least two features use it.
6. Preserve existing route names, storage keys, API paths, permissions, and visible UI unless a task explicitly changes them.
7. Validate with `npm run typecheck` from `native/` before merging this branch into production.
8. Keep production `main` untouched until the refactor branch passes validation and is reviewed.

## Typecheck

Run `npm install` then `npm run typecheck` in this directory.
