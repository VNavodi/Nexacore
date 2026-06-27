-- Demo data: 90 days of trading that ends now. All names and contacts are made up.
-- Needs a registered admin and an otherwise empty database, and changes nothing when there is
-- other data. It is not a Flyway migration on purpose, so real installations never get it.
--
--   docker compose exec -T nexacore-db psql -U nexacore inventorydb < scripts/demo-data.sql
\set ON_ERROR_STOP on
SET client_encoding = 'UTF8';
BEGIN;
-- The app stores local times. This is the default TZ in docker-compose.yml.
SET LOCAL timezone = 'Asia/Colombo';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM app_users WHERE role = 'ADMIN') THEN
        RAISE EXCEPTION 'Register the first user in the app, then run this again';
    END IF;
    IF EXISTS (SELECT 1 FROM products) OR EXISTS (SELECT 1 FROM customers) OR EXISTS (SELECT 1 FROM vendors)
        OR EXISTS (SELECT 1 FROM invoices) OR EXISTS (SELECT 1 FROM purchase_orders)
        OR EXISTS (SELECT 1 FROM tax_rules) OR EXISTS (SELECT 1 FROM webhook_events) THEN
        RAISE EXCEPTION 'The database already has data. Nothing was changed';
    END IF;
END $$;

-- The same data on every run, apart from the dates.
DO $$ BEGIN PERFORM setseed(0.23); END $$;

INSERT INTO tax_rules (name, rate, applies_to, active, created_at, updated_at)
SELECT 'VAT', 18, 'BOTH', TRUE, t, t FROM (SELECT LOCALTIMESTAMP - INTERVAL '91 days' AS t) x;

INSERT INTO customers (name, phone, email, address, created_at, updated_at)
SELECT v.name, v.phone, v.email, v.address, t, t
FROM (VALUES
    ('Lakeside Hotel', '011 555 0101', 'orders@lakesidehotel.example', '14 Lake Road, Kandy'),
    ('Cinnamon Leaf Cafe', '011 555 0102', 'hello@cinnamonleaf.example', '27 Flower Road, Colombo 07'),
    ('Green Valley School', '081 555 0103', 'office@greenvalley.example', '3 Hill Street, Peradeniya'),
    ('Harbour View Apartments', '011 555 0104', 'manager@harbourview.example', '88 Marine Drive, Colombo 03'),
    ('Sunrise Fitness Studio', '011 555 0105', 'info@sunrisefitness.example', '52 High Level Road, Nugegoda'),
    ('Coastal Guest House', '091 555 0106', 'stay@coastalguest.example', '9 Beach Road, Galle'),
    ('Nimal Perera', '077 555 0107', 'nimal.perera@mail.example', '41 Temple Road, Maharagama'),
    ('Ayesha Fernando', '077 555 0108', 'ayesha.fernando@mail.example', '16 Station Road, Moratuwa'),
    ('Kavindu Silva', '071 555 0109', 'kavindu.silva@mail.example', '5 Park Lane, Rajagiriya'),
    ('Tharushi Jayasinghe', '076 555 0110', 'tharushi.j@mail.example', '73 Main Street, Negombo'),
    ('Mohamed Rizwan', '075 555 0111', 'm.rizwan@mail.example', '22 Galle Road, Dehiwala'),
    ('Priya Selvarajah', '077 555 0112', 'priya.s@mail.example', '10 Hospital Road, Jaffna')
) v(name, phone, email, address), (SELECT LOCALTIMESTAMP - INTERVAL '91 days' AS t) x;

INSERT INTO vendors (company_name, phone, email, account_name, bank_name, branch_name, account_number, created_at, updated_at)
SELECT v.*, t, t
FROM (VALUES
    ('Voltline Electronics', '011 555 0201', 'sales@voltline.example', 'Voltline Electronics (Pvt) Ltd', 'Demo Bank', 'Colombo Fort', '0000000201'),
    ('Island Harvest Foods', '011 555 0202', 'orders@islandharvest.example', 'Island Harvest Foods (Pvt) Ltd', 'Demo Bank', 'Pettah', '0000000202'),
    ('HomeCraft Kitchen Supply', '031 555 0203', 'trade@homecraft.example', 'HomeCraft Kitchen Supply', 'Sample Bank', 'Negombo', '0000000203'),
    ('Ceylon Thread Apparel', '011 555 0204', 'wholesale@ceylonthread.example', 'Ceylon Thread Apparel (Pvt) Ltd', 'Sample Bank', 'Ratmalana', '0000000204'),
    ('WellCare Distributors', '011 555 0205', 'orders@wellcare.example', 'WellCare Distributors', 'Demo Bank', 'Nugegoda', '0000000205')
) v, (SELECT LOCALTIMESTAMP - INTERVAL '91 days' AS t) x;

