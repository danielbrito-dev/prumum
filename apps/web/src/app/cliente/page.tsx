import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@prumum/ui';

/**
 * Placeholder do portal do cliente. Quando a auth do cliente estiver pronta,
 * esta página vai ler `/api/client-portal/project` (tRPC) e renderizar dados reais.
 */
export default function ClienteHome() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Badge tone="brand">Acesso restrito</Badge>
        <h1 className="font-[var(--font-display)] text-[30px] font-semibold leading-tight">
          Seu projeto
        </h1>
        <p className="text-[var(--color-text-secondary)]">
          Aqui você acompanha as etapas e arquivos compartilhados pelo escritório.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Etapas do projeto</CardTitle>
          <CardDescription>
            Em breve — esta área vai listar as etapas com status em tempo real.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[var(--color-text-tertiary)]">
            Nenhuma etapa disponível ainda.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
