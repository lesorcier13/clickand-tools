-- Track the last meaningful topic activity for private email retention.
ALTER TABLE private_contacts
ADD COLUMN last_activity_at INTEGER NOT NULL DEFAULT 0;

-- Existing contacts start their retention clock from the latest public interaction:
-- topic creation or the most recent administrator reply.
UPDATE private_contacts
SET last_activity_at = (
  SELECT MAX(
    t.created_at,
    COALESCE(
      (SELECT MAX(r.created_at) FROM replies r WHERE r.topic_id = t.id),
      t.created_at
    )
  )
  FROM topics t
  WHERE t.id = private_contacts.topic_id
);