-- popularity: how often it is sold. max_qty: the most in one normal sale.
CREATE TEMP TABLE catalog ON COMMIT DROP AS
SELECT * FROM (VALUES
    ('ELE-001', 'Wireless Mouse',              'electronics', 1450,  2450, 20,  60, 6, 2),
    ('ELE-002', 'Mechanical Keyboard',         'electronics', 7800, 11900,  8,  25, 2, 1),
    ('ELE-003', 'USB-C Charger 30W',           'electronics', 2100,  3650, 20,  55, 7, 2),
    ('ELE-004', 'Bluetooth Speaker',           'electronics', 5200,  8500, 10,  30, 3, 1),
    ('ELE-005', 'Power Bank 10,000 mAh',       'electronics', 3900,  6250, 12,  40, 4, 1),
    ('ELE-006', 'LED Desk Lamp',               'electronics', 2650,  4400, 10,  35, 3, 1),
    ('ELE-007', 'HDMI Cable 2 m',              'electronics',  650,  1350, 25,  80, 4, 2),
    ('GRO-001', 'Ceylon Black Tea 400 g',      'grocery',      780,  1150, 40, 140, 9, 4),
    ('GRO-002', 'Basmati Rice 5 kg',           'grocery',     2350,  2950, 25,  80, 7, 2),
    ('GRO-003', 'Coconut Oil 1 L',             'grocery',      890,  1190, 35, 120, 8, 3),
    ('GRO-004', 'Ground Cinnamon 100 g',       'grocery',      320,   560, 30, 100, 5, 3),
    ('GRO-005', 'Cashew Nuts 250 g',           'grocery',     1150,  1690, 25,  70, 5, 2),
    ('GRO-006', 'Ground Coffee 200 g',         'grocery',      720,  1080, 30,  90, 6, 3),
    ('KIT-001', 'Non-stick Frying Pan 28 cm',  'kitchenware', 3200,  5200, 10,  35, 4, 1),
    ('KIT-002', 'Stainless Steel Pot 5 L',     'kitchenware', 4600,  7400,  8,  25, 3, 1),
    ('KIT-003', 'Chef''s Knife 20 cm',         'kitchenware', 1950,  3450, 12,  40, 3, 1),
    ('KIT-004', 'Bamboo Cutting Board',        'kitchenware', 1100,  1950, 15,  45, 4, 2),
    ('KIT-005', 'Glass Food Container Set',    'kitchenware', 2400,  3950, 12,  40, 4, 2),
    ('KIT-006', 'Ceramic Mug',                 'kitchenware',  420,   850, 30, 100, 6, 4),
    ('APP-001', 'Cotton T-shirt',              'apparel',      950,  1850, 35, 110, 7, 3),
    ('APP-002', 'Polo Shirt',                  'apparel',     1650,  2950, 20,  60, 4, 2),
    ('APP-003', 'Batik Sarong',                'apparel',     1800,  3250, 15,  45, 3, 2),
    ('APP-004', 'Canvas Tote Bag',             'apparel',      480,   990, 25,  80, 4, 2),
    ('APP-005', 'Sports Cap',                  'apparel',      620,  1290, 20,  60, 3, 2),
    ('HEA-001', 'Hand Sanitizer 500 ml',       'health',       540,   890, 30, 100, 6, 3),
    ('HEA-002', 'First Aid Kit',               'health',      2300,  3850, 10,  30, 2, 1),
    ('HEA-003', 'Digital Thermometer',         'health',      1250,  2190, 12,  40, 3, 1),
    ('HEA-004', 'Vitamin C Tablets (60)',      'health',      1400,  2150, 25,  75, 5, 2),
    ('HEA-005', 'Herbal Balm 50 g',            'health',       290,   520, 35, 110, 5, 3),
    ('HEA-006', 'Yoga Mat',                    'health',      2700,  4600,  8,  28, 2, 1),
    ('ELE-008', 'Wired Earphones (old model)', 'electronics',  450,   890, 10,  12, 0, 1)
) c(sku, name, category, cost, price, reorder_level, opening, popularity, max_qty);

