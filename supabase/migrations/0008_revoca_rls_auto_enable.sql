-- rls_auto_enable è la funzione dell'event trigger ensure_rls (attiva RLS sulle tabelle nuove): parte da sola, non
-- serve che anonimi o utenti possano chiamarla. Tolto il permesso di esecuzione (avviso di sicurezza di Supabase).
-- Eseguita il 27/12/2026; verificato che una tabella nuova riceve ancora RLS in automatico.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
