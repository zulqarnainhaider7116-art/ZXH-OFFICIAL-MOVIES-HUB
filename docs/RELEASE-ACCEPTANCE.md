# XURVYNA Release Acceptance Checklist

Use this checklist for every buyer-facing release. Mark a test **PASS** only after the action has been performed on the target deployment/device. A successful Vercel deployment alone is not a functional test.

## Web release
- [ ] Production and preview URLs load over HTTPS.
- [ ] No blocking browser-console errors on home, search, details and player.
- [ ] TMDB key is server-side only; missing/invalid key produces a safe error.
- [ ] Movies catalogue, search, detail and recommendations load.
- [ ] Series seasons and episodes load.
- [ ] Each advertised playback provider is tested with an authorized sample title.
- [ ] Live TV HLS sample plays and recovers from a failed source.
- [ ] Responsive layout checked at 360px, 390px, tablet and desktop widths.
- [ ] Keyboard focus, labels and visible error states reviewed.
- [ ] No secret values appear in browser bundles, logs or repository history.

## Android release
- [ ] GitHub Actions release build succeeds and APK artifact exists.
- [ ] APK installs on a physical Android device.
- [ ] Cold launch, app resume and hardware back work.
- [ ] Movies, series, search, details and player navigation work.
- [ ] Live TV playback works with a permitted test stream.
- [ ] Download source discovery returns a verified direct HTTPS media URL.
- [ ] Download start, progress, pause, resume, cancel, retry and delete are tested.
- [ ] Background download and notification behaviour are tested on the target OEM.
- [ ] Completed file plays offline after force-close/relaunch.
- [ ] Deleting a saved file removes the actual local file.
- [ ] Low-storage and network interruption cases are checked.

## Handover
- [ ] Buyer environment variables and provider accounts are configured by buyer.
- [ ] All third-party licences and content permissions are reviewed.
- [ ] Provider matrix reflects observed test results and date.
- [ ] Known limitations are disclosed.
- [ ] Non-exclusive licence and one-time handover scope are signed.
- [ ] Source archive/repository access and deployment guide are delivered.

## Release record
- Release commit:
- Web preview URL:
- Production URL:
- Android APK artifact:
- Android device/model and OS:
- Test date:
- Tester:
- Failed tests / known limitations:
