// The Broker page's connection, overview and catalogue (web/routers/broker.py broker_page):
// read when the page opens and after a change, not for each search.
import { brokerPage } from '#lib/server/broker.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => brokerPage(locals);
