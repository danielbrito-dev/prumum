import { router } from './trpc';
import { healthRouter } from './routers/health.router';
import { authRouter } from './routers/auth.router';
import { companiesRouter } from './routers/companies.router';
import { membershipsRouter } from './routers/memberships.router';
import { invitesRouter } from './routers/invites.router';
import { clientsRouter } from './routers/clients.router';
import { projectsRouter } from './routers/projects.router';
import { clientPortalRouter } from './routers/client-portal.router';
import { portalDeliveriesRouter } from './routers/portal-deliveries.router';
import { portalJournalRouter } from './routers/portal-journal.router';
import { portalGuidesRouter } from './routers/portal-guides.router';

export const appRouter = router({
  health: healthRouter,
  auth: authRouter,
  companies: companiesRouter,
  memberships: membershipsRouter,
  invites: invitesRouter,
  clients: clientsRouter,
  projects: projectsRouter,
  clientPortal: clientPortalRouter,
  portalDeliveries: portalDeliveriesRouter,
  portalJournal: portalJournalRouter,
  portalGuides: portalGuidesRouter,
});

export type AppRouter = typeof appRouter;
