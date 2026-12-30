# NAVYSHREE MULTI-SCHOOL ERP

A multi-tenant school ERP starter.

## Architecture
- Frontend: static HTML/CSS/JavaScript, hosted with GitHub Pages.
- Backend: Supabase PostgreSQL + Auth + Storage (to be configured).
- Tenant isolation: every school-owned record will carry a `school_id`; enforce isolation with PostgreSQL Row Level Security.
- Roles: Super Admin, School Admin, Principal, Vice Principal, Teacher, Student, Parent.

## Current status
This repository contains the initial portal shell only. Login is intentionally disabled until the Supabase project, schema, authentication flow and Row Level Security policies are configured and tested.

## Important security rules
- Never commit Supabase service-role/secret keys.
- Browser code may use only a publishable/anon key with correctly configured RLS.
- Do not use a user-editable profile field as the source of authorization.
- School membership and role must be stored in trusted database records.
- Keep Super Admin operations server-side or in tightly controlled database functions.

## GitHub Pages
Repository Settings → Pages → Deploy from a branch → main → /(root) → Save.
