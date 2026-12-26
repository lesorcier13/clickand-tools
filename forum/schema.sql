-- Click&Team Q&A forum — Cloudflare D1 initial schema
-- Preparatory migration only. Not applied to a live database.
CREATE TABLE IF NOT EXISTS topics (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    public_id       TEXT NOT NULL UNIQUE,
    tool_name       TEXT NOT NULL CHECK (length(tool_name) BETWEEN 1 AND 80),
    category        TEXT NOT NULL CHECK (category IN ('installation', 'usage', 'compatibility', 'license', 'other')),
    title           TEXT NOT NULL CHECK (length(title) BETWEEN 5 AND 160),
    question_text   TEXT NOT NULL CHECK (length(question_text) BETWEEN 10 AND 12000),
    status          TEXT NOT NULL DEFAULT 'published'
                    CHECK (status IN ('published', 'hidden', 'deleted')),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_topics_public_list
    ON topics(status, created_at DESC);

CREATE TABLE IF NOT EXISTS private_contacts (
    topic_id                INTEGER PRIMARY KEY,
    email_ciphertext        TEXT NOT NULL,
    email_iv                TEXT NOT NULL,
    encryption_key_version  INTEGER NOT NULL DEFAULT 1,
    notification_consent    INTEGER NOT NULL DEFAULT 0
                            CHECK (notification_consent IN (0, 1)),
    created_at              INTEGER NOT NULL,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS replies (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id        INTEGER NOT NULL,
    author_type     TEXT NOT NULL DEFAULT 'clickteam'
                    CHECK (author_type = 'clickteam'),
    message_text    TEXT NOT NULL CHECK (length(message_text) BETWEEN 1 AND 12000),
    created_at      INTEGER NOT NULL,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_replies_topic_date
    ON replies(topic_id, created_at ASC);

CREATE TABLE IF NOT EXISTS admin_sessions (
    session_hash    TEXT PRIMARY KEY,
    created_at      INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry
    ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS notification_jobs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id            INTEGER NOT NULL,
    reply_id            INTEGER,
    event_type          TEXT NOT NULL
                        CHECK (event_type IN ('new_question_admin', 'new_reply_visitor')),
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
    attempts            INTEGER NOT NULL DEFAULT 0,
    processing_at       INTEGER,
    provider_message_id TEXT,
    last_error_code     TEXT,
    created_at          INTEGER NOT NULL,
    sent_at             INTEGER,
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    FOREIGN KEY (reply_id) REFERENCES replies(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notification_jobs_pending
    ON notification_jobs(status, created_at ASC);

CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key      TEXT PRIMARY KEY,
    window_start    INTEGER NOT NULL,
    hit_count       INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_expiry ON rate_limits(expires_at);
