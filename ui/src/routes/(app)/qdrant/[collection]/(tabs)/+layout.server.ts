// A collection's header (qdrant/collection.html): its figures, read once for its pages. The load
// reads no address, so paging its points or searching reads it no more.
import { collectionHead } from '#lib/server/qdrant.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, params }) =>
	collectionHead(locals, params.collection);
