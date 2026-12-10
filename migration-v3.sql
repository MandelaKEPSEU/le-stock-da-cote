begin;
alter table public.profiles add column if not exists interests text[] not null default '{}';
do $$
declare seller uuid; item record; lid uuid;
begin
 select id into seller from auth.users where email='vendeur-demo@example.com';
 if seller is null then raise exception 'Compte vendeur demo introuvable'; end if;
 update public.listings set material='Acier' where seller_id=seller and title='Copeaux métalliques' and material='Métal';
 for item in select * from (values
('Chutes de hêtre massif','bois','Hêtre','40 × 15 × 3 cm','very_good',25,'piece',2.5,'Vaux-le-Pénil','77000','usine-stock-de-bois'),
('Panneaux de contreplaqué','bois','Contreplaqué','120 × 60 × 1,8 cm','good',15,'piece',8,'Savigny-le-Temple','77176','usine-stock-de-bois'),
('Tasseaux en pin','bois','Pin','200 × 4 × 4 cm','new',40,'piece',1.5,'Dammarie-les-Lys','77190','usine-stock-de-bois'),
('Planches de noyer','bois','Noyer','90 × 20 × 4 cm','very_good',8,'piece',12,'Fontainebleau','77300','usine-stock-de-bois'),
('Chutes de panneaux MDF','bois','MDF','50 × 40 × 1,6 cm','good',20,'piece',3,'Le Mée-sur-Seine','77350','usine-stock-de-bois'),
('Profilés en aluminium','metal','Aluminium','Section 30 × 30 mm','new',30,'m',4.5,'Vert-Saint-Denis','77240','stock-barre-de-metal'),
('Plaques en acier inoxydable','metal','Inox','60 × 40 × 0,2 cm','very_good',10,'piece',15,'Lieusaint','77127','stock-barre-de-metal'),
('Chutes de tubes métalliques','metal','Acier galvanisé','80 cm, diamètre 40 mm','used',18,'piece',5,'Cesson','77240','stock-barre-de-metal'),
('Chutes de cuivre','metal','Cuivre','Fragments de 2 à 10 cm','good',12,'kg',6,'Melun','77000','copeaux-de-metal'),
('Chutes de plaques PVC','autres','PVC','50 × 30 × 0,5 cm','good',14,'piece',3.5,'Moissy-Cramayel','77550','usine-stockage'),
('Chutes de plexiglas','autres','PMMA','40 × 30 × 0,4 cm','very_good',9,'piece',7,'Réau','77550','usine-stockage'),
('Chutes de bois de palettes','bois','Sapin','80 × 10 × 2 cm','used',30,'piece',0,'Saint-Fargeau-Ponthierry','77310','usine-stock-de-bois')
 ) as t(title,slug,material,dimensions,etat,qty,unit,price,city,cp,photo) loop
 if not exists(select 1 from public.listings where seller_id=seller and title=item.title) then
 insert into public.listings(seller_id,category_id,title,description,material,dimensions,condition,quantity,unit,unit_price,city,postal_code)
 values(seller,(select id from public.categories where slug=item.slug),item.title,'Lot fictif de démonstration : '||item.material||'. Dimensions : '||item.dimensions||'. Photo illustrative.',item.material,item.dimensions,item.etat,item.qty,item.unit,item.price,item.city,item.cp) returning id into lid;
 insert into public.listing_images(listing_id,image_url,position) values(lid,'/assets/'||item.photo||'.jpeg',0);
 end if;
 end loop;
end $$;
commit;
