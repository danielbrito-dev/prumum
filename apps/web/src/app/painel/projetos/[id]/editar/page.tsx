'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, DateInput, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';
import { CatalogPicker, type CatalogItem } from '@/components/forms/catalog-picker';
import {
  PROJECT_PRIORITY_OPTIONS,
  PROJECT_TYPE_OPTIONS,
  type ProjectPriorityValue,
  type ProjectTypeValue,
} from '@/lib/project-labels';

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
  const [projectType, setProjectType] = useState<ProjectTypeValue | ''>('');
  const [priority, setPriority] = useState<ProjectPriorityValue>('medium');
  const [constructionStartsAt, setConstructionStartsAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Cômodos/fases
  const [selectedRoomIds, setSelectedRoomIds] = useState<Set<string>>(new Set());
  const [selectedStageIds, setSelectedStageIds] = useState<Set<string>>(new Set());
  const [roomsInitialized, setRoomsInitialized] = useState(false);
  const [stagesInitialized, setStagesInitialized] = useState(false);
  const [roomCatalogError, setRoomCatalogError] = useState<string | null>(null);
  const [stageCatalogError, setStageCatalogError] = useState<string | null>(null);

  const roomsCatalogQuery = trpc.companyRooms.list.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );
  const stagesCatalogQuery = trpc.companyStages.list.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const projectRoomsQuery = trpc.projectRooms.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );
  const projectStagesQuery = trpc.projectStages.list.useQuery(
    { projectId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  useEffect(() => {
    if (project && !initialized) {
      setName(project.name);
      setStatus(project.status as ProjectStatus);
      setStartedAt(project.started_at?.slice(0, 10) ?? '');
      setDueAt(project.due_at?.slice(0, 10) ?? '');
      setProjectType((project.project_type as ProjectTypeValue | null) ?? '');
      setPriority((project.priority as ProjectPriorityValue) ?? 'medium');
      setConstructionStartsAt(project.construction_starts_at?.slice(0, 10) ?? '');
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

  // Pré-selecionar cômodos: match por nome entre project_rooms e company_rooms
  useEffect(() => {
    if (!roomsInitialized && roomsCatalogQuery.data && projectRoomsQuery.data) {
      const projectRoomNames = new Set(projectRoomsQuery.data.map((r) => r.name.toLowerCase().trim()));
      const selected = new Set<string>();
      for (const cat of roomsCatalogQuery.data) {
        if (projectRoomNames.has(cat.name.toLowerCase().trim())) {
          selected.add(cat.id);
        }
      }
      setSelectedRoomIds(selected);
      setRoomsInitialized(true);
    }
  }, [roomsCatalogQuery.data, projectRoomsQuery.data, roomsInitialized]);

  useEffect(() => {
    if (!stagesInitialized && stagesCatalogQuery.data && projectStagesQuery.data) {
      const projectStageNames = new Set(projectStagesQuery.data.map((s) => s.name.toLowerCase().trim()));
      const selected = new Set<string>();
      for (const cat of stagesCatalogQuery.data) {
        if (projectStageNames.has(cat.name.toLowerCase().trim())) {
          selected.add(cat.id);
        }
      }
      setSelectedStageIds(selected);
      setStagesInitialized(true);
    }
  }, [stagesCatalogQuery.data, projectStagesQuery.data, stagesInitialized]);

  const utils = trpc.useUtils();

  const createCompanyRoom = trpc.companyRooms.create.useMutation({
    onSuccess: () => utils.companyRooms.list.invalidate({ companyId: companyId! }),
  });
  const createCompanyStage = trpc.companyStages.create.useMutation({
    onSuccess: () => utils.companyStages.list.invalidate({ companyId: companyId! }),
  });

  const createProjectRoom = trpc.projectRooms.create.useMutation();
  const deleteProjectRoom = trpc.projectRooms.delete.useMutation();
  const createProjectStage = trpc.projectStages.create.useMutation();
  const deleteProjectStage = trpc.projectStages.delete.useMutation();

  const updateProject = trpc.projects.update.useMutation({
    onSuccess: async () => {
      if (!companyId) return;

      // Sincronizar cômodos: deletar todos os project_rooms e recriar a partir da seleção
      const existingRooms = projectRoomsQuery.data ?? [];
      const selectedRoomNames = (roomsCatalogQuery.data ?? [])
        .filter((r) => selectedRoomIds.has(r.id))
        .map((r) => r.name);

      await Promise.all(
        existingRooms.map((r) =>
          deleteProjectRoom.mutateAsync({ id: r.id, companyId }).catch(() => null),
        ),
      );
      await Promise.all(
        selectedRoomNames.map((n) =>
          createProjectRoom.mutateAsync({ projectId: id, companyId, name: n }).catch(() => null),
        ),
      );

      utils.projects.get.invalidate({ id, companyId });
      utils.projects.list.invalidate({ companyId });
      utils.projectRooms.list.invalidate({ projectId: id, companyId });

      router.push(`/painel/projetos/${id}`);
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function toggleRoom(roomId: string) {
    setSelectedRoomIds((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  }

  function toggleStage(stageId: string) {
    setSelectedStageIds((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) next.delete(stageId);
      else next.add(stageId);
      return next;
    });
  }

  async function handleCreateRoom(n: string): Promise<CatalogItem | null> {
    if (!companyId) return null;
    setRoomCatalogError(null);
    try {
      const created = await createCompanyRoom.mutateAsync({ companyId, name: n });
      if (created) {
        setSelectedRoomIds((prev) => new Set(prev).add(created.id));
        return { id: created.id, name: created.name, description: created.description };
      }
      return null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao criar cômodo.';
      setRoomCatalogError(message);
      return null;
    }
  }

  async function handleCreateStage(n: string): Promise<CatalogItem | null> {
    if (!companyId) return null;
    setStageCatalogError(null);
    try {
      const created = await createCompanyStage.mutateAsync({ companyId, name: n });
      if (created) {
        setSelectedStageIds((prev) => new Set(prev).add(created.id));
        return { id: created.id, name: created.name, description: created.description };
      }
      return null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao criar fase.';
      setStageCatalogError(message);
      return null;
    }
  }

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
      projectType: projectType === '' ? null : projectType,
      priority,
      constructionStartsAt: constructionStartsAt || null,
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
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="max-w-[120px] truncate hover:text-[var(--color-text-primary)] sm:max-w-none">{project.name}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Editar</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      <Reveal delay={40}>
        <div className="mt-4">
          <div className="flex items-center gap-3 mb-1">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          </div>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
            Editar projeto
          </h1>
        </div>
      </Reveal>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Nome do projeto *</Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="status">Status</Label>
            <Select
              id="status"
              value={status}
              onChange={(v) => setStatus(v as ProjectStatus)}
              options={statusOptions}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="startedAt">Início</Label>
            <DateInput id="startedAt" value={startedAt} onChange={setStartedAt} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="dueAt">Prazo</Label>
            <DateInput id="dueAt" value={dueAt} onChange={setDueAt} />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
            Classificação
          </span>
          <div className="grid gap-5 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="projectType">Tipo de projeto</Label>
              <Select
                id="projectType"
                value={projectType}
                onChange={(v) => setProjectType(v as ProjectTypeValue)}
                options={PROJECT_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                placeholder="Selecione"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="priority">Prioridade</Label>
              <Select
                id="priority"
                value={priority}
                onChange={(v) => setPriority(v as ProjectPriorityValue)}
                options={PROJECT_PRIORITY_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="constructionStartsAt">Início da obra</Label>
              <DateInput
                id="constructionStartsAt"
                value={constructionStartsAt}
                onChange={setConstructionStartsAt}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--color-border-default)] pt-5">
          <AddressFields value={address} onChange={setAddress} prefix="obra" label="Endereço da obra" />
        </div>

        {/* Cômodos */}
        <CatalogPicker
          label="Cômodos"
          emptyHint="Nenhum cômodo no catálogo. Adicione um abaixo."
          inlineCreateLabel="Novo cômodo"
          inlineCreatePlaceholder="Ex: Sala de estar"
          items={roomsCatalogQuery.data ?? []}
          isLoading={roomsCatalogQuery.isLoading || projectRoomsQuery.isLoading}
          selectedIds={selectedRoomIds}
          onToggle={toggleRoom}
          onCreate={handleCreateRoom}
          createPending={createCompanyRoom.isPending}
          errorMessage={roomCatalogError}
        />

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span>{error}</span>
          </div>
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
