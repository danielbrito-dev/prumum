import type { CreateExpressContextOptions } from '@trpc/server/adapters/express';
import { createRequestSupabase } from '../supabase';

export async function createTrpcContext({ req }: CreateExpressContextOptions) {
  const authHeader = req.headers.authorization ?? null;
  const accessToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7)
      : null;

  const supabase = createRequestSupabase(accessToken);

  // Identidade Supabase Auth do request. Pode ser:
  //   - membro de equipe (tem memberships ativos)
  //   - client_viewer (tem client_access ativo)
  //   - usuário sem vínculo ainda (entrou agora, antes de criar/aceitar empresa)
  const { data: userResult } = await supabase.auth.getUser();
  const user = userResult?.user ?? null;

  return {
    supabase,
    user,
    accessToken,
  };
}

export type TrpcContext = Awaited<ReturnType<typeof createTrpcContext>>;
