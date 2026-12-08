
create table public.signatures (
  id bigint generated always as identity primary key,
  x real not null check (x between 0 and 90),
  y real not null check (y between 0 and 175),
  r real not null check (r between -12 and 12),
  w real not null check (w between 10 and 20),
  strokes jsonb not null check (
    jsonb_typeof(strokes) = 'array'
    and jsonb_array_length(strokes) between 1 and 40
    and pg_column_size(strokes) < 30000),
  created_at timestamptz not null default now()
);

alter table public.signatures enable row level security;

create policy "anyone can read"  on public.signatures for select to anon using (true);
create policy "anyone can sign"  on public.signatures for insert to anon with check (true);

grant select, insert on public.signatures to anon;

