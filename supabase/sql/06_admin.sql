-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 06 · DAR PERMISO DE ADMINISTRADOR (ejecutar a mano)
-- 1. Supabase → Authentication → Users → "Add user" → "Create new user":
--    email + contraseña, con "Auto Confirm User" activado.
-- 2. Reemplazá el email de abajo y ejecutá este script en el SQL Editor.
-- Para quitar el permiso: delete from public.admin_users where email = '...';
-- ════════════════════════════════════════════════════════════════════

insert into public.admin_users (user_id, email)
select id, email from auth.users where lower(email) = lower('EMAIL-DEL-ADMINISTRADOR@ejemplo.com')
on conflict (user_id) do nothing;

-- Verificación: debe aparecer el email.
select email, created_at from public.admin_users;
