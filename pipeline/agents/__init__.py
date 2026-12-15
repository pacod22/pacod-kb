"""The reading agent: advanced reading as a definition an admin edits and versions.

Advanced reading is an agent: the pipeline has its turns (pipeline/reading.py), kb-api runs the
loop, its tools on entries, its decisions and its budget (kb_api/extracting.py). What it may use
and the rules it works under are the capabilities and policies of one template, as a graph
(:mod:`pipeline.agents.graph`) of typed nodes (:mod:`pipeline.agents.registry`), kept as a draft
and as versions that are only ever
added, with a published version and a dev one (:mod:`pipeline.agents.store`). A version's own
values go over AI Management's and the environment's (:mod:`pipeline.agents.effective`); a field
it leaves blank inherits them. While a published version sets a value of its own, AI Management
cannot change that setting (:mod:`pipeline.agents.lock`).

After pacod-ap's agent editor (pacod-api/app/agent_editor): its definition model, not its runtime.
"""
