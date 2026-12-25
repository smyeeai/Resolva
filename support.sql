ALTER TABLE accounts ADD COLUMN IF NOT EXISTS routing boolean DEFAULT false;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS sla integer DEFAULT 0;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS waiting double precision;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS alerted boolean DEFAULT false;
ALTER TABLE chats ADD COLUMN IF NOT EXISTS rating integer CHECK(rating BETWEEN 1 AND 5);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS filename text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS payload bytea;
CREATE TABLE IF NOT EXISTS library(id serial PRIMARY KEY,org integer REFERENCES accounts(id),public boolean NOT NULL,locale integer NOT NULL,title text NOT NULL,body text NOT NULL);
CREATE TABLE IF NOT EXISTS feedback(id serial PRIMARY KEY,chat integer REFERENCES chats(id),score integer NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS subscriptions(endpoint text PRIMARY KEY,session text REFERENCES sessions(hash) ON DELETE CASCADE,data jsonb NOT NULL);
CREATE OR REPLACE FUNCTION resolva_message() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
 company integer;
 target integer;
BEGIN
 IF NEW.kind=0 THEN
  SELECT org INTO company FROM chats WHERE id=NEW.chat;
  IF (SELECT routing FROM accounts WHERE id=company) AND (SELECT assignee IS NULL FROM chats WHERE id=NEW.chat) THEN
   PERFORM pg_advisory_xact_lock(7331,company);
   SELECT a.id INTO target FROM accounts a WHERE a.active AND (a.parent=company OR a.id=company)
   ORDER BY (SELECT count(*) FROM chats c WHERE c.org=company AND c.assignee=a.id AND c.state=0),a.id LIMIT 1;
   UPDATE chats SET assignee=target,owned=1 WHERE id=NEW.chat AND assignee IS NULL;
  END IF;
  UPDATE chats SET waiting=coalesce(waiting,NEW.at),rating=NULL WHERE id=NEW.chat;
 ELSIF NEW.kind=1 AND NEW.delivery IS NULL THEN
  UPDATE chats SET waiting=NULL,alerted=false WHERE id=NEW.chat;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION resolva_state() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.state<>0 THEN NEW.waiting=NULL; NEW.alerted=false;
 ELSIF OLD.state<>0 AND NEW.waiting IS NULL THEN NEW.waiting=extract(epoch FROM clock_timestamp())*1000; NEW.alerted=false;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER resolva_incoming AFTER INSERT ON messages FOR EACH ROW EXECUTE FUNCTION resolva_message();
CREATE OR REPLACE TRIGGER resolva_progress BEFORE UPDATE OF state ON chats FOR EACH ROW EXECUTE FUNCTION resolva_state();
CREATE TABLE IF NOT EXISTS profiles(org integer REFERENCES accounts(id),identity text,alias text,city text,lang text,memo text,PRIMARY KEY(org,identity));
