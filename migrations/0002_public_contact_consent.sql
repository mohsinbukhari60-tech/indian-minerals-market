-- Add explicit public WhatsApp consent to published marketplace leads.
-- In the previous API, a lead could reach status='published' only when
-- publicContactConsent was true, so backfill those already-published rows.
ALTER TABLE launch_leads
ADD COLUMN public_contact INTEGER NOT NULL DEFAULT 0
CHECK (public_contact IN (0, 1));

UPDATE launch_leads
SET public_contact = 1
WHERE status = 'published';
