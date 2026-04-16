import { router } from './trpc';
import { healthRouter } from './routers/health.router';
import { authRouter } from './routers/auth.router';
import { companiesRouter } from './routers/companies.router';
import { membershipsRouter } from './routers/memberships.router';
import { invitesRouter } from './routers/invites.router';
import { clientsRouter } from './routers/clients.router';
import { projectsRouter } from './routers/projects.router';
import { clientPortalRouter } from './routers/client-portal.router';

export const appRouter = router({
  health: healthRouter,
  auth: authRouter,
  companies: companiesRouter,
  memberships: membershipsRouter,
  invites: invitesRouter,
  clients: clientsRouter,
  projects: projectsRouter,
  clientPortal: clientPortalRouter,
});

export type AppRouter = typeof appRouter;
