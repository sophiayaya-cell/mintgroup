-- Clean legacy false phone detections and reject obvious peer suppliers/portals.
-- Review state is preserved: only pending public-web candidates are auto-rejected.

UPDATE lead_candidates
SET phone = NULL,
    updated_at = datetime('now')
WHERE phone GLOB '[0-9][0-9].[0-9][0-9].[0-9][0-9][0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9].[0-9][0-9].[0-9][0-9]'
   OR phone GLOB '[0-9][0-9]/[0-9][0-9]/[0-9][0-9][0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9]/[0-9][0-9]/[0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
   OR phone IN ('2026.10.23', '2026.10.19', '2026.09.24', '2026-06-18', '2026-05-27');

UPDATE contacts
SET phone = NULL,
    updated_at = datetime('now')
WHERE phone GLOB '[0-9][0-9].[0-9][0-9].[0-9][0-9][0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9].[0-9][0-9].[0-9][0-9]'
   OR phone GLOB '[0-9][0-9]/[0-9][0-9]/[0-9][0-9][0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9]/[0-9][0-9]/[0-9][0-9]'
   OR phone GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]';

-- Repair a truncated but valid North American number already collected.
UPDATE lead_candidates
SET phone = '(905) 669-5513',
    updated_at = datetime('now')
WHERE phone = '905) 669-5513';

-- Remove an incomplete customs phone instead of presenting it as usable.
UPDATE lead_candidates
SET phone = NULL,
    updated_at = datetime('now')
WHERE company_name = 'Sandler AG'
  AND phone = '+49 (0) 9284';

-- Existing public-web candidates that are peer manufacturers or B2B portals.
UPDATE lead_candidates
SET status = 'rejected',
    company_type = 'excluded: peer supplier or b2b portal',
    updated_at = datetime('now')
WHERE source = 'free_web'
  AND status = 'pending_review'
  AND dedupe_key IN (
    'aliannonwovens.com',
    'huachennonwovens.com',
    'soonercleaning.com',
    'turkishexporter.net'
  );

