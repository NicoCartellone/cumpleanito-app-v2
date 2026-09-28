# CI/CD, Git & Environment Specification

## Purpose

Defines version control workflow, continuous integration/deployment pipeline, environment variable management, and Supabase project setup for the cumpleanito-mvp.

## Requirements

### Requirement: Git Repository Initialization

The system MUST initialize a Git repository in the project root with conventional commit enforcement.

#### Scenario: Initialize git repo with main branch

- GIVEN a fresh project directory
- WHEN `git init` is run and initial commit is made
- THEN repository exists with `main` branch as default
- AND `.git` directory is present at project root

#### Scenario: Conventional commit format enforced

- GIVEN a staged change
- WHEN commit message does not match `^(feat|fix|chore|docs|refactor|test|ci|build|perf|revert)(\(.+\))?: .+`
- THEN commit is rejected with error message
- AND user must provide valid conventional commit message

### Requirement: Branch Strategy & PR Workflow

The system MUST enforce protected `main` branch with feature branch workflow and mandatory PR reviews.

#### Scenario: Feature branch creation and PR merge

- GIVEN developer creates `feat/add-dashboard` branch from `main`
- WHEN developer pushes branch and opens PR to `main`
- THEN PR requires at least 1 approval before merge
- AND direct push to `main` is blocked by branch protection
- AND merge uses squash or rebase (no merge commits)

#### Scenario: Fix branch workflow

- GIVEN hotfix needed on production
- WHEN developer creates `fix/critical-bug` branch from `main`
- WHEN PR passes CI and gets approval
- THEN fix is merged to `main` and auto-deploys to production

### Requirement: Frontend CI Pipeline (Netlify)

The system MUST run lint, type-check, test, and build on every PR and push to main.

#### Scenario: PR triggers frontend CI

- GIVEN PR opened against `main`
- WHEN GitHub Actions workflow runs
- THEN `lint` job executes ESLint + `tsc --noEmit` and passes
- AND `test` job runs Vitest unit tests and passes
- AND `build` job runs `vite build` outputting to `dist/`
- AND `preview` job deploys to Netlify Preview with unique URL

#### Scenario: Main push triggers production deploy

- GIVEN commit merged to `main`
- WHEN GitHub Actions workflow runs
- THEN all CI jobs pass
- AND `preview` job deploys to Netlify Production
- AND production URL reflects latest changes

#### Scenario: CI fails on lint or type errors

- GIVEN code has ESLint errors or TypeScript errors
- WHEN PR is opened
- THEN `lint` job fails
- AND PR shows red status check
- AND merge is blocked until fixed

### Requirement: Backend CI Pipeline (Supabase)

The system MUST lint migrations, push database changes, deploy Edge Functions, and verify secrets on main push.

#### Scenario: Main push triggers backend CI

- GIVEN commit merged to `main`
- WHEN GitHub Actions workflow runs
- THEN `db-lint` job runs `supabase db lint` and passes
- AND `db-push` job runs `supabase db push` to linked project
- AND `functions-deploy` job runs `supabase functions deploy`
- AND `secrets-check` job verifies `VAPID_PRIVATE_KEY` exists in Supabase Secrets

#### Scenario: Migration lint fails on invalid SQL

- GIVEN new migration has syntax error or breaking change
- WHEN `supabase db lint` runs
- THEN job fails with detailed error
- AND `db-push` and `functions-deploy` are skipped
- AND PR/main push is blocked

#### Scenario: Edge Function deploy failure rolls back

- GIVEN `supabase functions deploy` fails
- WHEN backend CI runs
- THEN job fails
- AND previous function version remains active
- AND deployment is not considered successful

### Requirement: Environment Variable Management

The system MUST separate local, preview, and production environments with secure secret handling.

#### Scenario: Local development uses .env.local

- GIVEN developer runs `npm run dev`
- WHEN `.env.local` exists with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`
- THEN Vite loads variables prefixed with `VITE_`
- AND `.env.local` is gitignored (never committed)

#### Scenario: Netlify Preview uses environment variables

- GIVEN PR deployed to Netlify Preview
- WHEN Netlify builds the site
- THEN build uses Netlify Environment Variables for `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`
- AND no secrets are exposed in build logs

#### Scenario: Netlify Production uses environment variables

- GIVEN commit merged to `main`
- WHEN Netlify builds production
- THEN build uses production Netlify Environment Variables
- AND variables differ from preview (e.g., different Supabase project)

#### Scenario: Supabase secrets store VAPID private key

- GIVEN Supabase project is linked
- WHEN `VAPID_PRIVATE_KEY` is added via Supabase Dashboard → Settings → Secrets
- THEN Edge Function `send_daily_birthday_notifications` can access `Deno.env.get('VAPID_PRIVATE_KEY')`
- AND private key never appears in repo, logs, or client bundle

#### Scenario: Service keys never committed

- GIVEN any `.env`, `.env.local`, `.env.production` files exist
- WHEN `git status` runs
- THEN files are ignored (in `.gitignore`)
- AND no service role keys, VAPID private keys, or Supabase JWT secrets are in git history

### Requirement: Supabase Project Setup & Linking

The system MUST support local development linked to Supabase project with type generation and migration workflow.

#### Scenario: Supabase project linked locally

- GIVEN Supabase project created in Dashboard
- WHEN `supabase link --project-ref <ref>` runs with valid access token
- THEN local CLI connects to remote project
- AND `supabase status` shows linked project ref

#### Scenario: TypeScript types generated from local schema

- GIVEN local Supabase running (`supabase start`) or linked project
- WHEN `supabase gen types typescript --local > src/integrations/supabase/types.ts` runs
- THEN types.ts contains typed tables, functions, enums matching database
- AND types are imported in frontend for type-safe queries

#### Scenario: Migration creation and application

- GIVEN developer needs schema change
- WHEN `supabase migration new add_birthday_index` runs
- THEN timestamped SQL file created in `supabase/migrations/`
- AND developer edits SQL
- AND `supabase db push` applies migration to linked project
- AND migration appears in Supabase Dashboard → Database → Migrations

#### Scenario: Migration rollback capability

- GIVEN migration applied to production
- WHEN rollback needed
- THEN `supabase migration new rollback_<name>` creates down migration
- AND down migration reverses up migration changes
- AND `supabase db push` applies rollback

## Coverage Summary

| Requirement | Happy Path | Edge Cases | Error States |
|-------------|------------|------------|--------------|
| Git Repository Init | ✅ | ✅ | ✅ |
| Branch Strategy & PR | ✅ | ✅ | ✅ |
| Frontend CI (Netlify) | ✅ | ✅ | ✅ |
| Backend CI (Supabase) | ✅ | ✅ | ✅ |
| Environment Management | ✅ | ✅ | ✅ |
| Supabase Project Setup | ✅ | ✅ | ✅ |

**Total**: 6 requirements, 18 scenarios covering happy paths, edge cases, and error states.