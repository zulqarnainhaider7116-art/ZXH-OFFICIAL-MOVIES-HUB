# XURVYNA Buyer Handover

## Before delivery
- Confirm the buyer's selected package against [SALES-PACKAGES.md](SALES-PACKAGES.md); package prices are indicative until written agreement.
- Review [DEMO-RECORDING-GUIDE.md](DEMO-RECORDING-GUIDE.md) and provide only real, verified screenshots/video as evidence.
- Confirm selected non-exclusive package and licence terms.
- Confirm buyer has their own hosting/Vercel account and domain.
- Confirm buyer has their own TMDB and optional provider API credentials.
- Review provider/content rights and third-party terms.
- Run the release acceptance checklist and attach evidence.

## Web deployment
1. Buyer receives repository access or agreed source archive.
2. Buyer imports the project into their own Git provider/Vercel account.
3. Buyer configures environment variables from `.env.example`.
4. Buyer deploys a preview and tests it.
5. Buyer promotes the verified deployment to their own production domain.

## Android build
1. Buyer opens GitHub Actions.
2. Runs the canonical native APK workflow.
3. Downloads the APK artifact.
4. Signs the production APK with their own release keystore if distributing outside internal testing.
5. Tests installation and playback on target devices.

## Credentials and security
- Never hand over the seller's personal API keys, hosting account, signing keys or passwords.
- Buyer creates and owns their credentials.
- Rotate any credential that was exposed during development.
- Keep private keys in hosting secrets, not source code.

## Post-handover
The default arrangement is one-time delivery only. Support, maintenance, hosting, API costs and future updates are excluded unless separately agreed in writing.
