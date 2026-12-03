-- ZORIVA: Supabase > SQL Editor ga to'liq joylab "Run" bosing.

create table if not exists public.docs (
  path  text primary key,
  coll  text not null,
  data  jsonb  not null default '{}'::jsonb,
  ts    bigint not null default 0,
  owner uuid   not null default auth.uid()
);
create index if not exists docs_coll_ts on public.docs (coll, ts);

alter table public.docs enable row level security;
alter table public.docs replica identity full;

-- Yozuv ichidagi egasi maydoni soxta bo'lmasligi uchun tekshiruv
create or replace function public.docs_valid(c text, d jsonb) returns boolean
language sql stable as $$
  select case
    when c in ('videos','stories','comments','likes','clikes') then d->>'uid' = auth.uid()::text
    when c = 'follows' then d->>'from' = auth.uid()::text
    when c = 'reads'   then d->>'uid'  = auth.uid()::text
    when c = 'inbox'   then d->>'from' = auth.uid()::text
                         and (d->>'a' = auth.uid()::text or d->>'b' = auth.uid()::text)
    when c like 'chats/%' then position(auth.uid()::text in c) > 0 and d->>'from' = auth.uid()::text
    else true end
$$;

drop policy if exists docs_read   on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;

-- O'qish: suhbatlar faqat ishtirokchilarga, "inbox" va "reads" faqat egasiga
create policy docs_read on public.docs for select to authenticated using (
  case
    when coll like 'chats/%' then position(auth.uid()::text in coll) > 0
    when coll = 'inbox'      then data->>'a' = auth.uid()::text or data->>'b' = auth.uid()::text
    when coll = 'reads'      then owner = auth.uid()
    else true end
);
create policy docs_insert on public.docs for insert to authenticated
  with check (owner = auth.uid() and public.docs_valid(coll, data));
create policy docs_update on public.docs for update to authenticated
  using (owner = auth.uid() or (coll = 'inbox' and (data->>'a' = auth.uid()::text or data->>'b' = auth.uid()::text)))
  with check (public.docs_valid(coll, data));
create policy docs_delete on public.docs for delete to authenticated using (owner = auth.uid());

-- Real vaqt yangilanishlari
alter publication supabase_realtime add table public.docs;

-- Video va rasmlar uchun ochiq bucket (bitta fayl 50 MB gacha)
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800) on conflict (id) do nothing;

drop policy if exists "media read"   on storage.objects;
drop policy if exists "media upload" on storage.objects;
drop policy if exists "media delete" on storage.objects;
create policy "media read"   on storage.objects for select using (bucket_id = 'media');
create policy "media upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
