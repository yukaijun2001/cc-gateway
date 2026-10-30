-- Existing deployments already applied 001. PostgreSQL records that script
-- as applied, so the supplier uniqueness indexes added there are not replayed.
-- This migration releases usernames and emails held only by soft-deleted rows.
CREATE UNIQUE INDEX IF NOT EXISTS vendors_username_unique ON vendors(lower(username)) WHERE username IS NOT NULL AND username <> '' AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS vendors_email_unique ON vendors(lower(email)) WHERE email IS NOT NULL AND email <> '' AND deleted_at IS NULL;
