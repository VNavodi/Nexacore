CREATE TABLE customers (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    email VARCHAR(255),
    address VARCHAR(500),
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- invoices.customer_name stays as the name printed on the invoice.
ALTER TABLE invoices ADD COLUMN customer_id BIGINT REFERENCES customers(id);
CREATE INDEX idx_invoices_customer ON invoices(customer_id);
CREATE INDEX idx_invoices_date ON invoices(invoice_date);

-- The tax that applied when the record was saved, so that later rule changes do not alter it.
ALTER TABLE invoices ADD COLUMN tax NUMERIC(15, 2) NOT NULL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN tax_label VARCHAR(500);
ALTER TABLE purchase_orders ADD COLUMN tax_rate NUMERIC(7, 2) NOT NULL DEFAULT 10;
ALTER TABLE purchase_orders ALTER COLUMN tax_rate DROP DEFAULT;
ALTER TABLE purchase_orders ADD COLUMN tax_label VARCHAR(500);
UPDATE purchase_orders SET tax_label = 'Tax 10%';

-- Null for sales made before costs were recorded: their profit is not known.
ALTER TABLE invoice_items ADD COLUMN cost_price NUMERIC(15, 2);

-- Until now tax rules were stored but never used, and "applies to" was free text.
-- Old rules are switched off so that upgrading does not start charging tax by itself.
ALTER TABLE tax_rules ALTER COLUMN rate TYPE NUMERIC(5, 2);
UPDATE tax_rules SET applies_to = 'BOTH', active = FALSE;
ALTER TABLE tax_rules ALTER COLUMN applies_to SET NOT NULL;
ALTER TABLE tax_rules ADD CONSTRAINT chk_tax_rules_applies_to CHECK (applies_to IN ('SALES', 'PURCHASES', 'BOTH'));

-- Settings: add what is printed on documents and remove options that nothing used.
ALTER TABLE application_settings ADD COLUMN phone VARCHAR(50);
ALTER TABLE application_settings ADD COLUMN address VARCHAR(500);
ALTER TABLE application_settings
    DROP COLUMN language,
    DROP COLUMN timezone,
    DROP COLUMN backup_enabled,
    DROP COLUMN sync_enabled;
UPDATE application_settings s SET company_name = LEFT(u.company_name, 150)
FROM app_users u
WHERE u.id = (SELECT MIN(id) FROM app_users) AND TRIM(u.company_name) <> '' AND s.company_name = 'Nexacore';

-- The items screen saved a blank reorder level as 0. Null now means "use the level from settings".
UPDATE products SET reorder_level = NULL WHERE reorder_level = 0;
