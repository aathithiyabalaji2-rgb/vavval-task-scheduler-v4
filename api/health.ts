import { handler } from './_lib/http';
import { hasDb } from './_lib/db';
import { registrationState } from './_lib/access';

/** GET /api/health — the client probes this to decide live vs demo mode. */
export default handler(async () => {
  const db = hasDb();
  const reg = db
    ? await registrationState().catch(() => ({ open: false, invitesEnabled: false }))
    : { open: false, invitesEnabled: false };

  return {
    service: 'vavval-so-task-scheduler',
    status: 'ok',
    db,
    auth: Boolean(process.env.JWT_SECRET),
    registration_open: reg.open,
    invites_enabled: reg.invitesEnabled,
    time: new Date().toISOString(),
  };
});
