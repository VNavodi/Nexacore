-- One row for every stock change. The quantities of a product always add up to its stock.
CREATE TABLE stock_movements (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id),
    type VARCHAR(20) NOT NULL,
    quantity INTEGER NOT NULL,
    stock_after INTEGER NOT NULL,
    reference VARCHAR(100),
    notes TEXT,
    username VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL
);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id, id);

INSERT INTO stock_movements (product_id, type, quantity, stock_after, notes, username, created_at)
SELECT id, 'OPENING', stock_on_hand, stock_on_hand, 'Stock when movement history began', 'system', CURRENT_TIMESTAMP
FROM products WHERE stock_on_hand <> 0;

ALTER TABLE products ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

-- Invoices made before this version never reduced stock, so cancelling them must not return any.
ALTER TABLE invoices ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED';
ALTER TABLE invoices ADD COLUMN stock_applied BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE invoices ADD COLUMN cancelled_at TIMESTAMP;
ALTER TABLE invoices ADD COLUMN cancelled_by VARCHAR(100);
CREATE SEQUENCE invoice_number_seq;

ALTER TABLE invoice_items ADD COLUMN product_id BIGINT REFERENCES products(id);
CREATE INDEX idx_invoice_items_product ON invoice_items(product_id);
UPDATE invoice_items i SET product_id = p.id FROM products p WHERE p.sku = i.sku_number;

-- Link old purchase orders where the name matches exactly one vendor or product.
ALTER TABLE purchase_orders ADD COLUMN vendor_id BIGINT REFERENCES vendors(id);
CREATE INDEX idx_purchase_orders_vendor ON purchase_orders(vendor_id);
UPDATE purchase_orders o SET vendor_id = v.id
FROM (SELECT MIN(id) AS id, LOWER(TRIM(company_name)) AS name FROM vendors GROUP BY 2 HAVING COUNT(*) = 1) v
WHERE LOWER(TRIM(o.supplier)) = v.name;

ALTER TABLE purchase_order_lines ADD COLUMN product_id BIGINT REFERENCES products(id);
CREATE INDEX idx_purchase_order_lines_product ON purchase_order_lines(product_id);
UPDATE purchase_order_lines l SET product_id = p.id
FROM (SELECT MIN(id) AS id, LOWER(TRIM(name)) AS name FROM products GROUP BY 2 HAVING COUNT(*) = 1) p
WHERE LOWER(TRIM(l.item_name)) = p.name;
