'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { Badge, Button, DateInput, Input, Select } from '@prumum/ui';
import { trpc, type AppRouter } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  MEETING_KIND_LABELS,
  MEETING_KIND_OPTIONS,
  MEETING_STATUS_LABELS,
  MEETING_STATUS_OPTIONS,
  MEETING_STATUS_TONES,
  type MeetingKindValue,
  type MeetingStatusValue,
} from '@/lib/project-labels';

type RouterOutputs = inferRouterOutputs<AppRouter>;
type Meeting = RouterOutputs['meetings']['list'][number];
type Participant = Meeting['participants'][number];

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

type KindFilter = '' | MeetingKindValue;

/* ── helpers ─────────────────────────────────────────────── */

function formatDateTimeBr(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}

function toIsoFromParts(date: string, time: string): string | null {
  if (!date || !time) return null;
  // date: YYYY-MM-DD, time: HH:mm
  const iso = new Date(`${date}T${time}:00`).toISOString();
  return iso;
}

function splitIso(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return { date: `${year}-${month}-${day}`, time: `${hour}:${minute}` };
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function participantLabel(
  p: Participant,
  memberMap: Map<string, string>,
  clientMap: Map<string, string>,
): string {
  if (p.user_id && memberMap.has(p.user_id)) return memberMap.get(p.user_id)!;
  if (p.client_id && clientMap.has(p.client_id)) return clientMap.get(p.client_id)!;
  if (p.name) return p.name;
  return 'Participante';
}

/* ── icons ──────────────────────────────────────────────── */

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 10h18M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function VisitIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M3 20h18M5 20V10l7-6 7 6v10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M10 20v-5h4v5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 4.5v4l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none">
      <path d="M8 1.5a4.5 4.5 0 0 1 4.5 4.5c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ── page ───────────────────────────────────────────────── */

export default function ProjectMeetingsPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );
  const project = projectsQuery.data?.find((p) => p.id === id);

  const clientsQuery = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const membersQuery = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const [kindFilter, setKindFilter] = useState<KindFilter>('');

  const meetingsQuery = trpc.meetings.list.useQuery(
    {
      companyId: companyId!,
      projectId: id,
      kind: kindFilter || undefined,
    },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const [showNew, setShowNew] = useState(false);
  const [newKindDefault, setNewKindDefault] = useState<MeetingKindValue>('meeting');
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Meeting | null>(null);

  /* ── mutations ────────────────────────────────────────── */

  const createMeeting = trpc.meetings.create.useMutation({
    onSuccess: async (meeting, vars) => {
      // Encadeia participantes após criar (se o form mandou).
      if (meeting && pendingParticipants.length > 0) {
        await Promise.all(
          pendingParticipants.map((p) =>
            addParticipant.mutateAsync({
              meetingId: meeting.id,
              companyId: vars.companyId,
              userId: p.userId ?? null,
              clientId: p.clientId ?? null,
              name: p.name ?? null,
            }),
          ),
        );
      }
      utils.meetings.list.invalidate();
      utils.meetings.upcomingForUser.invalidate();
      setShowNew(false);
      setPendingParticipants([]);
    },
  });

  const updateMeeting = trpc.meetings.update.useMutation({
    onSuccess: () => {
      utils.meetings.list.invalidate();
      utils.meetings.upcomingForUser.invalidate();
    },
  });

  const deleteMeeting = trpc.meetings.delete.useMutation({
    onSuccess: () => {
      utils.meetings.list.invalidate();
      utils.meetings.upcomingForUser.invalidate();
      setEditing(null);
    },
  });

  const addParticipant = trpc.meetings.addParticipant.useMutation({
    onSuccess: () => {
      utils.meetings.list.invalidate();
    },
  });

  const removeParticipant = trpc.meetings.removeParticipant.useMutation({
    onSuccess: () => {
      utils.meetings.list.invalidate();
    },
  });

  const [pendingParticipants, setPendingParticipants] = useState<
    Array<{ userId?: string; clientId?: string; name?: string }>
  >([]);

  /* ── derived ──────────────────────────────────────────── */

  const meetings = meetingsQuery.data ?? [];

  const memberOptions = useMemo(() => {
    const list = (membersQuery.data as unknown as Member[] | undefined) ?? [];
    return list
      .filter((m) => m.status === 'active' && m.user)
      .map((m) => ({ value: m.user!.id, label: m.user!.name }));
  }, [membersQuery.data]);

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    memberOptions.forEach((m) => map.set(m.value, m.label));
    return map;
  }, [memberOptions]);

  const clientOptions = useMemo(() => {
    const list = clientsQuery.data ?? [];
    // Cliente do projeto atual primeiro, depois os demais.
    const projectClientId = project?.client_id;
    const sorted = [...list].sort((a, b) => {
      if (a.id === projectClientId) return -1;
      if (b.id === projectClientId) return 1;
      return a.name.localeCompare(b.name);
    });
    return sorted.map((c) => ({ value: c.id, label: c.name }));
  }, [clientsQuery.data, project?.client_id]);

  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    clientOptions.forEach((c) => map.set(c.value, c.label));
    return map;
  }, [clientOptions]);

  const grouped = useMemo(() => {
    const now = new Date().toISOString();
    const scheduled: Meeting[] = [];
    const done: Meeting[] = [];
    const cancelled: Meeting[] = [];
    for (const m of meetings) {
      if (m.status === 'done') done.push(m);
      else if (m.status === 'cancelled') cancelled.push(m);
      else scheduled.push(m);
    }
    // Agendadas: ordem ASC por scheduled_at (próximas primeiro).
    scheduled.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    // Mantém agendadas futuras antes, passadas depois.
    const future = scheduled.filter((m) => m.scheduled_at >= now);
    const past = scheduled.filter((m) => m.scheduled_at < now);
    return { future, past, done, cancelled };
  }, [meetings]);

  /* ── handlers ─────────────────────────────────────────── */

  function openNew(kind: MeetingKindValue) {
    setNewKindDefault(kind);
    setPendingParticipants([]);
    setShowNew(true);
  }

  /* ── render ───────────────────────────────────────────── */

  const isLoading = companiesQuery.isLoading || (!!companyId && meetingsQuery.isLoading);
  const projectShort = id.slice(0, 8);

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {/* Breadcrumb + Voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">
              {project?.name?.slice(0, 20) ?? projectShort}
            </Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Reuniões</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      {/* Header */}
      <Reveal delay={40}>
        <div className="flex flex-col gap-2">
          <h1 className="font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-[30px]">
            Reuniões e visitas
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Agende reuniões com o cliente ou visitas à obra, registre atas e próximos passos.
          </p>
        </div>
      </Reveal>

      {/* Toolbar */}
      <Reveal delay={60}>
        <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          {/* Kind filter */}
          <div
            className="inline-flex shrink-0 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-1"
            role="tablist"
          >
            {([
              { value: '', label: 'Todas' },
              { value: 'meeting', label: 'Reuniões' },
              { value: 'visit', label: 'Visitas' },
            ] as const).map((opt) => {
              const active = kindFilter === opt.value;
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setKindFilter(opt.value as KindFilter)}
                  className="px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150"
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    color: active ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)',
                    backgroundColor: active ? 'var(--color-bg-surface-subtle)' : 'transparent',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => openNew('visit')}>
              <VisitIcon className="h-4 w-4 shrink-0" />
              Agendar visita
            </Button>
            <Button onClick={() => openNew('meeting')}>
              <PlusIcon className="h-4 w-4 shrink-0" />
              Nova reunião
            </Button>
          </div>
        </div>
      </Reveal>

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && meetings.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-chip-info-bg)' }}>
            <CalendarIcon className="h-6 w-6" />
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">Nenhuma reunião por aqui ainda.</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => openNew('visit')}>
              <VisitIcon className="h-4 w-4 shrink-0" />
              Agendar visita
            </Button>
            <Button onClick={() => openNew('meeting')}>
              <PlusIcon className="h-4 w-4 shrink-0" />
              Nova reunião
            </Button>
          </div>
        </div>
      )}

      {/* Grupos */}
      {!isLoading && meetings.length > 0 && (
        <div className="flex flex-col gap-8">
          {grouped.future.length > 0 && (
            <MeetingsGroup
              label="Agendadas"
              count={grouped.future.length}
              accentColor="var(--color-brand-accent)"
            >
              {grouped.future.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  memberMap={memberMap}
                  clientMap={clientMap}
                  onClick={() => setEditing(m)}
                />
              ))}
            </MeetingsGroup>
          )}
          {grouped.past.length > 0 && (
            <MeetingsGroup
              label="Agendadas (passadas)"
              count={grouped.past.length}
              accentColor="var(--color-warning-600)"
            >
              {grouped.past.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  memberMap={memberMap}
                  clientMap={clientMap}
                  onClick={() => setEditing(m)}
                />
              ))}
            </MeetingsGroup>
          )}
          {grouped.done.length > 0 && (
            <MeetingsGroup
              label="Realizadas"
              count={grouped.done.length}
              accentColor="var(--color-success-600)"
            >
              {grouped.done.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  memberMap={memberMap}
                  clientMap={clientMap}
                  onClick={() => setEditing(m)}
                />
              ))}
            </MeetingsGroup>
          )}
          {grouped.cancelled.length > 0 && (
            <MeetingsGroup
              label="Canceladas"
              count={grouped.cancelled.length}
              accentColor="var(--color-text-tertiary)"
            >
              {grouped.cancelled.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  memberMap={memberMap}
                  clientMap={clientMap}
                  onClick={() => setEditing(m)}
                />
              ))}
            </MeetingsGroup>
          )}
        </div>
      )}

      {/* Modal: nova reunião */}
      {showNew && companyId && (
        <MeetingFormModal
          mode="create"
          initialKind={newKindDefault}
          memberOptions={memberOptions}
          clientOptions={clientOptions}
          pendingParticipants={pendingParticipants}
          onAddPendingParticipant={(p) => setPendingParticipants((list) => [...list, p])}
          onRemovePendingParticipant={(i) =>
            setPendingParticipants((list) => list.filter((_, idx) => idx !== i))
          }
          onClose={() => {
            setShowNew(false);
            setPendingParticipants([]);
          }}
          onSubmit={(values) => {
            createMeeting.mutate({
              companyId,
              projectId: id,
              kind: values.kind,
              title: values.title,
              scheduledAt: values.scheduledAt,
              durationMinutes: values.durationMinutes ?? null,
              location: values.location ?? null,
            });
          }}
          isSaving={createMeeting.isPending || addParticipant.isPending}
        />
      )}

      {/* Modal: editar reunião */}
      {editing && companyId && (
        <MeetingFormModal
          mode="edit"
          meeting={editing}
          memberOptions={memberOptions}
          clientOptions={clientOptions}
          memberMap={memberMap}
          clientMap={clientMap}
          onAddParticipant={(p) =>
            addParticipant.mutate({
              meetingId: editing.id,
              companyId,
              userId: p.userId ?? null,
              clientId: p.clientId ?? null,
              name: p.name ?? null,
            })
          }
          onRemoveParticipant={(participantId) =>
            removeParticipant.mutate({ id: participantId, companyId })
          }
          onClose={() => setEditing(null)}
          onSubmit={(values) => {
            updateMeeting.mutate(
              {
                id: editing.id,
                companyId,
                title: values.title,
                scheduledAt: values.scheduledAt,
                durationMinutes: values.durationMinutes ?? null,
                location: values.location ?? null,
                status: values.status,
                summary: values.summary ?? null,
                nextSteps: values.nextSteps ?? null,
              },
              { onSuccess: () => setEditing(null) },
            );
          }}
          onDelete={() => setDeleteCandidate(editing)}
          isSaving={updateMeeting.isPending}
        />
      )}

      <ConfirmDialog
        open={!!deleteCandidate}
        tone="destructive"
        title="Excluir reunião?"
        description={deleteCandidate ? `"${deleteCandidate.title}" será removida permanentemente.` : undefined}
        confirmLabel="Excluir"
        loading={deleteMeeting.isPending}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!companyId || !deleteCandidate) return;
          deleteMeeting.mutate(
            { id: deleteCandidate.id, companyId },
            {
              onSuccess: () => {
                setDeleteCandidate(null);
                if (editing?.id === deleteCandidate.id) setEditing(null);
              },
            },
          );
        }}
      />
    </div>
  );
}

