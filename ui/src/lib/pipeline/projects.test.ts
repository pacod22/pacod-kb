// What web/routers/pipeline.py and its templates made of the pipeline's list of projects
// (generated from the router's own functions and templates).
import { describe, expect, it } from 'vitest';
import {
	activeSlugOf,
	collectionValue,
	editBlocks,
	findProject,
	listOf,
	projectPath,
	viewBlocks
} from './projects.ts';

describe('a project, as the router and its templates read it', () => {
	it('is the first dict listed with the address’s slug', () => {
		{
			const listed = { projects: [{ slug: 'a' }, { slug: 'a', name: 'second' }] };
			expect(findProject(listed, 'a')).toBe(listed.projects[0]);
		}
		{
			const listed = { projects: ['a', null, ['1'], { slug: 1 }, { slug: '1' }] };
			expect(findProject(listed, '1')).toBe(listed.projects[4]);
		}
		{
			const listed = { projects: [{ slug: true }] };
			expect(findProject(listed, 'True')).toBe(null);
		}
		{
			const listed = { projects: [{ slug: 'a/b' }] };
			expect(findProject(listed, 'a/b')).toBe(listed.projects[0]);
		}
		{
			const listed = { projects: [{ slug: 'A' }] };
			expect(findProject(listed, 'a')).toBe(null);
		}
		{
			const listed = { projects: null };
			expect(findProject(listed, 'a')).toBe(null);
		}
		{
			const listed = { projects: { slug: 'a' } };
			expect(findProject(listed, 'a')).toBe(null);
		}
		{
			const listed = {};
			expect(findProject(listed, 'a')).toBe(null);
		}
		expect(findProject(['a list'], 'a')).toBe(null);
	});

	it('is active by the list’s str() of it', () => {
		expect(activeSlugOf({ active: 'alpha' })).toBe('alpha');
		expect(activeSlugOf({ active: '' })).toBe('');
		expect(activeSlugOf({ active: null })).toBe('');
		expect(activeSlugOf({ active: 0 })).toBe('');
		expect(activeSlugOf({ active: false })).toBe('');
		expect(activeSlugOf({ active: 1 })).toBe('1');
		expect(activeSlugOf({ active: true })).toBe('True');
		expect(activeSlugOf({ active: 1.5 })).toBe('1.5');
		expect(activeSlugOf({ active: [] })).toBe('');
		expect(activeSlugOf({ active: {} })).toBe('');
		expect(activeSlugOf({})).toBe('');
	});

	it('lists what projects.html listed, active as its .get() had it', () => {
		{
			const shown = listOf({ active: null });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual(null);
		}
		{
			const shown = listOf({});
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual('');
		}
		{
			const shown = listOf({ active: 0 });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual(0);
		}
		{
			const shown = listOf({ active: '' });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual('');
		}
		{
			const shown = listOf({ active: 'x' });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual('x');
		}
		{
			const shown = listOf({ projects: null });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual('');
		}
		{
			const shown = listOf({ projects: ['a', null, {}] });
			expect(shown.projects.length).toBe(3);
			expect(shown.active).toEqual('');
		}
		{
			const shown = listOf({ projects: [] });
			expect(shown.projects.length).toBe(0);
			expect(shown.active).toEqual('');
		}
	});

	it('cannot have its collection changed while active or with documents, by the router’s count', () => {
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
				active: 'beta'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
				active: 'alpha'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['This is the active project']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 1 }],
				active: null
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 1 document']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 2 }],
				active: 0
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 2 documents']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '3' }],
				active: ''
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 3 documents']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '3.0' }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: ' 2 ' }],
				active: true
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 2 documents']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '٣' }],
				active: 1
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 3 documents']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 3.7 }],
				active: 1.5
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 3 documents']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0.5 }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: true }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 1 document']);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 'x' }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '1e3' }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 'nan' }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: null }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: -1 }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('kb_alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: '', doc_count: '1_0' }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual(['It has 10 documents']);
			expect(collectionValue(p, 'alpha')).toBe('alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: null, doc_count: 0 }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('alpha');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 7, doc_count: 0 }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('7');
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: [], doc_count: 0 }],
				active: 'x'
			};
			const p = findProject(listed, 'alpha')!;
			expect(editBlocks(p, 'alpha', activeSlugOf(listed))).toEqual([]);
			expect(collectionValue(p, 'alpha')).toBe('alpha');
		}
	});

	it('keeps what a refused edit sent, else the project’s collection', () => {
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
						active: 'beta'
					},
					'alpha'
				)!,
				'alpha',
				''
			)
		).toBe('kb_alpha');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
						active: 'beta'
					},
					'alpha'
				)!,
				'alpha',
				'   '
			)
		).toBe('   ');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
						active: 'beta'
					},
					'alpha'
				)!,
				'alpha',
				'kb_new'
			)
		).toBe('kb_new');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: null, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				''
			)
		).toBe('alpha');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: null, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'   '
			)
		).toBe('   ');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: null, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'kb_new'
			)
		).toBe('kb_new');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 7, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				''
			)
		).toBe('7');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 7, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'   '
			)
		).toBe('   ');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 7, doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'kb_new'
			)
		).toBe('kb_new');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: [], doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				''
			)
		).toBe('alpha');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: [], doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'   '
			)
		).toBe('   ');
		expect(
			collectionValue(
				findProject(
					{
						projects: [{ slug: 'alpha', name: 'Alpha', collection_name: [], doc_count: 0 }],
						active: 'x'
					},
					'alpha'
				)!,
				'alpha',
				'kb_new'
			)
		).toBe('kb_new');
	});

	it('shows its Edit Collection off on its own page by the template’s count', () => {
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
				active: 'beta'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0 }],
				active: 'alpha'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'This is the active project'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 1 }],
				active: null
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 1 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 2 }],
				active: 0
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 2 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '3' }],
				active: ''
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 3 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '3.0' }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 3.0 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: ' 2 ' }],
				active: true
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has  2  document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '٣' }],
				active: 1
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has ٣ document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 3.7 }],
				active: 1.5
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 3.7 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 0.5 }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: true }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has True document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 'x' }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: '1e3' }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 1e3 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 'nan' }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: null }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: -1 }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: '', doc_count: '1_0' }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([
				'Project has 1_0 document(s)'
			]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: null, doc_count: 0 }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: 7, doc_count: 0 }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
		{
			const listed = {
				projects: [{ slug: 'alpha', name: 'Alpha', collection_name: [], doc_count: 0 }],
				active: 'x'
			};
			expect(viewBlocks(findProject(listed, 'alpha')!, activeSlugOf(listed))).toEqual([]);
		}
	});

	// Not Python's: the Python UI wrote a slug into an address as it was.
	it('is addressed by its slug as one segment, as Python’s str() showed it', () => {
		expect(projectPath('a/b?%', 'view')).toBe('/kb/pipeline/projects/a%2Fb%3F%25/view');
		expect(projectPath('тест', 'edit')).toBe('/kb/pipeline/projects/%D1%82%D0%B5%D1%81%D1%82/edit');
		expect(projectPath(null, 'view')).toBe('/kb/pipeline/projects/None/view');
		expect(projectPath(undefined, 'view')).toBe('/kb/pipeline/projects//view');
	});
});
