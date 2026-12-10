begin;
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists validation_status text not null default 'validated' check (validation_status in ('pending','validated'));
alter table public.profiles add column if not exists validation_requested_at timestamptz not null default now();
alter table public.profiles add column if not exists notification_preferences jsonb not null default '{"orders":true,"listings":true,"recommendations":false}';
create or replace function public.demo_registration_v4() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb;
begin
 select raw_user_meta_data into m from auth.users where id=new.id;
 new.validation_status:='pending'; new.validation_requested_at:=now();
 new.first_name:=m->>'first_name'; new.last_name:=m->>'last_name';
 new.company_name:=coalesce(nullif(btrim(m->>'company_name'),''),'Compte de démonstration');
 new.siret:=m->>'siret'; new.phone:=m->>'phone'; new.address:=m->>'address'; new.postal_code:=m->>'postal_code'; new.city:=m->>'city';
 if jsonb_typeof(m->'interests')='array' then new.interests:=array(select x from jsonb_array_elements_text(m->'interests') x where x in ('Bois','Métal','Autres')); end if;
 return new;
end $$;
drop trigger if exists demo_registration_v4 on public.profiles;
create trigger demo_registration_v4 before insert on public.profiles for each row execute function public.demo_registration_v4();
revoke update on public.profiles from authenticated;
grant update(first_name,last_name,company_name,siret,phone,address,postal_code,city,description,avatar_url,interests,notification_preferences) on public.profiles to authenticated;
create or replace function public.validate_demo_account() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 update public.profiles set validation_status='validated' where id=auth.uid() and validation_status='pending' and validation_requested_at <= now()-interval '5 seconds';
 if not exists(select 1 from public.profiles where id=auth.uid() and validation_status='validated') then raise exception 'Validation encore en cours, réessayez'; end if;
end $$;
revoke all on function public.validate_demo_account() from public,anon;
grant execute on function public.validate_demo_account() to authenticated;
revoke all on function public.demo_registration_v4() from public,anon,authenticated;
commit;