/* ── group section ──────────────────────────────────────── */

function MeetingsGroup({
  label,
  count,
  accentColor,
  children,
}: {
  label: string;
  count: number;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px w-8" style={{ backgroundColor: accentColor }} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: accentColor }}>
          {label}
        </p>
        <span
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
          style={{
            backgroundColor: `color-mix(in oklab, ${accentColor} 14%, transparent)`,
            color: accentColor,
          }}
        >
          {count}
        </span>
        <span className="h-px flex-1 bg-[var(--color-border-default)]" />
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

/* ── meeting card ───────────────────────────────────────── */

function MeetingCard({
  meeting,
  memberMap,
  clientMap,
  onClick,
}: {
  meeting: Meeting;
  memberMap: Map<string, string>;
  clientMap: Map<string, string>;
  onClick: () => void;
}) {
  const dt = formatDateTimeBr(meeting.scheduled_at);
  const statusTone = MEETING_STATUS_TONES[meeting.status] ?? 'neutral';
  const isVisit = meeting.kind === 'visit';
  const kindLabel = MEETING_KIND_LABELS[meeting.kind] ?? meeting.kind;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3.5 text-left transition-colors hover:border-[var(--color-border-strong)]"
    >
      <div className="flex items-start gap-3">
        {/* Kind icon */}
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
          style={{
            backgroundColor: isVisit ? 'var(--color-chip-accent-bg)' : 'var(--color-chip-info-bg)',
            color: isVisit ? 'var(--color-chip-accent-fg)' : 'var(--color-chip-info-fg)',
          }}
          aria-hidden="true"
        >
          {isVisit ? <VisitIcon className="h-4 w-4" /> : <CalendarIcon className="h-4 w-4" />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[14.5px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-accent)]">
              {meeting.title}
            </span>
            <Badge tone={statusTone}>{MEETING_STATUS_LABELS[meeting.status] ?? meeting.status}</Badge>
            <Badge tone="neutral">{kindLabel}</Badge>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--color-text-secondary)]">
            {dt && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" />
                {dt.date}
                <span className="text-[var(--color-text-tertiary)]">·</span>
                {dt.time}
              </span>
            )}
            {meeting.duration_minutes && (
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" />
                {meeting.duration_minutes} min
              </span>
            )}
            {meeting.location && (
              <span className="inline-flex items-center gap-1.5 max-w-[260px] truncate">
                <PinIcon className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-tertiary)]" />
                <span className="truncate">{meeting.location}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Participantes */}
      {meeting.participants.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pl-12">
          {meeting.participants.slice(0, 6).map((p) => {
            const label = participantLabel(p, memberMap, clientMap);
            const isClient = !!p.client_id;
            return (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--color-text-secondary)]"
                title={label}
              >
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-semibold uppercase text-white"
                  style={{ backgroundColor: isClient ? 'var(--color-chip-success-fg)' : '#5b6b7f' }}
                >
                  {initialsOf(label)}
                </span>
                <span className="max-w-[140px] truncate">{label}</span>
              </span>
            );
          })}
          {meeting.participants.length > 6 && (
            <span className="text-[11.5px] text-[var(--color-text-tertiary)]">
              + {meeting.participants.length - 6}
            </span>
          )}
        </div>
      )}
    </button>
  );
}

