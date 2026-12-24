# AI Engineer coverage map

Approved 11 Dec 2026 with three changes: a "first LLM call" mini project in week 3, the stretch modules (G, I)
last and only after the learner confirms, and every LLM or Ollama lab states its download size and defaults to
the fake client or the learner's own free-tier key.

A plan for turning MERN Sprint into an **AI Engineer course (Python + LLM applications)**. Nothing in the
app or the existing content changes because of this file. The MERN and Senior Web tracks stay as they are.

The sources below are used as a **topic map only**. Every lesson will be written from scratch in our own
words. No paid courses, transcripts or third-party notes repositories are used.

Last researched: 11 Dec 2026.

## Sources read

These are search-result summaries and public docs or blog pages. The full pages were not studied line by line.

| Code | Source | What it told us | Confidence |
|---|---|---|---|
| RM1 | DeepLearning.AI, "The AI Engineering Skills Map" (The Batch) | AI engineering is a set of skills: Python, LLM apps, RAG, agents, evals, production | Medium (summary only) |
| RM2 | Scrimba, Dataquest, KDnuggets, Udacity: 2026 AI engineer roadmaps | Python first, then LLM APIs, RAG, agents, deployment, one end-to-end project | Medium (they mostly agree) |
| JOB1 | InterviewStack.io analyses (3,449 and 390 AI engineer postings, on dev.to) | Python 71% and LLMs 66% are table stakes. In the smaller sample, evals appear in 56%, agents 50%, RAG 26% | Low to medium (vendor, non-random sample) |
| JOB2 | Heavybit, "So You Want to Be an AI Engineer?" (31 postings) | Evals appear in 61% of postings | Low (small sample) |
| JOB3 | Dice / LinkedIn fastest-growing roles 2026 | Demand for agentic AI is growing fast | Low (headline figures) |
| PY | docs.python.org tutorial (section titles) | Order of the Python basics | High |
| FA | fastapi.tiangolo.com: release notes, install, deployment/versions | FastAPI 0.166.0 (9 Dec 2026). Pydantic v2 (2.14.x). Docs install with `uv add "fastapi[standard]"`. Pin versions in production | High |
| OAI | developers.openai.com: Responses API, structured outputs, function calling | OpenAI-style API shape: messages and tools, `json_schema` strict mode, function-call items | High |
| ANT | platform.claude.com: tool use, structured outputs, prompt caching | Anthropic shape: `tools`, `strict` tool use, `output_config.format` for JSON, prompt caching (automatic or explicit breakpoints; prefix order tools, system, messages) | High |
| PGV | postgresql.org news: pgvector 0.7.0 and 0.8.0; pgvector GitHub wiki | HNSW and IVFFlat, `halfvec` (0.7), iterative index scans for filtered search (0.8). The latest upstream version was **not confirmed** | Medium |
| LG | LangChain blog and docs: LangChain and LangGraph 1.0 (Oct 2025) | LangGraph 1.0 is stable. `create_react_agent` is deprecated in favour of LangChain's `create_agent` | High |
| LI | LlamaIndex | No 2026 news found. It is covered as an overview only, from its public docs | Low |
| MCP | modelcontextprotocol.io spec 2026-07-28 and changelog | Fifth spec release. Stateless core, extensions framework. Roots, Sampling and Logging are deprecated. HTTP+SSE is deprecated in favour of Streamable HTTP | High |
| EV | Eval tool comparisons (MachineLearningMastery, Comet, Arize, Braintrust; vendors marked) | Promptfoo (prompt comparison, red-teaming), DeepEval (pytest-style), RAGAS (RAG metrics, each metric costs LLM calls), Langfuse (tracing) | Medium (several are vendors) |
| PYO | pyodide.org: "Interrupting execution", "Using Pyodide in a web worker"; Zenodo release record | Workers are supported. Interrupts need a SharedArrayBuffer and COOP/COEP headers. Latest version **not confirmed** (0.29.3 seen, Jan 2026) | Medium |
| OLL | Ollama library pages and secondary lists | `llama3.2:1b` about 1.3 GB, `gemma3:1b` about 815 MB. Small Qwen sizes vary by quantization. Check before you download | Medium |

## Legend

- **CORE**: needed to get hired as a junior or mid AI engineer. **STRETCH**: optional.
- **Run mode**: where the learner's code runs.
  - `Pyodide`: in the browser, in the new Python practice mode (Phase 1).
  - `Local Lab`: on the learner's machine (VS Code + terminal). All FastAPI, LLM, vector database and Docker work is here.
  - `Fake LLM`: the lab's tests use a fake LLM client, so they cost nothing. Real runs are optional: (1) your own free-tier API key, (2) a small local model through Ollama, or (3) the fake client.
  - `Reading`: theory and quizzes only.