INSERT INTO products (name, category, sku, cost_price, selling_price, reorder_level, stock_on_hand, created_at, updated_at)
SELECT name, category, sku, cost, price, reorder_level, 0, t, t
FROM catalog, (SELECT LOCALTIMESTAMP - INTERVAL '91 days' AS t) x ORDER BY sku;

-- Each vendor supplies one category.
CREATE TEMP TABLE supply ON COMMIT DROP AS
SELECT v.id AS vendor_id, p.id AS product_id
FROM products p JOIN vendors v ON v.company_name = CASE p.category
    WHEN 'electronics' THEN 'Voltline Electronics'
    WHEN 'grocery' THEN 'Island Harvest Foods'
    WHEN 'kitchenware' THEN 'HomeCraft Kitchen Supply'
    WHEN 'apparel' THEN 'Ceylon Thread Apparel'
    ELSE 'WellCare Distributors' END
WHERE p.sku <> 'ELE-008';

INSERT INTO vendor_supplied_products (vendor_id, product_name, category)
SELECT s.vendor_id, p.name, INITCAP(p.category) FROM supply s JOIN products p ON p.id = s.product_id ORDER BY p.sku;

-- The same as StockService.changeStock().
CREATE FUNCTION pg_temp.change_stock(p_product bigint, p_qty int, p_type text, p_ref text, p_notes text, p_user text, p_at timestamp)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE after_qty int;
BEGIN
    UPDATE products SET stock_on_hand = stock_on_hand + p_qty, updated_at = p_at WHERE id = p_product
    RETURNING stock_on_hand INTO after_qty;
    IF after_qty < 0 THEN
        RAISE EXCEPTION 'Stock of product % would be negative', p_product;
    END IF;
    INSERT INTO stock_movements (product_id, type, quantity, stock_after, reference, notes, username, created_at)
    VALUES (p_product, p_type, p_qty, after_qty, p_ref, p_notes, p_user, p_at);
END $$;

CREATE FUNCTION pg_temp.create_order(p_vendor bigint, p_status text, p_at timestamp, p_expected date)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE order_id bigint;
BEGIN
    INSERT INTO purchase_orders (supplier, vendor_id, order_date, expected_delivery_date, delivery_address, payment_terms,
        internal_notes, supplier_instructions, terms_and_conditions, status, tax_rate, tax_label, created_at, updated_at)
    SELECT company_name, id, p_at::date, p_expected, 'Main warehouse', 'Net 30', '', 'Deliver between 9 am and 4 pm', '',
        p_status, 18, 'VAT 18%', p_at, p_at
    FROM vendors WHERE id = p_vendor RETURNING id INTO order_id;

    INSERT INTO purchase_order_lines (purchase_order_id, product_id, item_name, ordered_qty, unit_cost, expected_date)
    SELECT order_id, p.id, p.name, CEIL(p.reorder_level * 3 / 5.0) * 5, p.cost_price, p_expected
    FROM supply s JOIN products p ON p.id = s.product_id
    WHERE s.vendor_id = p_vendor AND p.stock_on_hand <= p.reorder_level * 1.5
    ORDER BY p.id;

    UPDATE purchase_orders o SET po_number = 'PO-' || LPAD(o.id::text, 5, '0'), subtotal = l.net,
        tax = ROUND(l.net * 0.18, 2), grand_total = l.net + ROUND(l.net * 0.18, 2)
    FROM (SELECT SUM(ordered_qty * unit_cost) AS net FROM purchase_order_lines WHERE purchase_order_id = order_id) l
    WHERE o.id = order_id;
    RETURN order_id;
END $$;

