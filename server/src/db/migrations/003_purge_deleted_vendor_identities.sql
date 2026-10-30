-- Only purge supplier login identities which an earlier delete explicitly
-- marked with deleted_at. An active or inconsistent counterpart is retained.
-- The new live account may have the same email: all operations use IDs.
CREATE TEMP TABLE gateway_deleted_vendor_ids_003 ON COMMIT DROP AS
SELECT u.id FROM users u
WHERE u.role = 'vendor' AND u.deleted_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM vendors v WHERE v.id = u.id AND v.deleted_at IS NULL)
UNION
SELECT v.id FROM vendors v
WHERE v.deleted_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = v.id);

-- Snapshot affected child IDs before either identity projection is updated.
CREATE TEMP TABLE gateway_orphaned_vendor_children_003 ON COMMIT DROP AS
SELECT id FROM users WHERE parent_vendor_id IN (SELECT id FROM gateway_deleted_vendor_ids_003)
UNION
SELECT id FROM vendors WHERE parent_vendor_id IN (SELECT id FROM gateway_deleted_vendor_ids_003);

CREATE TEMP TABLE gateway_orphaned_agent_members_003 ON COMMIT DROP AS
SELECT id FROM users WHERE agent_id IN (SELECT id FROM gateway_deleted_vendor_ids_003)
UNION
SELECT id FROM vendors WHERE agent_id IN (SELECT id FROM gateway_deleted_vendor_ids_003);

UPDATE users
SET parent_vendor_id = CASE WHEN id IN (SELECT id FROM gateway_orphaned_vendor_children_003) THEN NULL ELSE parent_vendor_id END,
    agent_id = NULL, updated_at = now()
WHERE id IN (SELECT id FROM gateway_orphaned_vendor_children_003)
   OR id IN (SELECT id FROM gateway_orphaned_agent_members_003);

UPDATE vendors
SET parent_vendor_id = CASE WHEN id IN (SELECT id FROM gateway_orphaned_vendor_children_003) THEN NULL ELSE parent_vendor_id END,
    agent_id = NULL, updated_at = now()
WHERE id IN (SELECT id FROM gateway_orphaned_vendor_children_003)
   OR id IN (SELECT id FROM gateway_orphaned_agent_members_003);

UPDATE api_keys
SET status = 'suspended', updated_at = now()
WHERE status IN ('active', 'pending') AND deleted_at IS NULL
  AND owner_user_id IN (SELECT id FROM gateway_deleted_vendor_ids_003);

UPDATE sessions
SET revoked_at = now(), updated_at = now()
WHERE revoked_at IS NULL AND user_id IN (SELECT id FROM gateway_deleted_vendor_ids_003);

DELETE FROM users u
WHERE u.role = 'vendor' AND u.deleted_at IS NOT NULL
  AND u.id IN (SELECT id FROM gateway_deleted_vendor_ids_003);

DELETE FROM vendors v
WHERE v.deleted_at IS NOT NULL
  AND v.id IN (SELECT id FROM gateway_deleted_vendor_ids_003);
