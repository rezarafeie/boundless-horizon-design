import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

type Handler = (req: Request) => Response | Promise<Response>;

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

async function isAllowed(req: Request): Promise<boolean> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!token || !serviceKey) return false;
  // Functions call each other with the service key.
  if (token === serviceKey) return true;

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);
  // The public anon key is a valid JWT too, but belongs to no user.
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return false;
  const { data, error } = await supabase.from('site_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** Lets only people listed in `site_admins`, and our own functions, reach the handler. */
export function adminOnly(handler: Handler): Handler {
  return async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { headers });
    const allowed = await isAllowed(req).catch((error) => {
      console.error('admin check:', error);
      return false;
    });
    if (allowed) return await handler(req);
    return new Response(JSON.stringify({ success: false, error: 'Admin access required' }), { status: 403, headers });
  };
}
