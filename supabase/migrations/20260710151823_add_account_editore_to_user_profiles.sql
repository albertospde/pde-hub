
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS account_editore text;
NOTIFY pgrst, 'reload schema';
