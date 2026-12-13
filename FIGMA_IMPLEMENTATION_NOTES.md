# Figma implementation notes

## Implemented in this pass
- Palette retained from the supplied brand system: teal `#2F746B`, mint `#8FD6C6`, ivory `#F6F3EC`, sand `#D9A978`, coral `#F7796B`.
- Nunito and Inter font dependencies retained.
- Added splash, three onboarding slides, login, signup, forgot-password and reset-confirmation flow.
- Added a local chat UI and conversation options.
- Preserved the existing Home, Check-in, Discover, My Space, Academic Hub and Safety screens and their local data features.

## Not yet production-ready
- Authentication providers and password reset require a real backend.
- Chat needs the model/backend connection.
- Each retained feature screen still needs pixel-level comparison and refinement against its corresponding Figma frame.
- Push notifications require a development build for full Android remote-notification support.

## Splash/onboarding navigation fix (v1.3.1)
- Animated mascot splash entrance using React Native Animated API.
- Pulsing mint glow behind mascot.
- Splash automatically advances to onboarding after 2.8 seconds and can be skipped by tapping anywhere.
- Onboarding includes a Skip action to reach login immediately.
- Login retains a local-preview action so the rest of the app can be tested without real authentication.

## Mascot motion pass (v1.4.0)
- Added `AnimatedMascot`, a reusable React Native animated component using the existing approved `mascot-happy.png` unchanged.
- Idle motion: gentle vertical floating, subtle breathing scale, and slight side-to-side sway.
- Greeting motion: a small bounce and sway on splash entry.
- Touch interaction: tapping the mascot triggers a short greeting bounce/sway.
- Integrated into the splash and Home hero.
- No extra app features or screens added.
- Facial blinking/expression changes are not simulated: the supplied artwork is a single flattened image, so changing facial features convincingly requires additional approved expression artwork or a rigged/vector mascot.

## Visual refinement pass (v1.4.1)
- Refined shared design tokens with a consistent cream/ivory surface, teal/mint/coral accents, and reusable radius/spacing values.
- Updated the bottom navigation to use soft mint selected states, clearer icon hierarchy, and more compact labels inspired by the reference board.
- Refined section-heading typography and spacing.
- Rebuilt the chat screen presentation with the approved Rafiq mascot artwork, softer message bubbles, date separator, privacy disclosure for local preview, and a clearer message composer.
- Existing local-only behavior is retained. The chat screen still does not call an LLM/backend, and login remains a preview flow until authentication is configured.
- This is an implementation refinement, not a claim of pixel-perfect parity. Individual screen-by-screen comparison against original Figma frames and backend integration remain follow-up work.