- **Hours**: one learner's estimate per lesson: theory + practice + assignment.
- Every lesson uses the existing format: revision card, mental model, theory, worked example, common mistakes,
  interview questions, practice, assignment, 3 hints, links, and predict-the-output where it fits. Each topic
  gets a topic assessment, and each module a module test.

---

## Reused from the existing course (no new lessons)

These are language-agnostic and already written. The AI plan links to them. Some get a short "Python note" section in Phase 2.

| Lesson | Used for | Hours |
|---|---|---|
| `terminal-basics`, `git-basics`, `github-basics` | Week 1 setup | 3 |
| `sdb-joins`, `sdb-sql-indexes`, `sdb-normalization`, `sdb-query-plans` | SQL before `pyb-sql-python` and `rag-pgvector` | 4 |
| `sn-docker`, `sn-cicd` | Before `prod-docker-python` and `prod-ci-python` | 2 |
| `security-basics` | Before `prod-prompt-injection` | 1 |
| `sd-design-template`, `sd-caching`, `sd-rate-limiting`, `sd-queues`, `sd-observability` | Module F and interview system design | 4 |
| `senior-dsa` problems | Python solutions are added in module I (stretch) | — |
| **Total reused** | **about 15 lessons** | **about 14 h** |

---

## Module A: Python foundations (CORE). 14 lessons, about 23 h

Written for someone who already knows JavaScript. Each lesson has a short "In JS you'd…" comparison.

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| A1 | `py-setup-venv` | Install Python 3.12+, REPL, running scripts, `venv`, `pip` and `uv`, VS Code Python extension | Local Lab | 1.5 |
| A2 | `py-values-types` | int/float/str/bool/None, f-strings, truthiness, `is` vs `==`, mutability | Pyodide | 1.5 |
| A3 | `py-control-flow` | if/elif, for/while, `range`, `enumerate`, `zip`, `match`, `break/else` | Pyodide | 1.5 |
| A4 | `py-lists-tuples` | Lists, tuples, slicing, unpacking, sorting with `key`, copying | Pyodide | 1.5 |
| A5 | `py-dicts-sets` | Dicts, sets, `get`/`setdefault`, `defaultdict`, `Counter` | Pyodide | 1.5 |
| A6 | `py-comprehensions` | List, dict and set comprehensions, generator expressions, readability limits | Pyodide | 1.5 |
| A7 | `py-functions` | Defaults (the mutable-default trap), `*args/**kwargs`, keyword-only, scope, closures, lambda | Pyodide | 2 |
| A8 | `py-errors` | try/except/else/finally, raising, custom exceptions, `raise … from`, EAFP | Pyodide | 1.5 |
| A9 | `py-modules-packages` | Imports, `__name__ == "__main__"`, packages, `pyproject.toml`, `uv` projects | Local Lab | 1.5 |
| A10 | `py-files-json` | `pathlib`, `with open`, JSON and CSV, encodings | Pyodide + Local Lab | 1.5 |
| A11 | `py-classes` | Classes, `__init__`, dunder methods, `@property`, `@dataclass`, composition vs inheritance | Pyodide | 2 |
| A12 | `py-iterators-generators` | Iterator protocol, `yield`, lazy pipelines, `itertools` | Pyodide | 2 |
| A13 | `py-decorators-context` | Decorators, `functools.wraps`, `lru_cache`, context managers | Pyodide | 2 |
| A14 | `py-typing` | Type hints, unions, `Optional`, generics, `TypedDict`, `Protocol`, running mypy or pyright | Pyodide + Local Lab | 1.5 |

Topics: **basics** (A1–A6), **functions and errors** (A7–A8), **programs** (A9–A10), **advanced Python** (A11–A14).