/* ── form modal (create & edit) ─────────────────────────── */

type ParticipantDraft = { userId?: string; clientId?: string; name?: string };

type MeetingFormProps =
  | {
      mode: 'create';
      initialKind: MeetingKindValue;
      meeting?: undefined;
      memberOptions: { value: string; label: string }[];
      clientOptions: { value: string; label: string }[];
      memberMap?: undefined;
      clientMap?: undefined;
      pendingParticipants: ParticipantDraft[];
      onAddPendingParticipant: (p: ParticipantDraft) => void;
      onRemovePendingParticipant: (index: number) => void;
      onAddParticipant?: undefined;
      onRemoveParticipant?: undefined;
      onClose: () => void;
      onSubmit: (values: {
        kind: MeetingKindValue;
        title: string;
        scheduledAt: string;
        durationMinutes: number | null;
        location: string | null;
      }) => void;
      onDelete?: undefined;
      isSaving: boolean;
    }
  | {
      mode: 'edit';
      meeting: Meeting;
      initialKind?: undefined;
      memberOptions: { value: string; label: string }[];
      clientOptions: { value: string; label: string }[];
      memberMap: Map<string, string>;
      clientMap: Map<string, string>;
      pendingParticipants?: undefined;
      onAddPendingParticipant?: undefined;
      onRemovePendingParticipant?: undefined;
      onAddParticipant: (p: ParticipantDraft) => void;
      onRemoveParticipant: (participantId: string) => void;
      onClose: () => void;
      onSubmit: (values: {
        title: string;
        scheduledAt: string;
        durationMinutes: number | null;
        location: string | null;
        status: MeetingStatusValue;
        summary: string | null;
        nextSteps: string | null;
      }) => void;
      onDelete: () => void;
      isSaving: boolean;
    };

