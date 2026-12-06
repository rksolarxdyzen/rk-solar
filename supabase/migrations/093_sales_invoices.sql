-- RK Bhabhor — thin sales invoices + numbering settings (SSE-style; no acct_* ledger).
-- Separate from payment_documents tax invoices (092).

INSERT INTO authorities (key, label, authority_group) VALUES
  ('view_invoices', 'View invoices', 'sales'),
  ('manage_invoices', 'Create & manage invoices', 'sales')
ON CONFLICT (key) DO NOTHING;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT id, slug FROM roles
    WHERE slug IN ('admin', 'accounts', 'sales_manager')
  LOOP
    INSERT INTO role_authorities (role_id, authority_key, granted)
    VALUES
      (r.id, 'view_invoices', true),
      (r.id, 'manage_invoices', true)
    ON CONFLICT DO NOTHING;

    IF r.slug = 'admin' THEN
      INSERT INTO role_authorities (role_id, authority_key, granted)
      VALUES (r.id, 'manage_settings', true)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

CREATE TABLE IF NOT EXISTS invoice_company_settings (
  company_id UUID PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  invoice_prefix VARCHAR(24) NOT NULL DEFAULT 'RKB',
  invoice_next_number INT NOT NULL DEFAULT 1 CHECK (invoice_next_number >= 1),
  invoice_number_padding INT NOT NULL DEFAULT 4 CHECK (invoice_number_padding BETWEEN 3 AND 6),
  invoice_numbering_format VARCHAR(40) NOT NULL DEFAULT 'prefix_slash_year_seq',
  invoice_numbering_period VARCHAR(20),
  seller_name VARCHAR(160),
  seller_address TEXT,
  seller_gstin VARCHAR(20),
  seller_phone VARCHAR(40),
  seller_email VARCHAR(120),
  bank_account_name VARCHAR(160),
  bank_name VARCHAR(120),
  bank_account_number VARCHAR(40),
  bank_ifsc VARCHAR(20),
  bank_branch VARCHAR(120),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  invoice_no VARCHAR(64),
  invoice_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  status VARCHAR(16) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'issued', 'void')),
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  buyer_name VARCHAR(160) NOT NULL,
  buyer_address TEXT,
  buyer_phone VARCHAR(40),
  buyer_gstin VARCHAR(20),
  buyer_state VARCHAR(80) DEFAULT 'Gujarat',
  notes TEXT,
  taxable_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  cgst_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sgst_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  igst_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  amount_in_words TEXT,
  show_stamp BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  issued_at TIMESTAMPTZ,
  voided_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS sales_invoices_company_no_uidx
  ON sales_invoices (company_id, invoice_no)
  WHERE invoice_no IS NOT NULL;

CREATE INDEX IF NOT EXISTS sales_invoices_company_created_idx
  ON sales_invoices (company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sales_invoice_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES sales_invoices(id) ON DELETE CASCADE,
  sort_order INT NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  hsn_sac VARCHAR(16),
  qty NUMERIC(14, 3) NOT NULL DEFAULT 1,
  unit VARCHAR(24) DEFAULT 'Nos',
  rate NUMERIC(14, 2) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18,
  cgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14, 2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS sales_invoice_lines_invoice_idx
  ON sales_invoice_lines (invoice_id, sort_order);

ALTER TABLE invoice_company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_invoice_lines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS invoice_company_settings_select ON invoice_company_settings;
CREATE POLICY invoice_company_settings_select ON invoice_company_settings FOR SELECT
  USING (
    company_id = auth_company_id()
    AND is_active_user()
    AND (
      has_authority('view_invoices')
      OR has_authority('manage_invoices')
      OR has_authority('manage_settings')
      OR has_authority('full_access')
    )
  );

DROP POLICY IF EXISTS invoice_company_settings_upsert ON invoice_company_settings;
CREATE POLICY invoice_company_settings_upsert ON invoice_company_settings FOR ALL
  USING (
    company_id = auth_company_id()
    AND (
      has_authority('manage_settings')
      OR has_authority('manage_invoices')
      OR has_authority('full_access')
    )
  )
  WITH CHECK (
    company_id = auth_company_id()
    AND (
      has_authority('manage_settings')
      OR has_authority('manage_invoices')
      OR has_authority('full_access')
    )
  );

DROP POLICY IF EXISTS sales_invoices_select ON sales_invoices;
CREATE POLICY sales_invoices_select ON sales_invoices FOR SELECT
  USING (
    company_id = auth_company_id()
    AND is_active_user()
    AND (
      has_authority('view_invoices')
      OR has_authority('manage_invoices')
      OR has_authority('full_access')
    )
  );

DROP POLICY IF EXISTS sales_invoices_insert ON sales_invoices;
CREATE POLICY sales_invoices_insert ON sales_invoices FOR INSERT
  WITH CHECK (
    company_id = auth_company_id()
    AND (has_authority('manage_invoices') OR has_authority('full_access'))
  );

DROP POLICY IF EXISTS sales_invoices_update ON sales_invoices;
CREATE POLICY sales_invoices_update ON sales_invoices FOR UPDATE
  USING (
    company_id = auth_company_id()
    AND (has_authority('manage_invoices') OR has_authority('full_access'))
  );

DROP POLICY IF EXISTS sales_invoices_delete ON sales_invoices;
CREATE POLICY sales_invoices_delete ON sales_invoices FOR DELETE
  USING (
    company_id = auth_company_id()
    AND (has_authority('manage_invoices') OR has_authority('full_access'))
  );

DROP POLICY IF EXISTS sales_invoice_lines_select ON sales_invoice_lines;
CREATE POLICY sales_invoice_lines_select ON sales_invoice_lines FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sales_invoices i
      WHERE i.id = sales_invoice_lines.invoice_id
        AND i.company_id = auth_company_id()
        AND (
          has_authority('view_invoices')
          OR has_authority('manage_invoices')
          OR has_authority('full_access')
        )
    )
  );

