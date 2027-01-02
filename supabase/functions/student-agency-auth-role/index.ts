// Draft Edge Function; deployment and gateway configuration require separate approval.
import { createRoleHandler } from './role-authority.ts';
Deno.serve(createRoleHandler({
  origin: Deno.env.get('SUPABASE_URL') ?? '',
  publishableKey: Deno.env.get('STUDENT_AGENCY_SB_PUBLISHABLE_KEY') ?? '',
  selfRegistrationEnabled:Deno.env.get('STUDENT_AGENCY_SELF_REGISTRATION_ENABLED')==='1',
  allowedWebOrigins: (Deno.env.get('STUDENT_AGENCY_ALLOWED_ORIGINS') ?? '').split(',').map(s=>s.trim()).filter(Boolean),
}));
