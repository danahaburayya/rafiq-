# Rafiq 1.1.0 — testing and release checklist

## Checks completed in this workspace

- [x] Parsed all JavaScript/JSX source files with the TypeScript compiler's JS/JSX parser (syntax check only; dependency/type resolution was not available).
- [x] Validated `package.json` and `app.json` as JSON.
- [x] Ran `npm run test:planner` successfully.
- [x] Planner tests cover valid/invalid time and date input, class-time avoidance, break placement, daily and weekly caps, repeat-plan behavior, current-day past-time avoidance and overdue task handling.
- [x] Confirmed Chat remains a placeholder and no model/API integration is present.

## Checks not completed here

- [ ] `npm install` and `npx expo install --fix` — package registry access failed in this workspace with DNS `EAI_AGAIN` while reaching `registry.npmjs.org`.
- [ ] `npx expo-doctor` — requires the installed Expo dependency tree.
- [ ] Metro bundler launch and Expo Go / development-build runtime testing.
- [ ] Real-device local notification permission and scheduling tests on iOS and Android.
- [ ] Date picker behavior on iOS and Android.
- [ ] Screen-reader, font-scaling, contrast and keyboard/accessibility review.
- [ ] Supabase deployment, authentication, RLS tests, backup, deletion and sync.
- [ ] Qualified clinical/safeguarding review and verified local support/crisis contacts.

## Release blockers

1. Install and verify all SDK 58-compatible dependencies in the user's development environment.
2. Run the full manual test pass in `README.md` on physical iOS and Android devices.
3. Do not use real sensitive wellbeing/assessment data until secure storage, privacy, consent and retention requirements are implemented.
4. Do not expose PHQ-9 to real students until a qualified reviewer approves the instrument and safety/escalation workflow.
5. Deploy and test the backend only after the project owner supplies/configures the development backend project and secrets safely.
6. Complete Arabic localization if it is part of the intended launch scope.
7. Keep Chat disconnected until the Rafiq model is ready.
