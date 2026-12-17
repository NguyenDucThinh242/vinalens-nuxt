import type { H3Event } from 'h3';
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server';

export async function requireAuthenticatedUser(event: H3Event) {
  const client = await serverSupabaseClient<any>(event);
  let user: any = null;
  try {
    user = await serverSupabaseUser(event);
  } catch {
    user = null;
  }

  if (!user) {
    const { data } = await client.auth.getUser();
    user = data?.user || null;
  }

  const userId = user?.id || user?.sub || null;
  if (!user || !userId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Vui lòng đăng nhập để thực hiện thao tác này.',
    });
  }

  return { client, user, userId };
}

export async function requireBusinessOrAdmin(event: H3Event) {
  const { client, user, userId } = await requireAuthenticatedUser(event);

  const [{ data: adminFlag }, { data: profile, error: profErr }] = await Promise.all([
    client.rpc('is_admin'),
    client.from('profiles').select('role').eq('id', userId).maybeSingle(),
  ]);

  const isAdmin = Boolean(adminFlag);
  let role: 'traveler' | 'business' = 'traveler';

  if (!profErr && profile?.role) {
    role = profile.role === 'business' ? 'business' : 'traveler';
  } else if (profErr) {
    // Dự phòng khi DB chưa chạy migration cột role: không cho nâng quyền trái phép, chỉ đọc meta cũ nếu business
    role = user?.user_metadata?.account_type === 'business' ? 'business' : 'traveler';
  }

  if (!isAdmin && role !== 'business') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Tài khoản Khách du lịch không có quyền đăng bài. Chỉ tài khoản Doanh nghiệp mới được phép thực hiện.',
    });
  }

  return { client, user, userId, isAdmin, role };
}
