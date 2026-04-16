import { redirect } from 'next/navigation';

/**
 * Entrada do portal do cliente final.
 *
 * O cliente recebe do escritório uma URL /acesso/<token>. Aqui:
 *  1. validamos o token (hash) contra `client_access_tokens`
 *  2. emitimos um JWT supabase custom com `prumum_client_project_id`
 *  3. setamos cookie de sessão e redirecionamos para /cliente
 *
 * Implementação real entra em um próximo passo — este arquivo é o placeholder
 * de roteamento para que a estrutura fique visível.
 */
export default async function AcessoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // TODO: hashear token, consultar client_access_tokens, emitir JWT custom.
  if (!token) redirect('/entrar');

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--color-bg-canvas)] px-6">
      <div className="max-w-md text-center">
        <h1 className="font-[var(--font-display)] text-[24px] font-semibold text-[var(--color-text-primary)]">
          Validando seu acesso…
        </h1>
        <p className="mt-3 text-[var(--color-text-secondary)]">
          Em instantes você será redirecionado para o acompanhamento do projeto.
        </p>
      </div>
    </main>
  );
}
