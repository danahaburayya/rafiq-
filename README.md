# Rafiq — Figma-aligned mobile app source

This package is based on `Rafiq_BZU_Student_Companion_v1.2.0 (2).zip` and keeps its existing academic planner, wellbeing check-in, Discover, My Space, notifications, local persistence, and tests.

## Run on Windows with FNM

Open PowerShell in this project directory:

```powershell
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
fnm use 26
npm.cmd install
npx.cmd expo start -c
```

Use Expo Go to scan the QR code. Keep the Metro terminal open while testing.

## Included in this update

- New splash and three-step onboarding flow based on the supplied Figma storyboard.
- Login, create-account, forgot-password, and reset-confirmation screens.
- Local preview entry so the app can be explored without a configured authentication backend.
- A working local chat interface and conversation-options menu.
- Existing app features and original mascot/logo/icon assets retained.
- Existing planner and BZU configuration tests retained.

## Important implementation notes

- Login, signup, Google sign-in, and password reset are visual/local-preview flows only. This repository does not include an authentication server or Supabase Auth configuration, so do not treat the screens as production authentication.
- Chat currently stores messages in component state and does not call an LLM/backend.
- Expo Go does not support all remote push-notification functionality; use an Expo development build for that.
- This is a working full-project source package and a first Figma implementation pass. It is not a claim of pixel-perfect completion of every Figma frame. The existing feature screens are retained and need their individual visual refinement and device-by-device comparison against the source frames.

## Tests

```powershell
npm.cmd test
```

The two included Node tests can also be run independently:
- `npm.cmd run test:planner`
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/bzuAccess.test.mjs`

## v1.4.1 visual refinement
The shared design tokens, bottom navigation, section headings, and chat screen have been refined to more closely follow the supplied mobile UI reference. Existing feature logic and local persistence are preserved. Authentication and AI chat remain local-preview behavior until their respective backends are configured.