## Module B: Python for APIs and data (CORE). 14 lessons, about 25.5 h

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| B1 | `pyb-async-basics` | `asyncio`, `async/await`, the event loop compared with JS, `gather` | Pyodide | 2 |
| B2 | `pyb-async-patterns` | Timeouts, cancellation, `TaskGroup`, semaphores for concurrency limits, retry with backoff | Pyodide | 2 |
| B3 | `pyb-httpx` | Sync and async clients, timeouts, status errors, retries, streaming responses | Local Lab | 1.5 |
| B4 | `pyb-pydantic` | `BaseModel`, validation, field validators, `model_dump`, JSON Schema output | Pyodide (if supported) + Local Lab | 2 |
| B5 | `pyb-settings-secrets` | Env vars, `.env` + `.gitignore`, `pydantic-settings`, never committing keys | Local Lab | 1 |
| B6 | `pyb-fastapi-basics` | Routes, path and query params, request bodies, response models, `/docs` | Local Lab | 2 |
| B7 | `pyb-fastapi-deps-errors` | Dependency injection, `HTTPException`, exception handlers, middleware, CORS | Local Lab | 2 |
| B8 | `pyb-fastapi-streaming` | Async endpoints, background tasks, `StreamingResponse` and server-sent events | Local Lab | 2 |
| B9 | `pyb-sql-python` | `psycopg` with parameterised queries, SQLAlchemy 2.0 basics, Alembic migrations overview | Local Lab | 2 |
| B10 | `pyb-pytest` | Tests, fixtures, `parametrize`, `monkeypatch`, fakes vs mocks | Pyodide + Local Lab | 2 |
| B11 | `pyb-pytest-apis` | FastAPI `TestClient`, testing async code, test databases | Local Lab | 1.5 |
| B12 | `pyb-numpy` | Arrays, vectorisation, broadcasting, dot product, norms, cosine similarity | Pyodide | 2 |
| B13 | `pyb-pandas` | DataFrames, selecting, filtering, `groupby`, `merge`, reading CSV | Pyodide | 2 |
| B14 | `pyb-jupyter-cli-logging` | Jupyter notebooks, the `logging` module, small CLIs with `argparse` or `typer` | Local Lab | 1.5 |

Topics: **async** (B1–B3), **validation** (B4–B5), **FastAPI** (B6–B8), **data and SQL** (B9, B12–B13), **testing and tools** (B10–B11, B14).

## Module C: LLM fundamentals (CORE). 12 lessons, about 19 h

Provider-neutral. Each lesson shows the OpenAI-style and the Anthropic request shapes side by side, behind
one small `LLMClient` interface with a `FakeLLM` used in every test.

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| C1 | `llm-how-models-work` | Next-token prediction, training vs inference, base vs instruction-tuned, picking a model | Pyodide (bigram model) | 1.5 |
| C2 | `llm-tokens-context` | Tokens and tokenizers, counting tokens, context windows, "lost in the middle" | Pyodide | 1.5 |
| C3 | `llm-sampling` | Temperature, top-p, max tokens, stop sequences, why outputs vary | Pyodide (simulated sampler) | 1 |
| C4 | `llm-first-call` | Messages (system/user/assistant), SDKs, API keys from env, the `LLMClient` interface + `FakeLLM` | Local Lab, Fake LLM | 2 |
| C5 | `llm-prompting` | Clear instructions, few-shot examples, delimiters and XML tags, step-by-step reasoning, templates | Local Lab, Fake LLM | 2 |
| C6 | `llm-structured-outputs` | JSON schema and strict mode, parsing into Pydantic, validate and retry | Local Lab, Fake LLM | 2 |
| C7 | `llm-tool-calling` | Tool definitions, the call → run → return loop, parallel calls, tool errors | Local Lab, Fake LLM | 2 |
| C8 | `llm-streaming` | Streaming events, partial text, forwarding a stream through FastAPI | Local Lab, Fake LLM | 1.5 |
| C9 | `llm-conversations-multimodal` | Conversation state, trimming and summarising history, image and PDF inputs (brief) | Local Lab, Fake LLM | 1.5 |
| C10 | `llm-cost-latency` | Pricing per token, time to first token, prompt caching, batch APIs, model routing | Pyodide (cost calculator) | 1.5 |
| C11 | `llm-errors-limits` | 429 and 5xx errors, retry with jitter, timeouts, fallback models | Local Lab, Fake LLM | 1.5 |
| C12 | `llm-safety-basics` | Prompt injection (direct and indirect), least privilege, output handling, PII redaction, when *not* to use an LLM | Pyodide (redaction, tool policy) | 1 |

## Module D: Embeddings, vector search and RAG (CORE). 12 lessons, about 19.5 h

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| D1 | `rag-embeddings` | What an embedding is, cosine vs dot vs L2, embedding APIs and local embedding models | Pyodide | 1.5 |
| D2 | `rag-why-rag` | RAG vs long context vs fine-tuning vs tools, the pipeline end to end | Pyodide (keyword RAG) | 1 |
| D3 | `rag-loading-chunking` | Loading text, Markdown and PDF, fixed and recursive chunking, splitting by heading, overlap, metadata | Pyodide | 2 |
| D4 | `rag-search-from-scratch` | Brute-force top-k with NumPy, why it stops scaling | Pyodide | 1.5 |
| D5 | `rag-ann-indexes` | ANN, HNSW, IVF, recall vs speed, FAISS; Chroma as an alternative (not run) | Local Lab | 1.5 |
| D6 | `rag-pgvector` | Postgres + pgvector in Docker, `vector`/`halfvec`, HNSW index, metadata filters, iterative scans | Local Lab (Postgres steps optional, not run in checks) | 2 |
| D7 | `rag-pipeline` | Retrieve, then generate: context prompts, citations, "I don't know" | Local Lab, Fake LLM | 2 |
| D8 | `rag-hybrid-search` | Keyword search (BM25, Postgres full-text), reciprocal rank fusion, score fusion | Pyodide (BM25, RRF) | 1.5 |
| D9 | `rag-reranking` | Cross-encoders, LLM reranking, choosing k | Local Lab, Fake LLM | 1.5 |
| D10 | `rag-query-transform` | Query rewriting, multi-query, HyDE, routing by metadata, decomposition | Local Lab, Fake LLM | 1.5 |
| D11 | `rag-evaluation` | recall@k, MRR, nDCG, faithfulness and answer relevance, golden sets, RAGAS overview | Pyodide | 2 |
| D12 | `rag-production` | RAG failure modes and debugging, ingestion jobs (content hashes), re-indexing, freshness, per-user document access, caching | Local Lab | 1.5 |

