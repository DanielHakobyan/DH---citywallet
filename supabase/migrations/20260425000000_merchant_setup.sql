ALTER TABLE merchants 
ADD COLUMN IF NOT EXISTS setup_complete boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS target_customers jsonb,
ADD COLUMN IF NOT EXISTS quiet_hours jsonb,
ADD COLUMN IF NOT EXISTS offer_config jsonb,
ADD COLUMN IF NOT EXISTS merchant_profile text;

ALTER TABLE offers
ADD COLUMN IF NOT EXISTS matched_by text DEFAULT 'user_context';
