-- webhook_events now holds the orders received from the POS or website, and the invoice made from each.
ALTER TABLE webhook_events RENAME COLUMN internal_order_id TO invoice_id;
ALTER TABLE webhook_events RENAME COLUMN last_retry_at TO next_retry_at;
ALTER TABLE webhook_events DROP COLUMN event_type;
ALTER TABLE webhook_events ADD COLUMN conflict_type VARCHAR(30);
ALTER TABLE webhook_events ADD COLUMN resolved_by VARCHAR(100);

-- Until now an order was only stored and marked as successful. No invoice was made and stock did not change.
-- The key is changed so that the POS can send such an order again.
UPDATE webhook_events SET
    status = 'LEGACY',
    idempotency_key = 'legacy-' || id,
    invoice_id = NULL,
    next_retry_at = NULL,
    error_message = 'Received before orders created invoices. Stock was not changed.';

ALTER TABLE webhook_events ADD CONSTRAINT fk_webhook_events_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id);
CREATE UNIQUE INDEX uk_webhook_events_order ON webhook_events(source, external_order_id) WHERE status <> 'LEGACY';
CREATE INDEX idx_webhook_events_state ON webhook_events(status, next_retry_at);

-- Left over from the unfinished integration. Nothing ever used their contents:
-- stock_reservations and sync_conflicts were never filled, and sync_logs only said that storing an order worked.
DROP TABLE sync_conflicts;
DROP TABLE stock_reservations;
DROP TABLE sync_logs;

-- True from the low stock email until the stock is above the reorder level again.
ALTER TABLE products ADD COLUMN low_stock_notified BOOLEAN NOT NULL DEFAULT FALSE;

-- Alerts go to the admin instead of the placeholder address, which does not exist.
UPDATE application_settings SET notification_email = LEFT(u.email, 150)
FROM app_users u
WHERE u.id = (SELECT MIN(id) FROM app_users) AND notification_email = 'admin@nexacore.local';
