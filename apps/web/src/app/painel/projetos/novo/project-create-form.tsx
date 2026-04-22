'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Combobox, DateInput, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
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

export function ProjectCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [clientId, setClientId] = useState('');
  const [projectType, setProjectType] = useState<ProjectTypeValue | ''>('');
  const [priority, setPriority] = useState<ProjectPriorityValue>('medium');
  const [constructionStartsAt, setConstructionStartsAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [selectedRoomIds, setSelectedRoomIds] = useState<Set<string>>(new Set());
  const [selectedStageIds, setSelectedStageIds] = useState<Set<string>>(new Set());
  const [roomCatalogError, setRoomCatalogError] = useState<string | null>(null);
  const [stageCatalogError, setStageCatalogError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const clientsQuery = trpc.clients.list.useQuery({ companyId });
  const clients = clientsQuery.data ?? [];

  const roomsQuery = trpc.companyRooms.list.useQuery({ companyId });
  const stagesQuery = trpc.companyStages.list.useQuery({ companyId });

  const createCompanyRoom = trpc.companyRooms.create.useMutation({
    onSuccess: () => {
      utils.companyRooms.list.invalidate({ companyId });
    },
  });

  const createCompanyStage = trpc.companyStages.create.useMutation({
    onSuccess: () => {
      utils.companyStages.list.invalidate({ companyId });
    },
  });

  const createProjectRoom = trpc.projectRooms.create.useMutation();
  const createProjectStage = trpc.projectStages.create.useMutation();

  const createProject = trpc.projects.create.useMutation({
    onSuccess: async (data) => {
      // Após criar o projeto, vincular cômodos e fases selecionados
      const roomNames = (roomsQuery.data ?? [])
        .filter((r) => selectedRoomIds.has(r.id))
        .map((r) => r.name);
      await Promise.all(
        roomNames.map((roomName) =>
          createProjectRoom.mutateAsync({ projectId: data.id, companyId, name: roomName }).catch(() => null),
        ),
      );

      router.push(`/painel/projetos/${data.id}`);
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Não foi possível criar o projeto agora. Tente novamente.');
    },
  });

  function toggleRoom(id: string) {
    setSelectedRoomIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleStage(id: string) {
    setSelectedStageIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCreateRoom(name: string): Promise<CatalogItem | null> {
    setRoomCatalogError(null);
    try {
      const created = await createCompanyRoom.mutateAsync({ companyId, name });
      if (created) {
        setSelectedRoomIds((prev) => new Set(prev).add(created.id));
        return {
          id: created.id,
          name: created.name,
          description: created.description,
        };
      }
      return null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao criar cômodo.';
      setRoomCatalogError(message);
      return null;
    }
  }

  async function handleCreateStage(name: string): Promise<CatalogItem | null> {
    setStageCatalogError(null);
    try {
      const created = await createCompanyStage.mutateAsync({ companyId, name });
      if (created) {
        setSelectedStageIds((prev) => new Set(prev).add(created.id));
        return {
          id: created.id,
          name: created.name,
          description: created.description,
        };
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

    if (name.trim().length < 2) {
      setError('O nome do projeto deve ter ao menos 2 caracteres.');
      return;
    }

    if (!clientId) {
      setError('Selecione um cliente para o projeto.');
      return;
    }

    if (!isAddressComplete(address)) {
      setError('Preencha todos os campos do endereço da obra.');
      return;
    }

    createProject.mutate({
      companyId,
      clientId,
      name: name.trim(),
      address,
      ...(projectType && { projectType }),
      priority,
      ...(constructionStartsAt && { constructionStartsAt }),
    });
  }

  const loading = createProject.isPending;
  const noClients = !clientsQuery.isLoading && clients.length === 0;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome do projeto *</Label>
        <Input
          id="name"
          placeholder="Ex: Residência Família Oliveira"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="clientId">Cliente *</Label>
        {clientsQuery.isLoading ? (
          <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
        ) : noClients ? (
          <p className="text-[13px] text-[var(--color-text-secondary)]">
            Cadastre um cliente primeiro na aba{' '}
            <a
              href="/painel/clientes"
              className="underline underline-offset-2 transition-colors hover:text-[var(--color-text-primary)]"
            >
              Clientes
            </a>
            .
          </p>
        ) : (
          <Combobox
            id="clientId"
            options={clients.map((c) => ({
              value: c.id,
              label: c.name,
              sublabel: c.email ?? undefined,
            }))}
            value={clientId}
            onChange={setClientId}
            placeholder="Digite o nome do cliente…"
            emptyMessage="Nenhum cliente encontrado."
          />
        )}
      </div>

      <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-5">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
            Classificação
          </span>
        </div>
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
        <AddressFields
          value={address}
          onChange={setAddress}
          prefix="address"
          label="Endereço da obra"
        />
      </div>

      {/* Cômodos */}
      <CatalogPicker
        label="Cômodos"
        emptyHint="Nenhum cômodo no catálogo. Adicione um abaixo."
        inlineCreateLabel="Novo cômodo"
        inlineCreatePlaceholder="Ex: Sala de estar"
        items={roomsQuery.data ?? []}
        isLoading={roomsQuery.isLoading}
        selectedIds={selectedRoomIds}
        onToggle={toggleRoom}
        onCreate={handleCreateRoom}
        createPending={createCompanyRoom.isPending}
        errorMessage={roomCatalogError}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
        >
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
            <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
        <Button type="submit" disabled={loading || noClients}>
          {loading ? 'Salvando…' : 'Criar projeto'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/painel/projetos')}
          disabled={loading}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
