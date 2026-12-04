-- Delivery details are copied onto the order so receipts survive product deletion;
-- test_mode separates simulated sales from real Stripe payments.
ALTER TABLE orders
  ADD COLUMN delivery_url text,
  ADD COLUMN delivery_note text,
  ADD COLUMN test_mode boolean NOT NULL DEFAULT false;

UPDATE orders SET test_mode = true WHERE stripe_session_id IS NULL;

UPDATE orders o SET delivery_url = p.delivery_url, delivery_note = p.delivery_note
FROM products p WHERE p.id = o.product_id;
