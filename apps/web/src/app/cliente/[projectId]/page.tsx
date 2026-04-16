'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription } from '@prumum/ui';

const portalSections = [
  {
    href: 'entregas',
    title: 'Entregas',
    description: 'Materiais e documentos compartilhados pelo escritório.',
  },
  {
    href: 'diario',
    title: 'Diário',
    description: 'Registros cronológicos com atualizações do projeto.',
  },
  {
    href: 'imagens',
    title: 'Imagens',
    description: 'Fotografias, renders e materiais visuais do projeto.',
  },
  {
    href: 'compras',
    title: 'Compras',
    description: 'Listas de materiais e indicações de fornecedores.',
  },
  {
    href: 'manual',
    title: 'Manual',
    description: 'Orientações e guias preparados para você.',
  },
  {
    href: 'obra',
    title: 'Obra',
    description: 'Informações e acompanhamento da execução da obra.',
  },
];

export default function ClienteProjectOverviewPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <div className="flex flex-col gap-8">
      {/* Page header */}
      <header className="flex flex-col gap-2">
        <h1 className="font-[var(--font-display)] text-[28px] font-semibold leading-tight text-[var(--color-text-primary)]">
          Acompanhamento do projeto
        </h1>
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          Em breve este portal mostrará entregas, registros e orientações do seu projeto.
        </p>
      </header>

      {/* Section cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {portalSections.map((section) => (
          <Link key={section.href} href={`/cliente/${projectId}/${section.href}`}>
            <Card className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