## Module E: Agents (CORE). 11 lessons, about 17.5 h

Primitives first, in plain Python. Frameworks come last.

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| E1 | `ag-what-is-an-agent` | Workflows vs agents, when an agent is worth the cost | Pyodide | 1 |
| E2 | `ag-loop-from-scratch` | The agent loop, stop conditions, max steps, logging each step | Local Lab, Fake LLM | 2 |
| E3 | `ag-tool-design` | Names, descriptions and schemas that models use well, errors as results, idempotent tools | Local Lab, Fake LLM | 1.5 |
| E4 | `ag-workflow-patterns` | Chaining, routing, parallel calls, orchestrator-workers, evaluator-optimizer | Local Lab, Fake LLM | 2 |
| E5 | `ag-planning-reflection` | Plan-then-execute, ReAct, self-critique and its limits | Local Lab, Fake LLM | 1.5 |
| E6 | `ag-memory-state` | Short-term context, long-term memory store, summaries, saving and resuming state | Local Lab, Fake LLM | 1.5 |
| E7 | `ag-mcp-concepts` | MCP hosts, clients, servers; tools, resources, prompts; stdio and Streamable HTTP; what changed in 2026-07-28 | Pyodide | 1.5 |
| E8 | `ag-mcp-server` | Build a small MCP server in Python with the official SDK and call it from a client | Local Lab | 2 |
| E9 | `ag-safety-human-in-loop` | Approval steps, budgets, tool permissions, sandboxing | Local Lab, Fake LLM | 1.5 |
| E10 | `ag-langgraph` | Rebuild the E2 agent as a LangGraph state graph: nodes, edges, checkpoints | Local Lab, Fake LLM | 2 |
| E11 | `ag-frameworks-overview` | LangChain, LlamaIndex, provider agent SDKs: plain code or framework? | Pyodide | 1 |

## Module F: Evaluation and production (CORE). 12 lessons, about 19 h

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| F1 | `prod-evals-intro` | Why evals, error analysis, building a golden dataset, eval-driven development | Pyodide | 1.5 |
| F2 | `prod-eval-methods` | Exact and regex checks, assertions, LLM-as-judge (biases, calibration), pairwise, human review | Local Lab, Fake LLM | 2 |
| F3 | `prod-evals-in-ci` | Evals as pytest tests, baselines and regression thresholds, overview of Promptfoo, DeepEval, RAGAS | Local Lab, Fake LLM | 2 |
| F4 | `prod-tracing` | Logging LLM calls, traces and spans, OpenTelemetry, Langfuse overview | Local Lab, Fake LLM | 1.5 |
| F5 | `prod-guardrails` | Input and output checks, moderation, PII redaction, schema checks | Local Lab, Fake LLM | 1.5 |
| F6 | `prod-prompt-injection` | Direct and indirect injection, data exfiltration, tool abuse, layered defences | Local Lab, Fake LLM | 2 |
| F7 | `prod-caching-cost` | Exact and semantic caches, prompt caching, per-user budgets, cost dashboards | Local Lab, Fake LLM | 1.5 |
| F8 | `prod-rate-limits-fallbacks` | Concurrency limits, queues, per-user quotas, circuit breaker, provider fallback | Local Lab, Fake LLM | 1.5 |
| F9 | `prod-prompt-management` | Prompts as versioned files, config, comparing versions, gradual rollout | Local Lab, Fake LLM | 1 |
| F10 | `prod-docker-python` | Dockerfile for FastAPI with `uv`, multi-stage builds, compose with Postgres + pgvector | Local Lab, Fake LLM (Docker optional) | 1.5 |
| F11 | `prod-deploy` | Deploying to a free tier, secrets, health checks, logs, smoke test, rollback | Local Lab, Fake LLM (hosting optional) | 1.5 |
| F12 | `prod-ci-python` | GitHub Actions: ruff, mypy, pytest, evals with the fake client | Local Lab, Fake LLM (GitHub optional) | 1.5 |

