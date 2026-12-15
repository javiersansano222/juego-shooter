-- Ranking de Vatio en Supabase.
-- Ejecutar en el SQL Editor del proyecto. Después activa
-- Authentication > Providers > Anonymous Sign-Ins.
--
-- RLS: cualquiera puede leer el ranking, pero solo el dueño de la sesión
-- puede insertar una fila con su propio user_id. No hay políticas de update
-- ni delete: desde el cliente nadie puede cambiar el resultado de otro.

create table if not exists public.ranking (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 14),
  puntos int not null check (puntos >= 0),
  muertes int not null check (muertes >= 0),
  limite int not null check (limite > 0),
  duracion numeric(8, 2) not null check (duracion >= 0),
  creado_en timestamptz not null default now()
);

create index if not exists ranking_mejores_idx
  on public.ranking (puntos desc, muertes asc, duracion asc, creado_en asc);

alter table public.ranking enable row level security;

drop policy if exists "ranking visible" on public.ranking;
create policy "ranking visible"
  on public.ranking for select
  using (true);

drop policy if exists "cada uno apunta lo suyo" on public.ranking;
create policy "cada uno apunta lo suyo"
  on public.ranking for insert
  to authenticated
  with check (auth.uid() = user_id);

grant select on public.ranking to anon, authenticated;
grant insert on public.ranking to authenticated;
