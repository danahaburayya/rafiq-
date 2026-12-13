# Backend integration readiness

The mobile project in this release is offline-first and uses AsyncStorage. This folder contains a reviewed starting PostgreSQL schema for a future Supabase backend, including user-owned profile, course, task, availability, study-session, wellbeing, reflection and activity data.

## Not connected yet

No Supabase project URL, anonymous key, authentication flow, environment variables, server functions or sync engine are configured. Do not paste service-role keys into the mobile app. The SQL is a starting point, not a production deployment.

## Before connecting a backend

1. Create development and production Supabase projects.
2. Apply the schema in `supabase_schema.sql` after security review.
3. Test Row Level Security with at least two accounts and verify that neither can read or modify the other's data.
4. Add sign-up, sign-in, sign-out, password recovery and account deletion.
5. Add an offline queue and conflict policy before enabling two-way sync.
6. Keep assessment responses and mood entries in a separate, access-controlled data path. Collect only what the feature needs.
7. Add consent, retention, export and deletion workflows; document hosting region and subprocessors.
8. Do not release PHQ-9 until clinical governance, safeguarding, crisis escalation and local support details are reviewed by qualified people.

## Suggested sync order

Profile and preferences → courses and tasks → availability and study sessions → saved activities and reflections → mood history and assessment summaries. Never sync full questionnaire answer payloads unless there is a documented need and explicit consent.