DROP POLICY IF EXISTS sales_invoice_lines_manage ON sales_invoice_lines;
CREATE POLICY sales_invoice_lines_manage ON sales_invoice_lines FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM sales_invoices i
      WHERE i.id = sales_invoice_lines.invoice_id
        AND i.company_id = auth_company_id()
        AND (has_authority('manage_invoices') OR has_authority('full_access'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sales_invoices i
      WHERE i.id = sales_invoice_lines.invoice_id
        AND i.company_id = auth_company_id()
        AND (has_authority('manage_invoices') OR has_authority('full_access'))
    )
  );

-- Allocate next number without relying on client-side race / missing manage_settings.
CREATE OR REPLACE FUNCTION can_allocate_invoice_number()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    is_active_user()
    AND (
      has_authority('manage_invoices')
      OR has_authority('manage_settings')
      OR has_authority('full_access')
      OR auth_profile_role() IN ('admin', 'accounts', 'sales_manager')
    );
$$;

REVOKE ALL ON FUNCTION can_allocate_invoice_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION can_allocate_invoice_number() TO authenticated;

CREATE OR REPLACE FUNCTION allocate_next_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cid UUID;
  prefix TEXT;
  fmt TEXT;
  pad INT;
  stored_period TEXT;
  period_key TEXT;
  seq INT;
  next_seq INT;
  y INT;
  m TEXT;
  d TEXT;
  fy TEXT;
  start_y INT;
  invoice_no TEXT;
  now_ts TIMESTAMPTZ := NOW();
BEGIN
  IF NOT can_allocate_invoice_number() THEN
    RAISE EXCEPTION 'Missing authority to allocate invoice numbers';
  END IF;

  cid := auth_company_id();
  IF cid IS NULL THEN
    RAISE EXCEPTION 'No company on session';
  END IF;

  INSERT INTO invoice_company_settings (
    company_id,
    invoice_prefix,
    invoice_next_number,
    invoice_number_padding,
    invoice_numbering_format,
    seller_name
  )
  SELECT
    cid,
    'RKB',
    1,
    4,
    'prefix_slash_year_seq',
    c.name
  FROM companies c
  WHERE c.id = cid
  ON CONFLICT (company_id) DO NOTHING;

  SELECT
    COALESCE(NULLIF(TRIM(invoice_prefix), ''), 'RKB'),
    COALESCE(NULLIF(invoice_numbering_format, ''), 'prefix_slash_year_seq'),
    LEAST(6, GREATEST(3, COALESCE(invoice_number_padding, 4))),
    invoice_numbering_period,
    COALESCE(invoice_next_number, 1)
  INTO prefix, fmt, pad, stored_period, seq
  FROM invoice_company_settings
  WHERE company_id = cid
  FOR UPDATE;

  y := EXTRACT(YEAR FROM now_ts)::INT;
  m := LPAD(EXTRACT(MONTH FROM now_ts)::INT::TEXT, 2, '0');
  d := LPAD(EXTRACT(DAY FROM now_ts)::INT::TEXT, 2, '0');

  IF fmt = 'prefix_seq' THEN
    period_key := 'all';
  ELSIF fmt = 'prefix_fy_seq' THEN
    start_y := CASE WHEN EXTRACT(MONTH FROM now_ts)::INT >= 4 THEN y ELSE y - 1 END;
    fy := RIGHT(start_y::TEXT, 2) || LPAD(((start_y + 1) % 100)::TEXT, 2, '0');
    period_key := fy;
  ELSIF fmt = 'prefix_ym_seq' THEN
    period_key := y::TEXT || m;
  ELSIF fmt = 'prefix_date_seq' THEN
    period_key := y::TEXT || m || d;
  ELSE
    period_key := y::TEXT;
  END IF;

  IF stored_period IS DISTINCT FROM period_key THEN
    seq := 1;
  END IF;
  next_seq := seq + 1;

  IF fmt = 'prefix_seq' THEN
    invoice_no := prefix || '-' || LPAD(seq::TEXT, pad, '0');
  ELSIF fmt = 'prefix_fy_seq' THEN
    invoice_no := prefix || '-' || period_key || '-' || LPAD(seq::TEXT, pad, '0');
  ELSIF fmt = 'prefix_ym_seq' THEN
    invoice_no := prefix || '-' || period_key || '-' || LPAD(seq::TEXT, pad, '0');
  ELSIF fmt = 'prefix_date_seq' THEN
    invoice_no := prefix || '-' || period_key || '-' || LPAD(seq::TEXT, pad, '0');
  ELSIF fmt = 'prefix_slash_year_seq' THEN
    invoice_no := prefix || '/' || y::TEXT || '/' || LPAD(seq::TEXT, pad, '0');
  ELSE
    invoice_no := prefix || '-' || y::TEXT || '-' || LPAD(seq::TEXT, pad, '0');
  END IF;

  UPDATE invoice_company_settings
  SET
    invoice_next_number = next_seq,
    invoice_numbering_period = period_key,
    updated_at = now_ts
  WHERE company_id = cid;

  RETURN invoice_no;
END;
$$;

REVOKE ALL ON FUNCTION allocate_next_invoice_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION allocate_next_invoice_number() TO authenticated;

INSERT INTO invoice_company_settings (
  company_id,
  invoice_prefix,
  invoice_numbering_format,
  seller_name
)
SELECT
  c.id,
  'RKB',
  'prefix_slash_year_seq',
  c.name
FROM companies c
ON CONFLICT (company_id) DO NOTHING;
