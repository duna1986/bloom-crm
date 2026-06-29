# Bloom CRM v15 — Supabase configurado

Esta versión ya lleva configurado:

- Supabase URL: `https://wmvalzkkoivfwhhwhplw.supabase.co`
- Publishable/anon key: incluida en la app

## Paso obligatorio en Supabase

En Supabase → SQL Editor, ejecuta:

```sql
create table if not exists bloom_crm_backups (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);
```

Para una prueba rápida, si tienes RLS activado y no usas login, añade estas políticas:

```sql
alter table bloom_crm_backups enable row level security;

create policy "public read bloom crm backup"
on bloom_crm_backups
for select
to anon
using (true);

create policy "public upsert bloom crm backup"
on bloom_crm_backups
for insert
to anon
with check (true);

create policy "public update bloom crm backup"
on bloom_crm_backups
for update
to anon
using (true)
with check (true);
```

## Cómo usar

1. Abre `index.html`.
2. En Dashboard pulsa **Guardar en nube**.
3. En otro dispositivo abre la misma app y pulsa **Cargar nube**.

## Importante

La publishable/anon key no es una contraseña privada. Aun así, para producción conviene añadir autenticación y políticas RLS por usuario.
