import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@prumum/ui';

export default function PainelHome() {
  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--color-text-secondary)]">
          Visão geral
        </p>
        <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
          Bom dia. Seu escritório está em prumo hoje.
        </h1>
        <p className="text-[var(--color-text-secondary)]">
          Dashboard real entra no próximo sprint — este é o placeholder da estrutura.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Projetos ativos</CardDescription>
            <CardTitle className="text-[28px]">—</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge tone="neutral">em breve</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Entregas da semana</CardDescription>
            <CardTitle className="text-[28px]">—</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge tone="neutral">em breve</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pendências do cliente</CardDescription>
            <CardTitle className="text-[28px]">—</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge tone="neutral">em breve</Badge>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
