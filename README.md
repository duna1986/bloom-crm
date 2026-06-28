# Bloom CRM Prácticas HTML v13 mejorado

Abre `index.html` directamente.

## Implementado

- Pantalla de bienvenida limpia con 3 pasos.
- Alertas reales arriba del dashboard.
- Accesos de backup/importación/exportación más visibles.
- Empresa 360 como ficha protagonista tipo CRM.
- Clic en empresa abre Empresa 360.
- Botones de siguiente acción: llamar, email, reunión, convenio y tarea.
- Agenda semanal como vista principal.
- Documentos con estados: para enviar, enviado, firmado y caducado.
- Vista previa PDF en documentos.
- Supabase preparado con CDN, configuración y sincronización básica usando tabla `bloom_crm_backups`.
- Descarga de schema SQL incluye la tabla de backups.

## Supabase

Para usar sincronización:
1. Crea proyecto Supabase.
2. En SQL editor crea:
   `create table bloom_crm_backups (id text primary key, data jsonb not null, updated_at timestamptz default now());`
3. En Ajustes pega URL y anon key.
4. Usa “Sincronizar con Supabase” y “Cargar desde Supabase”.

La app sigue funcionando sin Supabase con LocalStorage.
