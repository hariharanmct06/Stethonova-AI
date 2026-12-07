import { withSupabase } from '@supabase/server';

/**
 * Protected clinical records endpoint powered by @supabase/server.
 * Requires a verified Supabase user JWT (`auth: 'user'`) so guest or
 * unauthenticated requests cannot read or mutate private patient history.
 */
export const handler = withSupabase({ auth: 'user' }, async (req, ctx) => {
  const userId = ctx.userClaims?.id;
  if (!userId) {
    return Response.json(
      { error: 'Authentication required to access private patient records.' },
      { status: 401 }
    );
  }

  if (req.method === 'GET') {
    const { data, error } = await ctx.supabase
      .from('patients')
      .select('id, display_id, name, age, sex, location, updated_at')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      return Response.json(
        { error: 'Unable to load private patient records right now.' },
        { status: 500 }
      );
    }

    return Response.json({ patients: data ?? [], userId });
  }

  if (req.method === 'POST') {
    const payload = await req.json().catch(() => null);
    if (!payload || typeof payload !== 'object') {
      return Response.json({ error: 'Invalid clinical record payload.' }, { status: 400 });
    }

    const { data, error } = await ctx.supabase
      .from('patients')
      .upsert({ ...payload, owner_id: userId })
      .select()
      .single();

    if (error) {
      return Response.json(
        { error: 'Unable to save clinical record.' },
        { status: 500 }
      );
    }

    return Response.json({ patient: data }, { status: 201 });
  }

  return Response.json({ error: 'Method not allowed' }, { status: 405 });
});

export default { fetch: handler };