function MeetingFormModal(props: MeetingFormProps) {
  const initialKind = props.mode === 'edit' ? (props.meeting.kind as MeetingKindValue) : props.initialKind;
  const initialDT = props.mode === 'edit' ? splitIso(props.meeting.scheduled_at) : { date: '', time: '' };

  const [kind, setKind] = useState<MeetingKindValue>(initialKind);
  const [title, setTitle] = useState(props.mode === 'edit' ? props.meeting.title : '');
  const [date, setDate] = useState(initialDT.date);
  const [time, setTime] = useState(initialDT.time);
  const [duration, setDuration] = useState(
    props.mode === 'edit' && props.meeting.duration_minutes ? String(props.meeting.duration_minutes) : '',
  );
  const [location, setLocation] = useState(props.mode === 'edit' ? props.meeting.location ?? '' : '');
  const [status, setStatus] = useState<MeetingStatusValue>(
    props.mode === 'edit' ? (props.meeting.status as MeetingStatusValue) : 'scheduled',
  );
  const [summary, setSummary] = useState(props.mode === 'edit' ? props.meeting.summary ?? '' : '');
  const [nextSteps, setNextSteps] = useState(props.mode === 'edit' ? props.meeting.next_steps ?? '' : '');

  // Adição de participante (usada tanto em create quanto em edit).
  const [participantType, setParticipantType] = useState<'member' | 'client' | 'custom'>('member');
  const [participantMemberId, setParticipantMemberId] = useState('');
  const [participantClientId, setParticipantClientId] = useState('');
  const [participantName, setParticipantName] = useState('');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') props.onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [props]);

  function handleAddParticipant() {
    if (participantType === 'member') {
      if (!participantMemberId) return;
      const draft: ParticipantDraft = { userId: participantMemberId };
      if (props.mode === 'create') props.onAddPendingParticipant(draft);
      else props.onAddParticipant(draft);
      setParticipantMemberId('');
    } else if (participantType === 'client') {
      if (!participantClientId) return;
      const draft: ParticipantDraft = { clientId: participantClientId };
      if (props.mode === 'create') props.onAddPendingParticipant(draft);
      else props.onAddParticipant(draft);
      setParticipantClientId('');
    } else {
      const name = participantName.trim();
      if (!name) return;
      const draft: ParticipantDraft = { name };
      if (props.mode === 'create') props.onAddPendingParticipant(draft);
      else props.onAddParticipant(draft);
      setParticipantName('');
    }
  }

  function handleSubmit() {
    setError(null);
    if (!title.trim()) {
      setError('Informe o título.');
      return;
    }
    const iso = toIsoFromParts(date, time);
    if (!iso) {
      setError('Informe data e hora.');
      return;
    }
    const dur = duration.trim() ? parseInt(duration, 10) : null;
    if (duration.trim() && (isNaN(dur!) || dur! <= 0)) {
      setError('Duração inválida.');
      return;
    }

    if (props.mode === 'create') {
      props.onSubmit({
        kind,
        title: title.trim(),
        scheduledAt: iso,
        durationMinutes: dur,
        location: location.trim() || null,
      });
    } else {
      props.onSubmit({
        title: title.trim(),
        scheduledAt: iso,
        durationMinutes: dur,
        location: location.trim() || null,
        status,
        summary: summary.trim() || null,
        nextSteps: nextSteps.trim() || null,
      });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 animate-[fadeIn_0.2s_ease-out] bg-black/20 backdrop-blur-sm"
        onClick={props.onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-[640px] max-h-[90vh] overflow-y-auto rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-lg)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            {props.mode === 'create' ? 'Nova reunião' : 'Editar reunião'}
          </h2>
          <button
            type="button"
            onClick={props.onClose}
            className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
            aria-label="Fechar"
          >
            <svg viewBox="0 0 14 14" className="h-4 w-4" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Título</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Kickoff do projeto" />
            </div>

            {props.mode === 'create' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Tipo</label>
                <Select
                  value={kind}
                  onChange={(v) => setKind(v as MeetingKindValue)}
                  options={MEETING_KIND_OPTIONS as unknown as { value: string; label: string }[]}
                />
              </div>
            )}

            {props.mode === 'edit' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Status</label>
                <Select
                  value={status}
                  onChange={(v) => setStatus(v as MeetingStatusValue)}
                  options={MEETING_STATUS_OPTIONS as unknown as { value: string; label: string }[]}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Data</label>
              <DateInput value={date} onChange={setDate} placeholder="dd/mm/aaaa" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="meeting-time" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Hora
              </label>
              <input
                id="meeting-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Duração (min)
              </label>
              <Input
                type="number"
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="60"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Local</label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Endereço, sala ou link da call"
              />
            </div>
          </div>

          {/* Participantes */}
          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
              Participantes
            </span>

            {/* Já existentes (edit) */}
            {props.mode === 'edit' && props.meeting.participants.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {props.meeting.participants.map((p) => {
                  const label = participantLabel(p, props.memberMap, props.clientMap);
                  const isClient = !!p.client_id;
                  return (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]"
                    >
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-semibold uppercase text-white"
                        style={{ backgroundColor: isClient ? 'var(--color-chip-success-fg)' : '#5b6b7f' }}
                      >
                        {initialsOf(label)}
                      </span>
                      <span className="max-w-[160px] truncate">{label}</span>
                      <button
                        type="button"
                        onClick={() => props.onRemoveParticipant(p.id)}
                        className="ml-0.5 text-[var(--color-text-tertiary)] hover:text-[var(--color-error-600)]"
                        aria-label="Remover"
                      >
                        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                          <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                        </svg>
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Pendentes (create) */}
            {props.mode === 'create' && props.pendingParticipants.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {props.pendingParticipants.map((p, i) => {
                  const memberOpt = p.userId ? props.memberOptions.find((m) => m.value === p.userId) : null;
                  const clientOpt = p.clientId ? props.clientOptions.find((c) => c.value === p.clientId) : null;
                  const label = memberOpt?.label ?? clientOpt?.label ?? p.name ?? 'Participante';
                  const isClient = !!p.clientId;
                  return (
                    <span
                      key={`pending-${i}-${label}`}
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]"
                    >
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-semibold uppercase text-white"
                        style={{ backgroundColor: isClient ? 'var(--color-chip-success-fg)' : '#5b6b7f' }}
                      >
                        {initialsOf(label)}
                      </span>
                      <span className="max-w-[160px] truncate">{label}</span>
                      <button
                        type="button"
                        onClick={() => props.onRemovePendingParticipant(i)}
                        className="ml-0.5 text-[var(--color-text-tertiary)] hover:text-[var(--color-error-600)]"
                        aria-label="Remover"
                      >
                        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                          <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                        </svg>
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-[140px_1fr_auto]">
              <Select
                value={participantType}
                onChange={(v) => setParticipantType(v as 'member' | 'client' | 'custom')}
                options={[
                  { value: 'member', label: 'Membro' },
                  { value: 'client', label: 'Cliente' },
                  { value: 'custom', label: 'Nome livre' },
                ]}
              />
              {participantType === 'member' && (
                <Select
                  value={participantMemberId}
                  onChange={setParticipantMemberId}
                  options={props.memberOptions}
                  placeholder="Selecionar membro"
                />
              )}
              {participantType === 'client' && (
                <Select
                  value={participantClientId}
                  onChange={setParticipantClientId}
                  options={props.clientOptions}
                  placeholder="Selecionar cliente"
                />
              )}
              {participantType === 'custom' && (
                <Input
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Nome do participante"
                />
              )}
              <Button variant="ghost" onClick={handleAddParticipant}>
                <PlusIcon className="h-4 w-4 shrink-0" />
                Adicionar
              </Button>
            </div>
          </div>

          {/* Campos de edição: ata + próximos passos */}
          {props.mode === 'edit' && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Ata / Resumo
                </label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={4}
                  placeholder="O que foi discutido..."
                  className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Próximos passos
                </label>
                <textarea
                  value={nextSteps}
                  onChange={(e) => setNextSteps(e.target.value)}
                  rows={3}
                  placeholder="Ações, responsáveis, prazos..."
                  className="flex w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>
            </>
          )}

          {error && <p className="text-[13px] text-[var(--color-error-600)]">{error}</p>}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          {props.mode === 'edit' ? (
            <button
              type="button"
              onClick={props.onDelete}
              className="text-[13px] font-medium text-[var(--color-error-600)] hover:underline"
            >
              Excluir
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={props.onClose}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={props.isSaving || !title.trim()}>
              {props.isSaving ? 'Salvando…' : props.mode === 'create' ? 'Criar' : 'Salvar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

