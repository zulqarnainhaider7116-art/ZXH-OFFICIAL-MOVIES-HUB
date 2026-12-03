# XURVYNA Sales Demo — Capture Guide

This guide is a production checklist for creating real screenshots and a short demonstration video. Do not use mock UI, fabricated playback footage, fake download progress or screenshots from an unverified build.

## Before recording

- Use the approved XURVYNA web deployment and a successfully built APK from the release branch.
- Record the exact web commit, APK workflow run, device model, Android version and date.
- Configure buyer-safe/test API credentials. Never show API keys, tokens, personal accounts or private dashboards.
- Use only media and streams that are authorized for demonstration.
- If a module/provider fails, show its actual state and document the limitation; do not edit the recording to imply it worked.

## Screenshot shot list

1. Web home screen at desktop width.
2. Web home screen at 390px mobile width.
3. Movies catalogue and search results.
4. Series details with season/episode navigation.
5. Live TV screen using an authorized working HLS test source.
6. Short Drama discovery and episode list with a buyer-owned APIShort key.
7. Native Android home screen after a clean cold launch.
8. Native downloads screen showing real device state only.
9. Native permissions screen showing the user's permission controls.
10. Native player playing an authorized test asset, if playback passes.

Keep the browser address bar/device status visible in at least one proof image so the environment can be identified. Redact secrets and personal information.

## Suggested 90-second video sequence

- 0–8s: XURVYNA name, ZXH OFFICIAL credit and product positioning.
- 8–25s: Web home, Movies, search and title details.
- 25–38s: Series seasons and episode selection.
- 38–50s: Live TV workflow with an authorized test stream, only if verified.
- 50–62s: Short Drama catalogue and episode listing, only with a working buyer-owned API key.
- 62–76s: Native Android app launch, navigation and downloads UI.
- 76–86s: Explain non-exclusive source licence, buyer-owned hosting/API/content costs and one-time handover.
- 86–90s: Contact ZXH OFFICIAL.

## Evidence record

- Web URL:
- Web commit:
- APK workflow run and artifact:
- Device model / Android version:
- Test date:
- Modules actually demonstrated:
- Failed or skipped modules:
- Permission prompts observed:
- Provider/API configuration used (never include secret values):
- Screenshot/video file locations:

**Important:** This document is a recording plan, not a claim that screenshots or a video have already been captured. Mark a module as demonstrated only after recording it on the real deployment/device.