DO $$
DECLARE
    admin_name text := (SELECT username FROM app_users WHERE role = 'ADMIN' ORDER BY id LIMIT 1);
    sale_day date;
    days_ago int;
    opens timestamp;
    closes timestamp;
    sold_at timestamp;
    sales int;
    source_name text;
    buyer customers%ROWTYPE;
    buyer_name text;
    is_business boolean;
    inv_id bigint;
    inv_number text;
    net numeric;
    tax_amount numeric;
    order_no int := 1000;
    payload jsonb;
    r record;
BEGIN
    FOR r IN SELECT p.id, c.opening FROM products p JOIN catalog c USING (sku) ORDER BY p.id LOOP
        PERFORM pg_temp.change_stock(r.id, r.opening, 'OPENING', NULL, NULL, admin_name, LOCALTIMESTAMP - INTERVAL '91 days');
    END LOOP;

    FOR days_ago IN REVERSE 90..0 LOOP
        sale_day := CURRENT_DATE - days_ago;
        opens := sale_day + TIME '09:00';
        closes := LEAST(sale_day + TIME '20:00', LOCALTIMESTAMP);
        IF closes <= opens THEN
            opens := sale_day;
        END IF;

        -- Deliveries that are due, then new orders for what runs low.
        FOR r IN SELECT o.id AS order_id, o.po_number, l.product_id, l.ordered_qty
                 FROM purchase_orders o JOIN purchase_order_lines l ON l.purchase_order_id = o.id
                 WHERE o.status = 'ORDERED' AND o.expected_delivery_date <= sale_day ORDER BY o.id, l.product_id LOOP
            PERFORM pg_temp.change_stock(r.product_id, r.ordered_qty, 'PURCHASE', r.po_number, NULL, admin_name, opens);
        END LOOP;
        UPDATE purchase_order_lines l SET received_qty = ordered_qty FROM purchase_orders o
        WHERE o.id = l.purchase_order_id AND o.status = 'ORDERED' AND o.expected_delivery_date <= sale_day;
        UPDATE purchase_orders SET status = 'COMPLETED', updated_at = opens
        WHERE status = 'ORDERED' AND expected_delivery_date <= sale_day;

        FOR r IN SELECT s.vendor_id FROM supply s JOIN products p ON p.id = s.product_id
                 WHERE p.stock_on_hand <= p.reorder_level * 0.6
                   AND NOT EXISTS (SELECT 1 FROM purchase_orders o WHERE o.vendor_id = s.vendor_id AND o.status = 'ORDERED')
                 GROUP BY s.vendor_id ORDER BY s.vendor_id LOOP
            PERFORM pg_temp.create_order(r.vendor_id, 'ORDERED', opens, sale_day + 4 + FLOOR(random() * 5)::int);
        END LOOP;

        -- Business grows a little, and weekends are busier.
        sales := 2 + FLOOR(random() * 3) + (90 - days_ago) / 40
            + CASE WHEN EXTRACT(ISODOW FROM sale_day) >= 6 THEN 2 ELSE 0 END;
        FOR n IN 1..sales LOOP
            sold_at := opens + (closes - opens) * ((n - random()) / sales);
            -- The POS was connected a month ago.
            source_name := CASE WHEN days_ago <= 30 AND random() < 0.25
                THEN CASE WHEN random() < 0.5 THEN 'POS' ELSE 'WEBSITE' END END;

            buyer := NULL;
            IF source_name IS DISTINCT FROM 'POS' AND random() < 0.75 THEN
                SELECT * INTO buyer FROM customers ORDER BY random() LIMIT 1;
            END IF;
            is_business := buyer.id <= (SELECT MIN(id) + 5 FROM customers) AND source_name IS NULL;
            buyer_name := COALESCE(buyer.name, source_name || ' customer', 'Walk-in customer');

            CREATE TEMP TABLE basket ON COMMIT DROP AS
            SELECT p.id, p.sku, p.name, p.selling_price AS price, p.cost_price AS cost, b.qty,
                   CASE WHEN is_business AND b.qty >= 5 THEN 5 ELSE 0 END::numeric AS discount
            FROM (SELECT c.sku, (1 + FLOOR(random() * c.max_qty)::int) * CASE WHEN is_business THEN 2 ELSE 1 END AS qty
                  FROM catalog c WHERE c.popularity > 0
                  ORDER BY power(random(), 1.0 / c.popularity) DESC LIMIT 1 + FLOOR(random() * 4)::int) b
            JOIN products p ON p.sku = b.sku
            WHERE p.stock_on_hand >= b.qty;

            IF EXISTS (SELECT 1 FROM basket) THEN
                SELECT SUM(ROUND(price * qty * (100 - discount) / 100, 2)) INTO net FROM basket;
                tax_amount := ROUND(net * 0.18, 2);
                inv_number := 'INV-' || LPAD(nextval('invoice_number_seq')::text, 5, '0');

                INSERT INTO invoices (customer_name, customer_id, invoice_number, invoice_date, subtotal, tax, tax_label,
                    grand_total, status, stock_applied, created_at)
                SELECT buyer_name, buyer.id, inv_number, sale_day, SUM(price * qty), tax_amount, 'VAT 18%',
                    net + tax_amount, 'CONFIRMED', TRUE, sold_at
                FROM basket RETURNING id INTO inv_id;

                INSERT INTO invoice_items (invoice_id, product_id, sku_number, item_name, qty, unit_price, cost_price, discount, line_total)
                SELECT inv_id, id, sku, name, qty, price, cost, discount, ROUND(price * qty * (100 - discount) / 100, 2)
                FROM basket ORDER BY id;

                PERFORM pg_temp.change_stock(b.id, -b.qty, 'SALE', inv_number, NULL,
                    CASE WHEN source_name IS NULL THEN admin_name ELSE 'system' END, sold_at)
                FROM (SELECT * FROM basket ORDER BY id) b;

                IF source_name IS NOT NULL THEN
                    order_no := order_no + 1;
                    SELECT jsonb_strip_nulls(jsonb_build_object('orderId', order_no::text, 'source', source_name,
                        'customerName', buyer.name, 'customerEmail', buyer.email,
                        'items', jsonb_agg(jsonb_build_object('sku', sku, 'quantity', qty, 'unitPrice', price) ORDER BY id),
                        'paymentStatus', 'PAID', 'totalAmount', net + tax_amount, 'currencyCode', 'LKR',
                        'timestamp', FLOOR(EXTRACT(EPOCH FROM sold_at AT TIME ZONE 'Asia/Colombo') * 1000)::bigint))
                    INTO payload FROM basket;
                    INSERT INTO webhook_events (idempotency_key, payload, source, external_order_id, status, invoice_id,
                        retry_count, created_at, processed_at)
                    VALUES (source_name || ':' || order_no, payload::text, source_name, order_no::text, 'SUCCESS', inv_id,
                        0, sold_at, sold_at + INTERVAL '1 second');
                ELSIF days_ago IN (61, 24, 6) AND n = 1 THEN
                    -- A sale that was cancelled right after it was made.
                    PERFORM pg_temp.change_stock(b.id, b.qty, 'SALE_CANCELLED', inv_number, NULL, admin_name, sold_at + INTERVAL '4 minutes')
                    FROM (SELECT * FROM basket ORDER BY id) b;
                    UPDATE invoices SET status = 'CANCELLED', cancelled_at = sold_at + INTERVAL '4 minutes', cancelled_by = admin_name
                    WHERE id = inv_id;
                END IF;
            END IF;
            DROP TABLE basket;
        END LOOP;

        -- Stock corrections.
        FOR r IN SELECT p.id, a.qty, a.notes
                 FROM (VALUES (70, 'KIT-006', -4, 'damaged: Broken in the storeroom'),
                              (45, 'GRO-004', 6, 'found: Found during the monthly count'),
                              (33, 'ELE-008', -12, 'other: Discontinued, returned to the vendor'),
                              (15, 'HEA-001', -3, 'damaged: Leaking bottles'),
                              (4, 'APP-001', -2, 'audit: Missing at the monthly count')) a(day, sku, qty, notes)
                 JOIN products p USING (sku) WHERE a.day = days_ago LOOP
            PERFORM pg_temp.change_stock(r.id, r.qty, 'ADJUSTMENT', NULL, r.notes, admin_name, closes);
        END LOOP;
    END LOOP;

    UPDATE products SET active = FALSE WHERE sku = 'ELE-008';

    -- One open order that arrived in part: half of its first line.
    SELECT o.id AS order_id, o.po_number, l.id AS line_id, l.product_id, l.ordered_qty / 2 AS qty INTO r
    FROM purchase_orders o JOIN purchase_order_lines l ON l.purchase_order_id = o.id
    WHERE o.status = 'ORDERED' ORDER BY o.id, l.id LIMIT 1;
    IF FOUND THEN
        PERFORM pg_temp.change_stock(r.product_id, r.qty, 'PURCHASE', r.po_number, NULL, admin_name, LOCALTIMESTAMP);
        UPDATE purchase_order_lines SET received_qty = r.qty WHERE id = r.line_id;
        UPDATE purchase_orders SET status = 'PARTIAL', updated_at = LOCALTIMESTAMP WHERE id = r.order_id;
    END IF;

    -- And a draft, for a vendor with nothing on the way.
    FOR r IN SELECT s.vendor_id FROM supply s JOIN products p ON p.id = s.product_id
             WHERE p.stock_on_hand <= p.reorder_level * 1.5
               AND NOT EXISTS (SELECT 1 FROM purchase_orders o WHERE o.vendor_id = s.vendor_id AND o.status IN ('ORDERED', 'PARTIAL'))
             GROUP BY s.vendor_id ORDER BY s.vendor_id LIMIT 1 LOOP
        PERFORM pg_temp.create_order(r.vendor_id, 'DRAFT', LOCALTIMESTAMP, CURRENT_DATE + 7);
    END LOOP;
