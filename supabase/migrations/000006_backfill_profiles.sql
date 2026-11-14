-- Backfill profiles for Auth users created before the profile trigger existed.
-- New signups are still handled by public.handle_new_user().
INSERT INTO public.users (id, email, username, full_name, avatar_url, role)
SELECT
  au.id,
  au.email,
  coalesce(nullif(lower(regexp_replace(split_part(au.email, '@', 1), '[^a-z0-9_]', '', 'g')), ''), 'user') || '_' || left(au.id::text, 8),
  au.raw_user_meta_data->>'full_name',
  au.raw_user_meta_data->>'avatar_url',
  'user'
FROM auth.users au
WHERE au.email IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
ON CONFLICT (id) DO NOTHING;
