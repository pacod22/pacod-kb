// The search's own address (web/routers/broker.py broker_search), which htmx asked for the
// results: an admin who opens it goes to the Broker page, searching for the same.
import { searchPage } from '#lib/server/broker.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => searchPage(locals, url);