END $$;

-- Orders on the Integrations page that a person has to look at, with the app's own messages.
INSERT INTO webhook_events (idempotency_key, payload, source, external_order_id, status, conflict_type, error_message,
    retry_count, created_at, processed_at, resolved_by)
SELECT o.source || ':' || o.order_id,
    jsonb_build_object('orderId', o.order_id, 'source', o.source, 'customerName', o.customer,
        'items', jsonb_build_array(jsonb_build_object('sku', o.sku, 'quantity', o.qty)),
        'paymentStatus', 'PAID', 'totalAmount', o.total, 'currencyCode', 'LKR')::text,
    o.source, o.order_id, o.status, o.conflict, o.message, 0, LOCALTIMESTAMP - o.age,
    CASE WHEN o.status = 'DISMISSED' THEN LOCALTIMESTAMP - o.age + INTERVAL '40 minutes' END,
    CASE WHEN o.status = 'DISMISSED' THEN (SELECT username FROM app_users WHERE role = 'ADMIN' ORDER BY id LIMIT 1) END
FROM (
    SELECT 'WEBSITE' AS source, '2001' AS order_id, 'Dilani Wickrama' AS customer, 'ELE-999' AS sku, 1 AS qty, 4500.00 AS total,
        'DISMISSED' AS status, 'CANNOT_SELL' AS conflict, 'Product not found with sku: ELE-999' AS message, INTERVAL '9 days' AS age
    UNION ALL
    SELECT 'WEBSITE', '2002', 'Ruwan Bandara', sku, stock_on_hand + 5, ROUND(selling_price * (stock_on_hand + 5) * 1.18, 2),
        'CONFLICT', 'CANNOT_SELL', FORMAT('Not enough stock for %s (%s): %s available, %s needed', name, sku, stock_on_hand, stock_on_hand + 5),
        INTERVAL '50 minutes'
    FROM products WHERE id = (SELECT id FROM products WHERE active ORDER BY stock_on_hand, id LIMIT 1)
    UNION ALL
    SELECT 'POS', '2003', 'Sahan Gunawardena', sku, 2, ROUND(selling_price * 2, 2),
        'CONFLICT', 'TOTAL_MISMATCH', FORMAT('The order''s total is %s but the invoice would be %s',
            ROUND(selling_price * 2, 2), ROUND(selling_price * 2 * 1.18, 2)), INTERVAL '25 minutes'
    FROM products WHERE sku = 'APP-002'
) o ORDER BY o.order_id;

-- Counts as already emailed, so that loading this does not send a low stock email.
UPDATE products SET low_stock_notified = TRUE WHERE active AND stock_on_hand <= reorder_level;

COMMIT;
