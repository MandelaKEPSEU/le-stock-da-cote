-- Créer d'abord demo-client@example.com dans Authentication > Users (Auto Confirm).
begin;
create or replace view public.my_sales as
select i.id,i.order_id,o.order_number,i.seller_id,i.listing_id,i.listing_title,i.material,i.unit,i.quantity,i.unit_price,i.subtotal,i.seller_delivery_fee,i.subtotal-i.seller_delivery_fee as net_amount,o.status,o.payment_status,o.created_at,p.company_name as buyer_company
from public.order_items i join public.orders o on o.id=i.order_id join public.profiles p on p.id=o.buyer_id where i.seller_id=auth.uid();
grant select on public.my_sales to authenticated;
do $$
declare a uuid; b uuid; oid uuid; n int; l record; buyer uuid; seller uuid; amount numeric; st text;
begin
select id into a from auth.users where email='demo-client@example.com';
select id into b from auth.users where email='vendeur-demo@example.com';
if a is null or b is null then raise exception 'Créer les deux comptes de démonstration avant exécution'; end if;
update public.profiles set company_name='Atelier Horizon Démo',city='Melun',postal_code='77000',validation_status='validated' where id=a;
update public.profiles set validation_status='validated' where id=b;
if not exists(select 1 from public.orders where delivery_address='10 rue Démo V43' and buyer_id in(a,b)) then
for n in 1..20 loop
buyer:=case when n<=10 then a else b end; seller:=case when n<=10 then b else a end;
select * into l from public.listings where seller_id=b order by title offset ((n-1)%greatest(1,(select count(*)::int from public.listings where seller_id=b))) limit 1;
if l.id is null then raise exception 'Catalogue de démonstration vide'; end if;
amount:=round(l.unit_price*(1+n%4),2); st:=(array['confirmed','preparing','shipped','delivered'])[1+n%4];
insert into public.orders(buyer_id,subtotal,delivery_fee,buyer_delivery_fee,seller_delivery_fee,total,delivery_address,delivery_postal_code,delivery_city,status,payment_status,created_at) values(buyer,amount,20,10,10,amount+10,'10 rue Démo V43','77000','Melun',st,'simulated',now()-n*interval '1 day') returning id into oid;
insert into public.order_items(order_id,listing_id,seller_id,listing_title,material,unit,quantity,unit_price,subtotal,seller_delivery_fee) values(oid,case when seller=b then l.id else null end,seller,l.title,l.material,l.unit,1+n%4,l.unit_price,amount,10);
end loop;
end if;
update public.listing_images i set image_url='/assets/cuivre.jpeg' from public.listings l where i.listing_id=l.id and l.seller_id=b and l.title='Chutes de cuivre' and i.storage_path is null;
end $$;
commit;
