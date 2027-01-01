# Maarg Supabase migration (staged)
 
The existing Maarg database project is `kpozxhcfqwxvnwrndxcn`. The repository's previous configuration records that the SQLAlchemy schema was migrated to Alembic head `c2d98f12f0a3` with RLS enabled. Verify the restored schema and revision before cutover. Do not reset either database.

## Deployment

Keep the Vercel static frontend and the persistent FastAPI worker on Render (the simulation clock and WebSocket events need process state). Supabase hosts PostgreSQL and Auth. Existing SQLite/Firebase mode remains available for development and rollback.

1. In Supabase Dashboard > Connect, copy the actual **Session pooler** connection URI; use SSL. Retrieve the public publishable key under API Keys. Configure these values **in Render**, not in Git: 
   - `DATABASE_URL` — Supabase session pooler URI with password and `sslmode=require`
   - `AUTH_MODE=supabase`
   - `SUPABASE_URL=https://kpozxhcfqwxvnwrndxcn.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` — public key
   - `SUPABASE_SERVICE_ROLE_KEY` — legacy service-role JWT, server only, needed for admin role assignment
   - `FIRESTORE_ENABLED=false`
   - `CORS_ORIGINS=https://maarg-umber.vercel.app`
2. Back up and compare the currently configured Render Postgres data and restored Supabase data. If the source contains new rows, copy/reconcile them before switching: never overwrite the destination blindly. Reconcile existing Firebase user records against new Supabase Auth IDs.
3. Provision confirmed email accounts through the Supabase dashboard or Admin API; users set new passwords securely. Assign roles through the Auth Admin API in `app_metadata.maarg_role` (admin, dispatcher, driver, customer). Never trust user_metadata or install privileged demo credentials.
4. Keep the existing numeric foreign-key IDs: the legacy users.firebase_uid field stores a prefixed `supabase:<UUID>` for this provider. Existing email rows must be explicitly linked by an administrator after identity ownership is verified; the backend refuses automatic email-based linking. Do not migrate credentials by copying password hashes without a reviewed Firebase-compatible import strategy.
5. Deploy the branch to a staging FastAPI service, connect a preview frontend to it, verify /health, /ready, /auth/status, role-specific /auth/me, protected routes and denied roles, simulation, and WebSocket delivery. Tests must use a disposable DB, not production. Verify all application tables have RLS enabled and no public grants that bypass the FastAPI authorization model.
6. Merge and deploy after these checks. Retain the previous source database and Firebase configuration until the migration is accepted.

**Known boundaries:** browser sample portals remain explicitly offline. Access tokens currently require signing in again after expiry; the previous Firebase flow used the same short-lived-token model. Existing server WebSockets are preserved rather than replacing the stateful recovery engine with Edge Functions. Firestore delivery is disabled in Supabase mode and would need a separate notification migration if enabled previously.
