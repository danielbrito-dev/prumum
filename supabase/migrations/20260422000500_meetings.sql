-- Sprint 9: Reuniões e visitas (meetings + participantes)

-- -----------------------------------------------------------------------
-- meetings: reuniões internas / com cliente + visitas à obra
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'meeting', -- meeting | visit
  title text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  duration_minutes integer,
  location text,
  status text NOT NULL DEFAULT 'scheduled', -- scheduled | done | cancelled
  summary text,
  next_steps text,
  created_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meetings_company ON public.meetings(company_id);
CREATE INDEX IF NOT EXISTS idx_meetings_project ON public.meetings(project_id);
CREATE INDEX IF NOT EXISTS idx_meetings_scheduled_at ON public.meetings(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON public.meetings(status);

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_meetings_all" ON public.meetings;
CREATE POLICY "team_meetings_all" ON public.meetings
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

DROP TRIGGER IF EXISTS set_updated_at_meetings ON public.meetings;
CREATE TRIGGER set_updated_at_meetings
  BEFORE UPDATE ON public.meetings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------
-- meeting_participants: participantes (membro, cliente, nome livre)
-- Validação de "pelo menos um preenchido" é feita no router (menos chato
-- de manter que CHECK constraint).
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meeting_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meeting_participants_meeting ON public.meeting_participants(meeting_id);
CREATE INDEX IF NOT EXISTS idx_meeting_participants_user ON public.meeting_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_meeting_participants_client ON public.meeting_participants(client_id);

ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;

-- Policy via JOIN com meetings (a tabela não tem company_id própria).
DROP POLICY IF EXISTS "team_meeting_participants_all" ON public.meeting_participants;
CREATE POLICY "team_meeting_participants_all" ON public.meeting_participants
  FOR ALL USING (
    meeting_id IN (
      SELECT id FROM public.meetings
      WHERE company_id IN (SELECT public.current_user_company_ids())
    )
  );
