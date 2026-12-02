-- Generated payment receipts + tax invoices (numbering + snapshot payload).

CREATE TABLE IF NOT EXISTS payment_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  doc_kind VARCHAR(20) NOT NULL CHECK (doc_kind IN ('receipt', 'tax_invoice')),
  doc_number VARCHAR(40) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, doc_number)
);

CREATE INDEX IF NOT EXISTS idx_payment_documents_lead
  ON payment_documents(company_id, lead_id, issued_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_documents_payment
  ON payment_documents(payment_id)
  WHERE payment_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS payment_document_sequences (
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  doc_kind VARCHAR(20) NOT NULL CHECK (doc_kind IN ('receipt', 'tax_invoice')),
  year_key INT NOT NULL,
  last_value INT NOT NULL DEFAULT 0,
  PRIMARY KEY (company_id, doc_kind, year_key)
);

ALTER TABLE payment_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_document_sequences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_documents_select ON payment_documents;
CREATE POLICY payment_documents_select ON payment_documents FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS payment_documents_insert ON payment_documents;
CREATE POLICY payment_documents_insert ON payment_documents FOR INSERT TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (
      has_authority('record_payment')
      OR has_authority('verify_payment')
      OR has_authority('view_payment_queues')
      OR has_authority('full_access')
    )
  );

DROP POLICY IF EXISTS payment_documents_update ON payment_documents;
CREATE POLICY payment_documents_update ON payment_documents FOR UPDATE TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (
      has_authority('record_payment')
      OR has_authority('verify_payment')
      OR has_authority('full_access')
    )
  );

DROP POLICY IF EXISTS payment_doc_seq_select ON payment_document_sequences;
CREATE POLICY payment_doc_seq_select ON payment_document_sequences FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS payment_doc_seq_all ON payment_document_sequences;
CREATE POLICY payment_doc_seq_all ON payment_document_sequences FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

GRANT SELECT, INSERT, UPDATE ON payment_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE ON payment_document_sequences TO authenticated;
