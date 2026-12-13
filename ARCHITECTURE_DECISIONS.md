# Rafiq — architecture and product decisions

## Product boundary
Rafiq is a student wellbeing and academic-support companion, not only a chatbot. Chat is deliberately deferred until the user's own model is ready. This build makes no LLM/model/API calls.

## Confirmed decisions
- Students enter courses, deadlines and availability manually.
- Mood check-ins and structured wellbeing assessments are separate experiences.
- Assessment scoring remains independent of any chatbot/model.
- Academic planning is deterministic: the planner handles deadlines, workload, free-time windows, timetable conflicts, breaks and study limits. A future LLM may explain or personalize methods, but must not own scheduling correctness. Students review and approve sessions.
- No calendar-provider integration is in this release.

## Current modules
1. Home: mood shortcuts, self-report mood chart, daily study summary and entry points.
2. Academic Hub: recurring classes, tasks, deadlines, availability, study plan, approved sessions and two-week calendar-style view.
3. Check-in: mood history and separate WHO-5/PHQ-9 prototype flows.
4. Discover: guided activities, breathing timer, reflection, saved and completed activities.
5. My Space: profile, local notification preferences, library, data export and data clearing.
6. Chat: placeholder only.

## Local data model
- Course: id, name, day, startTime, endTime, location.
- Task: id, title, course, type, dueDate (YYYY-MM-DD), priority, estimatedMinutes, done.
- Availability: id, day, start, end.
- StudySession: id, taskId, taskTitle, date, day, startTime, endTime, durationMinutes, status.
- MoodEntry: id, label, value, date, timestamp.
- AssessmentResult: id, kind, score, rawScore, title, date, timestamp, safety flag and optional difficulty metadata.
- Profile: name, university.
- Preferences: studyReminders, wellbeingReminders, deadlineReminders.
- Saved/completed activity records and private reflection records.

## Study planner rules
- Generates suggestions across the next 14 days.
- Sorts open tasks by deadline first, then priority (High, Medium, Low).
- Respects manually entered recurring class start/end times, availability windows, previously approved sessions, deadlines, per-day maximum and weekly study goal.
- Uses configurable focus blocks (bounded to 30–120 minutes) with a 15-minute break after each block.
- Does not allocate a session in the past; for today's windows it starts at least 15 minutes after the current local time.
- Accounts for existing approved/completed sessions against task workload so regenerating a plan does not repeat the same work.
- Produces unplaced-task explanations when the deadline or available capacity makes scheduling impossible.
- Suggestions are drafts; the student explicitly approves them. Approved sessions can be completed, cancelled or rescheduled. Rescheduling must remain inside a saved availability window and cannot overlap a class or another session.

## Persistence and notifications
- AsyncStorage provides local persistence only. The app waits for persisted values to load before rendering the main app and Academic Hub.
- Clearing data removes only Rafiq-owned keys and cancels Rafiq scheduled notifications; it does not call AsyncStorage.clear().
- Local reminders are scheduled on-device using Expo Notifications. There is no remote push service.
- Profile and wellbeing information are not encrypted by AsyncStorage. This is a development prototype, not suitable for production sensitive health data.

## Backend direction
`backend/supabase_schema.sql` defines a starting schema with user_id ownership and Row Level Security. It is not deployed or wired into the app. Production work still requires an actual Supabase project, authentication, tested RLS, environment configuration, sync/conflict handling, account deletion and security review. Service-role credentials must never be embedded in the mobile client.

## Wellbeing safety
- WHO-5 and PHQ-9 remain prototypes. Results are not diagnoses.
- PHQ-9 is not ready for public use until qualified clinical/safeguarding reviewers approve instrument use, exact wording, scoring, response workflow, local support contacts and escalation procedures.
- PSS-10 remains inactive pending permissions/licensing and translation review.
- Do not collect more sensitive information than the feature needs. Avoid storing full questionnaire responses unless there is a documented purpose and explicit consent.
- Mood history reflects explicit student self-report, not AI inference.
- Activities and reflection prompts need qualified student-support review before public release.

## Remaining release work
- Install dependencies and run Expo Doctor; test on physical iOS and Android devices.
- Verify local notifications on real devices and across permission states.
- Complete accessibility review, including screen-reader labels, text scaling, contrast and keyboard behavior.
- Add Arabic localization and reviewed translations.
- Deploy and integrate backend only after privacy/security decisions and account workflows are finalized.
- Add secure local data handling, consent, export/deletion, retention and incident-response procedures.
- Clinical/safeguarding review for all wellbeing features before any pilot with real students.
- Chat/model integration only after the Rafiq model is ready.


## v1.2.0 — BZU-only product scope
Rafiq is exclusively for Birzeit University students. BZU email-domain allowlisting is configuration-driven and remains empty until the official domain is confirmed. Production access must be enforced by a server-side authentication service. A local development-preview bypass exists solely to continue UI testing before auth configuration. Human support details remain blank pending confirmation by the BZU clinician/support team; no referral or message is transmitted.
