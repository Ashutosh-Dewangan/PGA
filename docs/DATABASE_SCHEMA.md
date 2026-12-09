# PGA (PGuidesA) — Supabase PostgreSQL Database Schema

Migration file: [`backend/database/migrations/001_initial_schema.sql`](../backend/database/migrations/001_initial_schema.sql)

## Architecture Overview

- All tables live in the `public` schema and use **UUID primary keys**.
- Every user-owned table references `auth.users(id)` with `ON DELETE CASCADE` so deleting a Supabase Auth user removes all associated personal data cleanly.
- **Row Level Security (RLS)** is enabled on all 11 tables. Every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policy enforces `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`).
- `updated_at` timestamps are maintained automatically via `public.set_updated_at()` triggers.
- New signups in `auth.users` automatically receive starter rows in `public.profiles` and `public.user_preferences` via `public.handle_new_user()`.

---

## Tables & Frontend Data Mapping

### 1. `public.profiles`
Stores user display profile and personal guidance focus (maps to `AuthContext` profile fields).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches `auth.uid()` |
| `full_name` | `text` | `NOT NULL DEFAULT ''` | Display name |
| `email` | `text` | nullable | Synced from `auth.users.email` on signup |
| `role` | `text` | `NOT NULL DEFAULT 'Member'` | Member label |
| `focus_area` | `text` | `NOT NULL DEFAULT ''` | Primary focus area |
| `bio` | `text` | `NOT NULL DEFAULT ''` | Short personal note |
| `avatar_color` | `text` | `NOT NULL DEFAULT '#C8A8E9'` | Pastel avatar swatch |
| `avatar_url` | `text` | nullable | Optional future avatar image |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Auto-updated trigger |

### 2. `public.user_preferences`
Stores appearance, reminders, language, and break/focus counters (maps to `ThemeContext` + `AppDataContext.settings` & `activityLog`).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `uuid` | `NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE` | 1:1 with user |
| `theme` | `text` | `NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark'))` | Theme persistence |
| `language` | `text` | `NOT NULL DEFAULT 'English (India)'` | UI language preference |
| `preferred_focus_minutes` | `integer` | `NOT NULL DEFAULT 25 CHECK (1..180)` | Default focus duration |
| `notifications` | `jsonb` | Default flags for check-ins, deadlines, breaks, summary | Notification toggles |
| `activity_counters` | `jsonb` | `focusSessions`, `breathingSessions`, `groundingSessions` | Activity counts |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Auto-updated trigger |

### 3. `public.tasks`
Quick daily tasks rendered in Dashboard `TaskList`.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL CHECK (char_length(trim(title)) > 0)` |
| `completed` | `boolean` | `NOT NULL DEFAULT false` |
| `due_date` | `date` | nullable |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 4. `public.goals`
Structured personal goals rendered in `MyGoals` and `CalendarWidget`.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL CHECK (char_length(trim(title)) > 0)` |
| `description` | `text` | `NOT NULL DEFAULT ''` |
| `category` | `text` | `CHECK (category IN ('Academic','Career','Personal','Fitness','Mental Well-being','Other'))` |
| `priority` | `text` | `CHECK (priority IN ('High','Medium','Low'))` |
| `deadline` | `date` | nullable |
| `progress` | `integer` | `NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100)` |
| `completed` | `boolean` | `NOT NULL DEFAULT false` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 5. `public.journal_entries`
Private reflections in `My Space -> Journal`.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL CHECK (char_length(trim(title)) > 0)` |
| `content` | `text` | `NOT NULL CHECK (char_length(trim(content)) > 0)` |
| `mood` | `text` | `NOT NULL DEFAULT 'Calm'` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 6. `public.notes`
Categorized and pinnable notes in `My Space -> Notes`.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL CHECK (char_length(trim(title)) > 0)` |
| `content` | `text` | `NOT NULL CHECK (char_length(trim(content)) > 0)` |
| `category` | `text` | `NOT NULL DEFAULT 'Personal'` |
| `pinned` | `boolean` | `NOT NULL DEFAULT false` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 7. `public.daily_reflections`
Structured daily check-in prompts in `My Space -> Daily Reflection` (unique per user & date).

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `reflection_date` | `date` | `NOT NULL DEFAULT CURRENT_DATE`, `UNIQUE (user_id, reflection_date)` |
| `gratitude` | `text` | `NOT NULL DEFAULT ''` |
| `went_well` | `text` | `NOT NULL DEFAULT ''` |
| `could_improve` | `text` | `NOT NULL DEFAULT ''` |
| `feeling_today` | `text` | `NOT NULL DEFAULT ''` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 8. `public.mood_logs`
Daily mood check-ins used in `MyProgress` and Dashboard mood charts.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `log_date` | `date` | `NOT NULL DEFAULT CURRENT_DATE` |
| `mood` | `text` | `NOT NULL CHECK (char_length(trim(mood)) > 0)` |
| `score` | `integer` | `NOT NULL CHECK (score >= 0 AND score <= 100)` |
| `note` | `text` | `NOT NULL DEFAULT ''` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 9. `public.chat_conversations`
AI Companion conversation threads.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL DEFAULT 'New Conversation'` |
| `mode` | `text` | `NOT NULL DEFAULT 'guidance' CHECK (mode IN ('emotional','guidance','productivity'))` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 10. `public.chat_messages`
Messages belonging to a `chat_conversations` record. RLS checks both `auth.uid() = user_id` and ownership of the parent `conversation_id`.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `conversation_id` | `uuid` | `NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `sender` | `text` | `NOT NULL CHECK (sender IN ('user','ai'))` |
| `content` | `text` | `NOT NULL CHECK (char_length(trim(content)) > 0)` |
| `is_mock` | `boolean` | `NOT NULL DEFAULT false` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### 11. `public.learning_progress`
Bookmarks and completed-reading flags for `Learn & Grow` articles.

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |
| `article_id` | `text` | `NOT NULL CHECK (char_length(trim(article_id)) > 0)`, `UNIQUE (user_id, article_id)` |
| `bookmarked` | `boolean` | `NOT NULL DEFAULT false` |
| `completed` | `boolean` | `NOT NULL DEFAULT false` |
| `completed_at` | `timestamptz` | nullable |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

---

## Security Model (RLS)

1. All 11 tables have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
2. Users can only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` rows where `auth.uid()` matches their user ID.
3. On `chat_messages`, every policy additionally checks:
   ```sql
   EXISTS (
     SELECT 1 FROM public.chat_conversations c
     WHERE c.id = conversation_id AND c.user_id = auth.uid()
   )
   ```
   preventing cross-user message injection even if a foreign `conversation_id` UUID is guessed.
4. `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS and is strictly confined to `backend/src/config/supabase.js` (`getSupabaseAdmin()`). Standard API requests should use `req.supabase` (`createUserSupabaseClient(token)`) attached by `requireAuth` so RLS remains enforced at the database layer.
