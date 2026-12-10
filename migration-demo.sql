update public.profiles set company_name='Compte de démonstration' where coalesce(btrim(company_name),'')='';
create or replace function public.demo_profile_company() returns trigger language plpgsql set search_path='' as $$
begin
 if coalesce(btrim(new.company_name),'')='' then new.company_name:='Compte de démonstration'; end if;
 return new;
end $$;
drop trigger if exists demo_profile_company on public.profiles;
create trigger demo_profile_company before insert or update on public.profiles for each row execute function public.demo_profile_company();
-- Create a dedicated demo seller through the Auth dashboard FIRST:
-- Authentication > Users > Add user > Create new user
-- email: vendeur-demo@example.com, auto confirm enabled.
-- Then run this block (safe to rerun).
do $$
declare seller uuid; item record; lid uuid;
begin
 select id into seller from auth.users where email='vendeur-demo@example.com';
 if seller is null then raise exception 'Créez le compte vendeur-demo@example.com avant de lancer ce script'; end if;
 update public.profiles set company_name='Atelier Démo',city='Melun',postal_code='77000' where id=seller;
 for item in select * from (values
 ('Chutes de chêne massif','bois','Chêne','60 × 20 × 3 cm',12::numeric,'piece',4::numeric,'/assets/usine-stock-de-bois.jpeg'),
 ('Barres en acier','metal','Acier','Longueur 1 m',20::numeric,'piece',3::numeric,'/assets/stock-barre-de-metal.jpeg'),
 ('Copeaux métalliques','metal','Métal','Petits copeaux',50::numeric,'kg',1::numeric,'/assets/copeaux-de-metal.jpeg')
 ) as t(title,slug,material,dimensions,qty,unit,price,photo) loop
 if not exists(select 1 from public.listings where seller_id=seller and title=item.title) then
 insert into public.listings(seller_id,category_id,title,description,material,dimensions,condition,quantity,unit,unit_price,city,postal_code)
 values(seller,(select id from public.categories where slug=item.slug),item.title,'Annonce fictive de démonstration',item.material,item.dimensions,'good',item.qty,item.unit,item.price,'Melun','77000') returning id into lid;
 insert into public.listing_images(listing_id,image_url,position) values(lid,item.photo,0);
 end if;
 end loop;
end $$;