The lessons share one project, `prod-lab`: a support assistant that gets one more layer in each lesson. The plan does F12 (CI, Day 65)
before F11 (deploy, Day 66), so a green check comes before the first release.

## Module G: Light ML foundations (STRETCH). 6 lessons, about 9.5 h

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| G1 | `ml-what-is-ml` | Supervised vs unsupervised, features and labels, train/validation/test split | Pyodide | 1.5 |
| G2 | `ml-sklearn-first-model` | scikit-learn: linear and logistic regression, pipelines | Pyodide (supported; about 21 MB the first time) | 2 |
| G3 | `ml-metrics` | Accuracy, precision, recall, F1, confusion matrix, ROC-AUC | Pyodide | 1.5 |
| G4 | `ml-overfitting` | Bias and variance, cross-validation, regularisation | Pyodide | 1.5 |
| G5 | `ml-neural-nets-transformers` | Neurons, gradient descent and attention in plain words | Reading + Pyodide (NumPy) | 1.5 |
| G6 | `ml-fine-tuning-hf` | Hugging Face Hub, `transformers` pipelines; fine-tuning vs prompting vs RAG; LoRA idea | Local Lab (LoRA in NumPy; the Hugging Face part is optional) | 1.5 |

**Status: written.** Six lessons, two topic tests and a module test. Everything runs on a normal processor with small data made
in code. PyTorch isn't needed: the LoRA lab uses NumPy, and the `transformers` and `peft` examples are marked "not run", with
their download size (over 420 MB).

## Module H: Guided build-from-scratch projects (CORE). 1 mini project + 5 projects, 11 lessons, about 40 h

Each project has two milestone lessons, like the existing `senior-projects`. Every project's tests use the fake client.

| Project | Milestone 1 | Milestone 2 | After | Hours |
|---|---|---|---|---|
| P0 Mini: first LLM call | `proj-first-llm-call`: one Python script that sends a prompt and prints the reply. Fake client first, then optionally your own key or Ollama | (single lesson) | B5 (week 3) | 2 |
| P1 CLI summarizer | `proj-summarizer-m1`: CLI that reads a file, prompt template, fake and real clients | `proj-summarizer-m2`: long files with chunk-then-combine, streaming, token and cost report | C8 | 4 |
| P2 FastAPI LLM service | `proj-llm-api-m1`: endpoints with structured outputs, validation, tests | `proj-llm-api-m2`: streaming, retries, per-user rate limit, logging | C11 | 6 |
| P3 RAG over documents | `proj-rag-m1`: ingest + chunk + index in a file (pgvector optional) + answer with citations | `proj-rag-m2`: hybrid search, reranking, an eval set with recall@k and faithfulness | D11 | 8 |
| P4 Tool-using agent | `proj-agent-m1`: agent loop with 3 tools, max steps, traces | `proj-agent-m2`: tools served through your own MCP server, approval step, budget | E9 | 8 |
| P5 Deployed capstone | `proj-capstone-m1`: design doc + build (RAG or agent of your choice) | `proj-capstone-m2`: evals in CI, Docker, deploy, README with cost numbers | F12 | 12 |

**Status: written.** All 11 lessons. The pgvector store in P3, the Docker and deploy steps in P5, and every call to a real model
are marked "not run": they need software or a key that the course doesn't require. Projects have no topic tests; their own tests
are the check.

## Module I: Interview prep (STRETCH). 8 lessons, about 13 h

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| I1 | `aiint-python-coding-1` | Arrays, strings, hash maps, two pointers: Pythonic solutions | Pyodide | 2 |
| I2 | `aiint-python-coding-2` | Heaps, intervals, BFS/DFS, LRU cache in Python | Pyodide | 2 |
| I3 | `aiint-python-practical` | Write a retry decorator, a token-bucket limiter, a top-k cosine search, a chunker | Pyodide | 2 |
| I4 | `aiint-sd-rag-at-scale` | Design RAG for millions of documents: ingestion, index, access control, freshness, cost | Reading + Pyodide | 1.5 |
| I5 | `aiint-sd-llm-gateway` | Design an LLM gateway: routing, keys, quotas, fallbacks, logging | Reading + Pyodide | 1.5 |
| I6 | `aiint-sd-caching-limits` | Semantic cache, prompt cache, rate limits and quotas at scale | Reading + Pyodide | 1.5 |
| I7 | `aiint-sd-eval-platform` | Design an evaluation and monitoring system | Reading + Pyodide | 1.5 |
| I8 | `aiint-concepts` | Common concept questions: RAG vs fine-tuning, hallucination, agents, evals, safety | Reading | 1 |

