-- User roles. In a database that already has users, the oldest one becomes the admin.
ALTER TABLE app_users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'STAFF';
ALTER TABLE app_users ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;
UPDATE app_users SET role = 'ADMIN' WHERE id = (SELECT MIN(id) FROM app_users);
ALTER TABLE app_users ALTER COLUMN role DROP DEFAULT;
ALTER TABLE app_users ADD CONSTRAINT chk_app_users_role CHECK (role IN ('ADMIN', 'MANAGER', 'STAFF'));

-- Each SKU may be used once. Stop with a clear list instead of changing the user's data.
DO $$
DECLARE
    duplicates TEXT;
BEGIN
    SELECT string_agg(sku, ', ') INTO duplicates
    FROM (SELECT sku FROM products WHERE sku IS NOT NULL GROUP BY sku HAVING COUNT(*) > 1) d;
    IF duplicates IS NOT NULL THEN
        RAISE EXCEPTION 'These SKUs are used by more than one product: %. Give each product its own SKU, then start again.', duplicates;
    END IF;
END $$;
ALTER TABLE products ADD CONSTRAINT uk_products_sku UNIQUE (sku);

-- Store money exactly instead of as floating point.
ALTER TABLE products
    ALTER COLUMN cost_price TYPE NUMERIC(15, 2),
    ALTER COLUMN selling_price TYPE NUMERIC(15, 2);
ALTER TABLE purchase_orders
    ALTER COLUMN subtotal TYPE NUMERIC(15, 2),
    ALTER COLUMN tax TYPE NUMERIC(15, 2),
    ALTER COLUMN grand_total TYPE NUMERIC(15, 2);
ALTER TABLE purchase_order_lines
    ALTER COLUMN unit_cost TYPE NUMERIC(15, 2);
