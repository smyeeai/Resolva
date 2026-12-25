CREATE TABLE IF NOT EXISTS activity(
 id bigserial PRIMARY KEY, org integer NOT NULL REFERENCES accounts(id),
 actor integer NOT NULL REFERENCES accounts(id), action text NOT NULL,
 target integer, created timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS activity_org ON activity(org,id DESC);
CREATE TABLE IF NOT EXISTS suppressed(org integer REFERENCES accounts(id), fingerprint text, PRIMARY KEY(org,fingerprint));
CREATE TABLE IF NOT EXISTS mail_acceptance(
 org integer PRIMARY KEY REFERENCES accounts(id), address text NOT NULL,
 connected bigint, sent bigint, received bigint, imported bigint, updated_by integer REFERENCES accounts(id)
);
CREATE TABLE IF NOT EXISTS retention_settings(
 org integer PRIMARY KEY REFERENCES accounts(id), days integer NOT NULL CHECK(days BETWEEN 1 AND 3650),
 updated bigint NOT NULL, actor integer REFERENCES accounts(id)
);
CREATE TABLE IF NOT EXISTS retention_reviews(
 org integer REFERENCES accounts(id), chat integer REFERENCES chats(id) ON DELETE CASCADE,
 revision bigint NOT NULL, note text NOT NULL, actor integer REFERENCES accounts(id),
 reviewed bigint NOT NULL, PRIMARY KEY(org,chat)
);
ALTER TABLE mail_acceptance ADD COLUMN IF NOT EXISTS trial_id text;
CREATE TABLE IF NOT EXISTS mail_jobs(
 org integer PRIMARY KEY REFERENCES accounts(id), enabled boolean DEFAULT false,boxkey text,
 cursor_uid bigint, validity text, checked bigint, next_run bigint DEFAULT 0,
 added integer DEFAULT 0, skipped integer DEFAULT 0, failed boolean DEFAULT false);
CREATE INDEX IF NOT EXISTS chat_address ON chats(org,address);
CREATE INDEX IF NOT EXISTS message_order ON messages(chat,id DESC);
ALTER TABLE chats ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 1;
CREATE OR REPLACE FUNCTION resolva_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE chats SET revision=revision+1 WHERE id=NEW.chat;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER resolva_version AFTER INSERT OR UPDATE OF delivery ON messages FOR EACH ROW EXECUTE FUNCTION resolva_version();