**Status: written.** Eight lessons, three topic tests and a module test. Each system design lesson (I4 to I7) has a small exercise
for the browser. I8 is a speaking drill without code.

### Topic "Getting the job" (OPTIONAL). 4 lessons, about 7 h

Added 24 Dec 2026, in the interview module.

| Slug | Lesson | Practice |
|---|---|---|
| `aiint-cv-github` | CV and GitHub: claims that somebody can check | Browser, written assignment |
| `aiint-present-projects` | Presenting a project in two minutes | Browser, written assignment |
| `aiint-behavioural` | Behavioural questions with true stories | Browser, written assignment |
| `aiint-take-home` | A take-home task with ugly data | Browser, written assignment |

**Status: written.** One topic test. The module test of Module I doesn't ask about these lessons. Learners fill in their own facts;
examples in the text are marked as examples.

---

## Module J: Advanced AI engineering (OPTIONAL). 10 lessons, about 17.5 h

Added 23 Dec 2026, after the 84-day plan. Nothing in Days 1–84 depends on it.

| # | Slug | Lesson | Practice |
|---|---|---|---|
| J1 | `adv-context-engineering` | Context engineering: decide what the model sees | Browser |
| J2 | `adv-agentic-retrieval` | Agentic retrieval: search, look, search again | Browser |
| J3 | `adv-text-to-sql` | Text-to-SQL, safely | Browser (SQLite) |
| J4 | `adv-messy-documents` | Messy documents: scans, tables and photos | Browser |
| J5 | `adv-multi-agent` | Multi-agent systems: when to delegate, and when not to | Browser |
| J6 | `adv-agent-evals` | Evaluating agents: the path, not only the answer | Browser |
| J7 | `adv-red-teaming` | Red-teaming: attack your own app first | Browser, written assignment |
| J8 | `adv-improvement-loop` | The improvement loop: from bad answers to better ones | Browser |
| J9 | `adv-chat-ui` | A chat interface in React: streaming, stop, errors, sources | Browser (React) |
| J10 | `adv-open-models` | Running open models: memory, speed and cost | Browser, arithmetic only |

**Status: written.** Three topic tests and a module test. Everything uses the fake model and plain Python: no package
to install. J10 needs only a processor. Its one download (Ollama with a 523 MB model) is optional and marked "not run".

### Project P6: research desk (OPTIONAL). 2 milestones, about 9 h

Lives in the module "Guided projects". It reuses four files from P4.

| Milestone | What |
|---|---|
| `proj-research-m1` | An agent that searches pages and a database, a source for every sentence, a check in code with one repair |
| `proj-research-m2` | A scorecard for ending, proof and steps; nine attacks with a fake model that obeys every trick; taking away one wall at a time |

**Status: written.** 57 tests, all with the fake model. Runs with a real model are marked "not run".

## Module K: Working as an AI engineer (OPTIONAL). 9 lessons, about 16.5 h

Added 24 Dec 2026. In the app: `ai-work`.

| Slug | Lesson | Practice |
|---|---|---|
| `work-agent-tasks` | Giving a coding agent a good task | Browser, written assignment |
| `work-review-generated` | Reviewing code that an AI wrote | Browser |
| `work-tests-safety-net` | Tests as a safety net (mutation testing) | Browser |
| `work-job-queues` | Job queues with leases | Browser, written assignment |
| `work-safe-retries` | Idempotency, retries, outbox | Browser |
| `work-index-sync` | Keeping a search index up to date | Browser |
| `work-cloud-models` | Models on AWS (Bedrock) and Azure (Foundry) | Browser, no account |
| `work-cloud-access` | Roles, small rights, no keys | Browser, written assignment, no account |
| `work-cloud-cost` | Budgets, limits in code, cost per result | Browser, no account |

**Status: written.** Three topic tests and a module test. Plain Python only: no package, no cloud account, no coding agent needed.
Everything that needs an account, Postgres or SQS is marked "not run". Cloud facts were checked in the official docs on 24 Dec 2026.

---

## Module L: Build a talking 3D avatar (STRETCH, added 24 Dec 2026). 26 lessons, about 38 h

How THREE-DIMENSION (Avatar Studio, github.com/ro-hit-ai/THREE-DIMENSION) was built, one feature per lesson, in the order it
happened. Each lesson gives the idea, the real files and pull requests, and a small piece to rebuild by hand. Everything is free and
local: the labs use fake engines by default, and Ollama, eSpeak NG and MediaPipe are optional. It comes after module K, as days 104 to 114, with L21 to L26 (topic `polish`) as days 115 to 120.

