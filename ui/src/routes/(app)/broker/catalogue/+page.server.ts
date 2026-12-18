// The catalogue's own address (web/routers/broker.py broker_catalogue), which htmx asked after the connection
// changed: an admin who opens it goes to the Broker page, which shows it.
import { thePage } from '#lib/server/broker.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => thePage(locals);
