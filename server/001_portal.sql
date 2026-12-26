-- جدول واحد مغلق تمامًا: لا يصل إليه إلا الخادم
create table if not exists public.portal_kv (key text primary key, val jsonb not null, created_at timestamptz not null default now());
create index if not exists portal_kv_prefix on public.portal_kv (key text_pattern_ops);
alter table public.portal_kv enable row level security;
revoke all on public.portal_kv from anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit) values ('portal', 'portal', false, 2097152) on conflict (id) do nothing;