| # | Slug | Topics | Run mode | Hours |
|---|---|---|---|---|
| L1 | `avt-stage-tour` | The map of the app, and the 3D stage | Sandpack | 1.5 |
| L2 | `avt-gestures` | Named joints and gestures that fade in and out | JS worker | 1 |
| L3 | `avt-rigged-bodies` | A real body: rigged models, retargeting and dress up | JS worker | 1.5 |
| L4 | `avt-photo-checks` | Photo upload with face checks | Pyodide | 1.5 |
| L5 | `avt-measure-spec` | Measuring the face: from pixels to an avatar spec | Pyodide | 1.5 |
| L6 | `avt-face-texture` | The photo on the face: levelled, cropped and feathered | Pyodide | 1.5 |
| L7 | `avt-face-fit` | Landmarks in their own environment, and fitting a 3D face model | Pyodide | 1.5 |
| L8 | `avt-local-voices` | Local speech behind an interface | Local Lab | 2 |
| L9 | `avt-lip-sync` | Lips on the audio clock | JS worker | 1 |
| L10 | `avt-moods` | Moods and reactions that blend | JS worker | 1 |
| L11 | `avt-ai-chat` | AI chat: a local model answers out loud | Pyodide | 1.5 |
| L12 | `avt-mirror-mode` | Mirror mode: a face tracker in the browser | JS worker | 1.5 |
| L13 | `avt-tell-it` | Tell it what you want: plain rules and undo | JS worker | 1.5 |
| L14 | `avt-heavy-models` | Heavy models, kept optional: a talking photo and a 3D head | Pyodide | 1 |
| L15 | `avt-recording` | Recording the stage to MP4 in the browser | JS worker | 1.5 |
| L16 | `avt-conversation` | Two avatars in conversation | JS worker | 1 |
| L17 | `avt-live-rooms` | Live rooms: a room server that only introduces | Pyodide | 1.5 |
| L18 | `avt-rooms-lab` | Lab: a room server in FastAPI, and two tabs that meet | Local Lab | 2 |
| L19 | `avt-dating-profiles` | Private profiles: sign-up done carefully | Pyodide | 1.5 |
| L20 | `avt-tests-ci` | Tests, fakes and render checks in CI | Local Lab | 2 |
| L21 | `avt-eyes-skin` | Making eyes and skin look real | JS worker | 1.5 |
| L22 | `avt-hair-measure` | Hair measured from a photo | Pyodide | 1.5 |
| L23 | `avt-clean-mic` | A clean microphone in live rooms | JS worker | 1.5 |
| L24 | `avt-touch-present` | The avatar as the menu, and as a presenter | JS worker | 1.5 |
| L25 | `avt-matching` | Matching people, and a "no" that stays private | Pyodide | 1.5 |
| L26 | `avt-how-we-built-it` | How the avatar was really built | Pyodide, written assignment | 1.5 |

**Status: written.** Twenty-six lessons, seven topic tests and a module test (which covers L1 to L20). Every practice and code assignment was run against its tests
(the browser harnesses, run in Node and CPython). The three local labs (`avt-local-voices`, `avt-rooms-lab`, `avt-tests-ci`) were run
on Linux; the eSpeak NG engine, the lab pages in a real browser and the lab's GitHub workflow were not. The totals below are for
modules A to I.

---

## Totals

| Module | Level | Lessons | Hours |
|---|---|---|---|
| A Python foundations | CORE | 14 | 23 |
| B Python for APIs and data | CORE | 14 | 25.5 |
| C LLM fundamentals | CORE | 12 | 19 |
| D Embeddings, vector search, RAG | CORE | 12 | 19.5 |
| E Agents | CORE | 11 | 17.5 |
| F Evaluation and production | CORE | 12 | 19 |
| H Projects (mini + 10 milestones) | CORE | 11 | 40 |
| G Light ML foundations (last, after you confirm) | STRETCH | 6 | 9.5 |
| I Interview prep (last, after you confirm) | STRETCH | 8 | 13 |
| **New lessons** | | **100** | **186** |
| Reused lessons | | about 15 | about 14 |
| **Core path (86 new CORE + 12 reused)** | | **98** | **about 175** |

Plus one topic assessment per topic (about 30) and one module test per module (9).

Optional Module J comes on top: 10 lessons, 17.5 hours, 3 topic tests and a module test. So does the optional project P6: 2 lessons, 9 hours. And the topic "Getting the job": 4 lessons, 7 hours, 1 topic test. And Module K: 9 lessons, 16.5 hours, 3 topic tests and a module test. And Module L: 26 lessons, about 38 hours, 7 topic tests and a module test.

## Study plan: 84 study days (12 core weeks + 2 stretch weeks, 6 days each), then optional Days 85–120

About 3 hours a day, 6 days a week. The 7th day is a rest or review day and is not numbered. The day-by-day
plan is `content/plan/ai-plan.json`.

