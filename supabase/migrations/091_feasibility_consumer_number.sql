-- Feasibility report: store electricity consumer number and sync to lead.
ALTER TABLE feasibility_reports
  ADD COLUMN IF NOT EXISTS consumer_number TEXT;

COMMENT ON COLUMN feasibility_reports.consumer_number IS
  'Electricity / GEB consumer number entered with the feasibility PDF; copied to leads.consumer_number on save.';
