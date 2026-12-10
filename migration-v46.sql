BEGIN;
-- Remove public access to other companies' profiles.
REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
-- Preserve the existing view signature for compatibility, but never return a buyer name.
CREATE OR REPLACE VIEW public.my_sales AS
SELECT i.id, i.order_id, o.order_number, i.seller_id, i.listing_id,
       i.listing_title, i.material, i.unit, i.quantity, i.unit_price,
       i.subtotal, i.seller_delivery_fee,
       i.subtotal - i.seller_delivery_fee AS net_amount,
       o.status, o.payment_status, o.created_at,
       NULL::text AS buyer_company,
       o.delivery_city AS buyer_city,
       o.delivery_postal_code AS buyer_postal_code
FROM public.order_items i
JOIN public.orders o ON o.id = i.order_id
WHERE i.seller_id = auth.uid();
REVOKE ALL ON public.my_sales FROM PUBLIC, anon;
GRANT SELECT ON public.my_sales TO authenticated;
COMMIT;
