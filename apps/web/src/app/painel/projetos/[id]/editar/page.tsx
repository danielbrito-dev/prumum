'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'active', label: 'Ativo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Concluído' },
  { value: 'archived', label: 'Arquivado' },
];

export default function EditarProjetoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: project, isLoading } = trpc.projects.get.useQuery(
    { id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const [name, setName] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('draft');
  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [startedAt, setStartedAt] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (project && !initialized) {
      setName(project.name);
      setStatus(project.status as ProjectStatus);
      setStartedAt(project.started_at?.slice(0, 10) ?? '');
      setDueAt(project.due_at?.slice(0, 10) ?? '');
      setAddress({
        zip: project.address_zip ?? '',
        street: project.address_street ?? '',
        number: project.address_number ?? '',
        neighborhood: project.address_neighborhood ?? '',
        city: project.address_city ?? '',
        state: project.address_state ?? '',
      });
      setInitialized(true);
    }
  }, [project, initialized]);

  const updateProject = trpc.projects.update.useMutation({
    onSuccess: () => {
      router.push(`/painel/projetos/${id}`);
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!companyId) return;

    if (name.trim().length < 1) { setError('Informe o nome do projeto.'); return; }
    if (!isAddressComplete(address)) { setError('Preencha todos os campos do endereço da obra.'); return; }

    updateProject.mutate({
      id,
      companyId,
      name: name.trim(),
      status,
      address,
      started_at: startedAt || null,
      due_at: dueAt || null,
    });
  }

  if (isLoading || !project) {
    return (
      <div className="mx-auto max-w-[560px]">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
        <span>/</span>
        <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{project.name}</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar projeto
      </h1>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Nome do projeto *</Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14.5px] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="startedAt">Início</Label>
            <Input id="startedAt" type="date" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="dueAt">Prazo</Label>
            <Input id="dueAt" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </div>
        </div>

        <div className="border-t border-[var(--color-border-default)] pt-5">
          <AddressFields value={address} onChange={setAddress} prefix="obra" label="Endereço da obra" />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-[var(--color-text-error)]">{error}</p>
        )}

        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button type="submit" disabled={updateProject.isPending}>
            {updateProject.isPending ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => router.push(`/painel/projetos/${id}`)}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
