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
import { portalDeliveryAssetsRouter } from './routers/portal-delivery-assets.router';
import { portalImagesRouter } from './routers/portal-images.router';
import { portalImageAssetsRouter } from './routers/portal-image-assets.router';
import { portalShoppingRouter } from './routers/portal-shopping.router';
import { portalShoppingAssetsRouter } from './routers/portal-shopping-assets.router';
import { profileRouter } from './routers/profile.router';
import { billingRouter } from './routers/billing.router';
import { couponsRouter } from './routers/coupons.router';
import { adminRouter } from './routers/admin.router';
import { adminEmailsRouter } from './routers/admin-emails.router';
import { projectRoomsRouter } from './routers/project-rooms.router';
import { contractTemplatesRouter } from './routers/contract-templates.router';
import { contractsRouter } from './routers/contracts.router';
import { servicesRouter } from './routers/services.router';
import { contractInstallmentsRouter } from './routers/contract-installments.router';
import { projectStagesRouter } from './routers/project-stages.router';
import { contractAddendaRouter } from './routers/contract-addenda.router';
import { companyRoomsRouter } from './routers/company-rooms.router';
import { companyStagesRouter } from './routers/company-stages.router';
import { receiptsRouter } from './routers/receipts.router';
import { tasksRouter } from './routers/tasks.router';
import { meetingsRouter } from './routers/meetings.router';
import { timeEntriesRouter } from './routers/time-entries.router';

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
  portalDeliveryAssets: portalDeliveryAssetsRouter,
  portalImages: portalImagesRouter,
  portalImageAssets: portalImageAssetsRouter,
  portalShopping: portalShoppingRouter,
  portalShoppingAssets: portalShoppingAssetsRouter,
  profile: profileRouter,
  billing: billingRouter,
  coupons: couponsRouter,
  admin: adminRouter,
  adminEmails: adminEmailsRouter,
  projectRooms: projectRoomsRouter,
  contractTemplates: contractTemplatesRouter,
  contracts: contractsRouter,
  services: servicesRouter,
  contractInstallments: contractInstallmentsRouter,
  projectStages: projectStagesRouter,
  contractAddenda: contractAddendaRouter,
  companyRooms: companyRoomsRouter,
  companyStages: companyStagesRouter,
  receipts: receiptsRouter,
  tasks: tasksRouter,
  meetings: meetingsRouter,
  timeEntries: timeEntriesRouter,
});

export type AppRouter = typeof appRouter;