| Week | Days | What |
|---|---|---|
| 1 | 1–6 | Reused terminal and Git lessons, Python setup, values, control flow, collections, functions, errors |
| 2 | 7–12 | Modules and files, classes, generators, decorators, type hints (Module A test), asyncio basics |
| 3 | 13–18 | Async patterns, httpx, secrets, Pydantic, **mini project: first LLM call (day 16)**, FastAPI basics and errors |
| 4 | 19–24 | FastAPI streaming, SQL refresher (reused), SQL from Python, pytest, testing APIs, NumPy |
| 5 | 25–30 | pandas (Module B test), how LLMs work, tokens, sampling, first API call, prompting, structured outputs, tool calling |
| 6 | 31–36 | Streaming, **P1 summarizer**, conversations, cost, errors, safety (Module C test), **P2 FastAPI service** |
| 7 | 37–42 | Embeddings, chunking, vector search, Docker (reused) and pgvector, RAG pipeline, hybrid search |
| 8 | 43–48 | Reranking, query transformation, RAG evaluation, RAG in production (Module D test), **P3 RAG**, catch-up day |
| 9 | 49–54 | Agents: the loop, tools, workflow patterns, planning, memory, MCP concepts, MCP server |
| 10 | 55–60 | Agent safety, LangGraph and frameworks (Module E test), **P4 agent**, evals intro and methods, evals in CI |
| 11 | 61–66 | Tracing, guardrails, prompt injection, caching, rate limits, prompt management, Docker and CI, deploy (Module F test) |
| 12 | 67–72 | **P5 capstone**: design, build, evals in CI, deploy, demo day |
| 13 | 73–78 | **Stretch, module G**: what ML is, first scikit-learn model, metrics, overfitting, neural nets and transformers, fine-tuning (Module G test) |
| 14 | 79–84 | **Stretch, module I**: Python coding rounds, practical AI coding, AI system design, concept questions, mock interview (Module I test) |
| 15–16 | 85–91 | **Optional, module J**: context and agentic retrieval, text-to-SQL, messy documents, several agents and agent evals, red-teaming, improvement loop and chat UI, open models (Module J test) |
| 16 | 92–94 | **Optional, project P6**: research desk with sources, attacks and a score for the steps |
| 16–17 | 95–97 | **Optional**: getting the job (CV and GitHub, presenting, behavioural questions, take-home task) |
| 17–18 | 98–103 | **Optional, module K**: coding agents, background jobs and data pipelines, AI in the cloud (Module K test) |
| 18–19 | 104–114 | **Optional, module L**: build a talking 3D avatar: stage, photo to face, voice, AI chat, live rooms, shipping (Module L test) |
| 20 | 115–120 | **Optional, module L**: eyes and skin, hair from a photo, clean microphone, touch and presenter, private matching, how it was built |

## LLM labs: cost and safety rules

- Every lab ships with a `FakeLLM` client that returns scripted replies. **All tests use it.** Tests never call a real API.
- Real runs are optional. The learner picks one:
  1. **Your own free-tier API key**, read from an environment variable or `.env`. The key is never in code, and `.env` is in `.gitignore`.
  Labs default to the fake client or your own free-tier key. Every lab that can use Ollama states the download size.
  2. **A small local model through Ollama**: `llama3.2:1b` (about 1.3 GB) or `gemma3:1b` (about 815 MB), plus an
     embedding model for module D (a few hundred MB). Sizes are from Ollama's library pages; check them before downloading.
     **Your C: drive has about 5.4 GB free**, so one small model is the limit unless you free up space.
  3. **The fake client**: everything still works, with canned answers.

## Things to decide before Phase 1

1. **How to load Pyodide.** It isn't in the project yet, so this needs your OK. Options:
   (a) the `pyodide` npm package, with its files copied into the build and served by us;
   (b) loading it from the jsDelivr CDN at run time: nothing to install, but it needs the internet;
   (c) downloading the release files into `client/public/pyodide/`.
   The download size, especially with NumPy and pandas, is **not yet measured**. I'll report it before anything is committed.
2. **Stopping infinite loops.** Pyodide's built-in interrupt needs `SharedArrayBuffer`, which needs
   COOP/COEP headers on every page. Those headers can break the existing Sandpack (React) playground iframes. **Recommended:**
   on timeout, kill the whole worker (`worker.terminate()`) and start a fresh one. This needs no headers. The cost is
   a few seconds of Pyodide reload after a kill.
3. **Which versions to teach.** Python 3.12+, FastAPI 0.16x with Pydantic 2, LangGraph 1.x, MCP spec 2026-07-28.
   The pgvector and Pyodide versions still need confirming from their release pages in Phase 1.
4. **Track names and default.** The current track switch is **Core | Senior**. It becomes **AI (default) | Web (MERN) |
   Senior Web**. Learners who already chose a track keep their choice; only new visitors start on AI.
