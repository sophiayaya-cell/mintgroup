-- Apply once to databases created before the advanced outreach release.
ALTER TABLE lead_candidates ADD COLUMN manual_fields_json TEXT;
ALTER TABLE outreach_drafts ADD COLUMN personalization_json TEXT;
