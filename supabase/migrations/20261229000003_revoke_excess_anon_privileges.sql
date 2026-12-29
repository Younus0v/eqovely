-- Eqovely v3.1: Defense-in-depth PostgreSQL privilege lockdown
-- Revoke legacy default TRUNCATE / TRIGGER / REFERENCES / write grants from anon & authenticated.

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON TABLE public.listings TO anon;
GRANT SELECT ON TABLE public.profiles TO anon;

REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM authenticated;

-- Ensure future tables in public do not inherit dangerous anon/TRUNCATE grants
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM authenticated;
