"""kb-api: the levels of the knowledge base (docs/levels.md).

Organisations, their workspaces and people's private spaces: who may see and change what in
them, and the documents they hold. The documents themselves are in the pipeline, one project
per space; this service keeps the rest in a database of its own.

Only kb-ui calls it, with the signed-in person's own access token; nothing is published to the
internet. It imports neither ``pipeline`` nor ``web`` (its image has neither): the pipeline opens
untrusted files and must not hold who may read what.
"""
