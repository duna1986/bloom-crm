# Bloom CRM v16 — Fix GitHub Pages + Supabase

Esta versión corrige el problema típico de GitHub Pages cuando la app local sí guarda en Supabase pero la publicada no:

- añade cache busting a `style.css?v=16` y `script.js?v=16`
- usa conexión directa REST a Supabase con `fetch`
- no depende de que el CDN de supabase-js cargue correctamente
- añade botón de diagnóstico de nube en Ajustes

## Debes subir a GitHub estos archivos reemplazando los anteriores

- index.html
- style.css
- script.js
- logo.svg si lo usas

Después abre tu web y haz hard refresh:

- Windows: Ctrl + F5
- Mac: Cmd + Shift + R

## Tabla necesaria en Supabase

```sql
create table if not exists bloom_crm_backups (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

alter table bloom_crm_backups enable row level security;

create policy "public read bloom crm backup"
on bloom_crm_backups
for select
to anon
using (true);

create policy "public insert bloom crm backup"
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

## Probar

1. Abre la web publicada en GitHub Pages.
2. Ve a Ajustes.
3. Pulsa “Diagnóstico nube”.
4. Si dice OK, vuelve al dashboard y pulsa “Guardar en nube”.
5. En otro dispositivo pulsa “Cargar nube”.
