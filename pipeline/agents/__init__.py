"""The reading agent: advanced reading as a definition an admin edits and versions.

Advanced reading (pipeline/extraction.py, with kb-api's rounds in kb_api/extracting.py) runs as
the steps of one template. Their settings are a graph (:mod:`pipeline.agents.graph`) of typed
nodes (:mod:`pipeline.agents.registry`), kept as a draft and as versions that are only ever
added, with a published version and a dev one (:mod:`pipeline.agents.store`). A version's own
values go over AI Management's and the environment's (:mod:`pipeline.agents.effective`); a field
it leaves blank inherits them. While a published version sets a value of its own, AI Management
cannot change that setting (:mod:`pipeline.agents.lock`).

After pacod-ap's agent editor (pacod-api/app/agent_editor): its definition model, not its runtime.
"""
