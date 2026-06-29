# Bloom CRM v17 — Auto carga nube en móvil

Esta versión soluciona el caso más común:

- En ordenador tienes datos.
- En móvil aparece vacío porque el móvil no tiene LocalStorage.
- Ahora, si el dispositivo está vacío, intenta cargar automáticamente la copia de Supabase.

## Qué hacer

1. En el ordenador, abre Bloom CRM.
2. Pulsa **Guardar en nube**.
3. Espera a que diga **Nube guardada**.
4. Abre la web en el móvil.
5. Espera 1-2 segundos. Si está vacío, pulsa **Cargar nube**.

## Si sigue vacío

Ve a Supabase → Table Editor → `bloom_crm_backups`.

Debe existir una fila con:

- `id`: `local-main`
- `data`: con tus empresas dentro

Si no existe esa fila, significa que el ordenador no llegó a guardar en Supabase.
