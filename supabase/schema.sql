-- Blog de RoBorregos en Supabase.
-- Correr una vez en Supabase > SQL Editor. Se puede volver a correr sin romper nada.
--
-- Qué hay aquí:
--   admins          correos del Tec que pueden entrar a /admin y publicar
--   posts           un renglón por publicación, mismos campos que los JSON viejos
--   blog-images     bucket público donde se suben las fotos
-- La seguridad vive en la base de datos (RLS): cualquiera lee lo publicado,
-- solo un correo de `admins` puede crear, editar o borrar.

-- ---------------------------------------------------------------- admins

create table if not exists public.admins (
  email text primary key check (email = lower(email) and email like '%@tec.mx'),
  added_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- ¿El usuario con sesión es admin? security definer para poder leer `admins`
-- sin darle permiso de lectura a nadie.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admins se ven entre ellos" on public.admins;
create policy "admins se ven entre ellos" on public.admins
  for select to authenticated using (public.is_admin());

-- Solo se pueden crear cuentas con un correo que ya esté en `admins`.
-- Así nadie más puede pedir un link de acceso y llenar la tabla de usuarios.
create or replace function public.only_admins_can_sign_up()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.admins where email = lower(new.email)) then
    raise exception 'El correo % no es admin del blog', new.email;
  end if;
  return new;
end;
$$;

drop trigger if exists only_admins_can_sign_up on auth.users;
create trigger only_admins_can_sign_up
  before insert on auth.users
  for each row execute function public.only_admins_can_sign_up();

-- ---------------------------------------------------------------- posts

-- Los textos (title, category, summary, cover_alt y los de content) son jsonb:
-- pueden ser un string o { "es": "...", "en": "..." }, igual que en los JSON viejos.
create table if not exists public.posts (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null,
  date date not null default current_date,
  author text,
  category jsonb,
  cover text,
  cover_alt jsonb,
  summary jsonb,
  content jsonb not null default '[]'::jsonb check (jsonb_typeof(content) = 'array'),
  draft boolean not null default true,
  created_by text default auth.jwt() ->> 'email',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_date_idx on public.posts (date desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at
  before update on public.posts
  for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;

drop policy if exists "todos leen lo publicado" on public.posts;
create policy "todos leen lo publicado" on public.posts
  for select to anon, authenticated using (draft = false or public.is_admin());

drop policy if exists "admins crean" on public.posts;
create policy "admins crean" on public.posts
  for insert to authenticated with check (public.is_admin());

drop policy if exists "admins editan" on public.posts;
create policy "admins editan" on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins borran" on public.posts;
create policy "admins borran" on public.posts
  for delete to authenticated using (public.is_admin());

-- Permisos de tabla explícitos (RLS decide qué renglones). Supabase suele darlos solo,
-- pero así no depende de la configuración del proyecto.
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant select on public.admins to authenticated;

-- ---------------------------------------------------------------- fotos

-- Bucket público: las fotos se leen con su URL sin sesión.
-- 5 MB máximo por foto (el panel ya las comprime antes de subirlas).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-images', 'blog-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins suben fotos" on storage.objects;
create policy "admins suben fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'blog-images' and public.is_admin());

drop policy if exists "admins cambian fotos" on storage.objects;
create policy "admins cambian fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'blog-images' and public.is_admin());

drop policy if exists "admins borran fotos" on storage.objects;
create policy "admins borran fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'blog-images' and public.is_admin());

-- ---------------------------------------------------------------- primeros admins

insert into public.admins (email) values
  ('a00841469@tec.mx'),  -- Juan Gastelum
  ('a01255674@tec.mx')   -- Luis Rosales
on conflict (email) do nothing;
