# Senior Track coverage map

A long-term track alongside the 30-day plan. **The 30-day plan is unchanged.**

Public sources are used as a **topic map only**. Lessons, problem statements, tests and solutions are written from scratch. No paid or copyrighted material is used (no GreatFrontEnd paid questions, Namaste courses, Scribd documents or notes repositories). DSA problems are well-known classics; each statement is written in our own words.

Researched: 3 Dec 2026.

## Sources read

| Source | What was read |
|---|---|
| MDN JavaScript Guide | Chapter and section titles |
| react.dev reference | Hooks, components and API names (v19) |
| Next.js docs | Getting-started section titles |
| nodejs.org Learn | Section titles |
| MongoDB manual | Sharding and indexes headings. The schema design patterns page rendered no headings |
| PostgreSQL tutorial | Chapter titles |
| Redis docs | Data type list |
| System Design Primer (GitHub) | Section headings |
| roadmap.sh | JavaScript, Node.js and System Design node titles |
| GreatFrontEnd public playbooks | Public headings of the JavaScript interview and system design framework pages only |
| Full Stack Open, The Odin Project | Course outlines (read earlier). FSO parts 9 and 11-13 rendered no headings this time |
| Public interview-question articles | Search result summaries, as a frequency signal only |

**CORE** = expected of a senior MERN engineer. **STRETCH** (marked `*`) = deeper or less frequently asked.

## Summary

| Track | Module | Topics | Lessons | of which STRETCH |
|---|---|---|---|---|
| A | Senior · JavaScript Mastery | 4 | 16 | 1 |
| A | Senior · Polyfills and Utilities | 3 | 19 | 1 |
| A | Senior · DSA with JavaScript | 13 | 163 | 23 |
| B | Senior · Advanced React | 6 | 34 | 0 |
| C | Senior · Advanced Node.js | 7 | 27 | 0 |
| C | Senior · Databases | 3 | 13 | 1 |
| D | Senior · Build From Scratch | 5 | 21 | 0 |
| E | Senior · System Design | 3 | 41 | 4 |
| E | Senior · Frontend System Design | 1 | 10 | 2 |
| | **Total** | **45** | **344** | **32** |

- **Assessments:** 45 topic assessments and 9 module tests = 54.
- **DSA:** 13 pattern lessons plus 150 problems (35 easy, 92 medium, 23 hard; hard problems count as STRETCH).

## Track A: Senior · JavaScript Mastery

Module slug `senior-js`. Topic map from: MDN Guide; roadmap.sh/javascript.

### 1. Objects and the object model (4)

- Prototypes and inheritance
- Classes in depth
- Property descriptors, Proxy and Reflect
- Iterators and generators

### 2. Runtime and memory (4)

- Memory management and garbage collection
- Modules in depth (ESM, CJS, cycles)
- Event loop: microtasks vs macrotasks
- Error handling architecture

### 3. Async and functional patterns (3)

- Async patterns and cancellation
- Async iterators and streams `STRETCH`
- Functional patterns

### 4. Predict the output (5)

- Output: closures
- Output: this
- Output: hoisting and scope
- Output: event loop
- Output: promises and async

## Track A: Senior · Polyfills and Utilities

Module slug `senior-utilities`. Topic map from: GreatFrontEnd public interview playbook; MDN; interview articles.

### 1. Function utilities (6)

- Debounce (leading and trailing)
- Throttle
- Curry
- Compose and pipe
- Memoize
- Array method polyfills

### 2. Data utilities (6)

- Flatten
- Deep clone
- Deep equal
- LRU cache
- Event emitter
- getElementsByClassName

### 3. Async utilities (7)

- Promise from scratch
- Promise.all
- Promise.allSettled
- Promise.race and Promise.any
- Retry with backoff
- Concurrency limiter
- Observable `STRETCH`

## Track A: Senior · DSA with JavaScript

Module slug `senior-dsa`. Each topic has 1 pattern lesson, then one lesson per problem (E easy, M medium, H hard).

### 1. Arrays and hashing (1 + 18)

Two sum (E) · Contains duplicate (E) · Valid anagram (E) · Majority element (E) · Move zeroes (E) · Missing number (E) · Group anagrams (M) · Top K frequent elements (M) · Product of array except self (M) · Longest consecutive sequence (M) · Subarray sum equals K (M) · Encode and decode strings (M) · Valid sudoku (M) · Rotate array (M) · Spiral matrix (M) · Set matrix zeroes (M) · First missing positive (H) · Count of smaller numbers after self (H)

### 2. Two pointers (1 + 10)

Valid palindrome (E) · Merge two sorted arrays (E) · Remove duplicates from sorted array (E) · Squares of a sorted array (E) · Two sum on sorted input (M) · Three sum (M) · Container with most water (M) · Sort colors (M) · Boats to carry people (M) · Trapping rain water (H)

### 3. Sliding window (1 + 10)

Best time to buy and sell stock (E) · Maximum average subarray (E) · Longest substring without repeats (M) · Longest repeating character replacement (M) · Permutation in string (M) · Minimum size subarray sum (M) · Fruit into baskets (M) · Max consecutive ones with K flips (M) · Minimum window substring (H) · Sliding window maximum (H)

### 4. Stack (1 + 11)

Valid parentheses (E) · Next greater element (E) · Queue using stacks (E) · Min stack (M) · Evaluate reverse polish notation (M) · Daily temperatures (M) · Decode string (M) · Asteroid collision (M) · Simplify path (M) · Largest rectangle in histogram (H) · Basic calculator (H)

### 5. Binary search (1 + 11)

Binary search (E) · First bad version (E) · Search insert position (E) · First and last position (M) · Search in rotated array (M) · Minimum of rotated array (M) · Search a 2D matrix (M) · Koko eating bananas (M) · Time based key-value store (M) · Median of two sorted arrays (H) · Split array largest sum (H)

### 6. Linked list (1 + 11)

Reverse a linked list (E) · Merge two sorted lists (E) · Detect a cycle (E) · Middle of a list (E) · Remove Nth node from end (M) · Reorder list (M) · Add two numbers (M) · Copy list with random pointer (M) · Find cycle start (M) · Merge K sorted lists (H) · Reverse nodes in K-group (H)

### 7. Trees (1 + 17)

Maximum depth (E) · Invert a binary tree (E) · Same tree (E) · Diameter of a tree (E) · Balanced tree (E) · Subtree of another tree (E) · Level order traversal (M) · Right side view (M) · Validate a BST (M) · Kth smallest in BST (M) · Lowest common ancestor (M) · Build tree from traversals (M) · Count good nodes (M) · Path sum II (M) · BST iterator (M) · Maximum path sum (H) · Serialize and deserialize (H)

### 8. Graphs (1 + 15)

Flood fill (E) · Find if path exists (E) · Number of islands (M) · Max area of island (M) · Clone graph (M) · Rotting oranges (M) · Course schedule (M) · Course schedule order (M) · Pacific Atlantic water flow (M) · Surrounded regions (M) · Number of connected components (M) · Network delay time (M) · Redundant connection (M) · Word ladder (H) · Alien dictionary (H)

### 9. Heaps (1 + 9)

Kth largest in a stream (E) · Last stone weight (E) · Kth largest in an array (M) · K closest points (M) · Task scheduler (M) · Reorganize string (M) · Meeting rooms needed (M) · Median from a data stream (H) · Smallest range covering K lists (H)

### 10. Recursion and backtracking (1 + 11)

Subsets (M) · Subsets with duplicates (M) · Permutations (M) · Combination sum (M) · Combination sum II (M) · Generate parentheses (M) · Letter combinations of a phone number (M) · Word search (M) · Palindrome partitioning (M) · N-queens (H) · Sudoku solver (H)

### 11. Dynamic programming (1 + 15)

Climbing stairs (E) · Minimum cost climbing stairs (E) · House robber (M) · House robber on a circle (M) · Coin change (M) · Longest increasing subsequence (M) · Maximum subarray (M) · Unique paths (M) · Longest common subsequence (M) · Word break (M) · Partition equal subset sum (M) · Decode ways (M) · Maximum product subarray (M) · Edit distance (H) · Burst balloons (H)

### 12. Intervals (1 + 6)

Can attend all meetings (E) · Merge intervals (M) · Insert interval (M) · Non-overlapping intervals (M) · Interval list intersections (M) · Minimum interval for each query (H)

### 13. Tries (1 + 6)

Implement a trie (M) · Add and search words (M) · Replace words (M) · Search suggestions (M) · Maximum XOR of two numbers (M) · Word search II (H)

## Track B: Senior · Advanced React

Module slug `senior-react`. Topic map from: react.dev reference; Next.js docs; interview articles.

### 1. Internals and concurrency (6)

- Fiber and reconciliation
- Render and commit phases
- Concurrent rendering
- useTransition and useDeferredValue
- Suspense for data
- Error boundaries

### 2. APIs and performance (5)

- Portals
- Refs and imperative handles
- Profiling and performance debugging
- Memoization judgment (and the compiler)
- List virtualization

### 3. Patterns and state (7)

- Compound components
- Render props and higher-order components
- Controlled and uncontrolled component APIs
- State architecture: server vs client
- TanStack Query in depth
- Redux Toolkit in depth
- Zustand

### 4. Quality at scale (3)

- Forms at scale
- Accessibility
- Testing strategies

### 5. Server and modern React (3)

- React Server Components
- Next.js: SSR, SSG and streaming
- React 19 features

### 6. Build from scratch (10)

- Autocomplete
- Infinite scroll
- Modal
- Accordion
- Tabs
- Data table with sorting and filtering
- Star rating
- File uploader
- Toast system
- Undo and redo

## Track C: Senior · Advanced Node.js

Module slug `senior-node`. Topic map from: Node.js docs; roadmap.sh/nodejs; OWASP.

### 1. Runtime internals (6)

- Event loop phases
- process.nextTick vs setImmediate
- Streams and backpressure
- Buffers
- worker_threads, cluster and child_process
- Memory leaks and profiling

### 2. Production readiness (3)

- Graceful shutdown
- Error handling strategy
- Logging and observability

### 3. Security (3)

- OWASP risks for Node APIs
- Rate limiting
- Input validation and secrets

### 4. Infrastructure features (4)

- Job queues with BullMQ
- Caching with Redis
- File uploads at scale
- WebSockets and Server-Sent Events

### 5. API design (4)

- Versioning
- Idempotency
- Pagination strategies
- OpenAPI

### 6. Authentication and authorisation (4)

- Sessions in production
- JWT refresh token rotation
- OAuth 2.0 and OpenID Connect
- Role-based access control

### 7. Delivery (3)

- Testing strategy for Node services
- Docker
- CI/CD pipelines

## Track C: Senior · Databases

Module slug `senior-databases`. Topic map from: MongoDB manual; PostgreSQL tutorial and docs; Redis docs.

### 1. MongoDB (6)

- Schema design patterns
- Indexing and explain plans
- Aggregation pipeline in depth
- Transactions
- Replication
- Sharding `STRETCH`

### 2. SQL and PostgreSQL (5)

- Joins
- Normalization
- Indexes
- Transactions and isolation levels
- Reading query plans

### 3. Redis (2)

- Redis data structures
- Redis patterns: cache, lock, pub/sub, streams

## Track D: Senior · Build From Scratch

Module slug `senior-projects`. Topic map from: The Odin Project; Full Stack Open.

### 1. IDE workflow (1)

- VS Code, debugging with breakpoints, terminal, Git, extensions and reading an unfamiliar codebase

### 2. Project 1: auth and task manager (5)

- Brief: requirements, data model, API and folders
- Milestone 1: skeleton and database
- Milestone 2: authentication
- Milestone 3: tasks API with tests
- Milestone 4: React client

### 3. Project 2: e-commerce with payments sandbox (5)

- Brief
- Milestone 1: catalogue API
- Milestone 2: cart
- Milestone 3: checkout and payment sandbox
- Milestone 4: client and webhooks

### 4. Project 3: real-time chat (5)

- Brief
- Milestone 1: auth and rooms
- Milestone 2: WebSocket messaging
- Milestone 3: presence, history and reconnect
- Milestone 4: scaling and tests

### 5. Project 4: capstone of your choice (5)

- Brief and proposal template
- Milestone 1: build the core
- Milestone 2: tests
- Milestone 3: Docker and CI
- Milestone 4: deploy and review

## Track E: Senior · System Design

Module slug `senior-system-design`. Topic map from: System Design Primer; roadmap.sh/system-design.

### 1. Foundations (16)

- Scalability, latency and throughput
- Availability
- CAP and PACELC
- Consistency models
- DNS and CDN
- Load balancing (L4/L7) and reverse proxies
- Caching and invalidation
- Database replication
- Sharding and consistent hashing
- SQL vs NoSQL and indexing
- Message queues and pub/sub
- Rate limiting algorithms
- Idempotency and API gateways
- Microservices vs monolith and service discovery
- Observability
- Back-of-envelope estimation

### 2. Advanced (7)

- Distributed transactions and sagas
- Leader election and consensus `STRETCH`
- Event sourcing and CQRS `STRETCH`
- Circuit breakers and bulkheads
- Backpressure
- Multi-region design `STRETCH`
- Security architecture

### 3. Design questions (18)

- The design template and how to use it
- URL shortener
- Rate limiter
- Pastebin
- News feed
- Chat (WhatsApp-style)
- Notification service
- File storage and sync
- Video streaming
- Search autocomplete
- Ride sharing
- Payment system
- E-commerce
- Ticket booking
- Web crawler
- Distributed cache
- Job scheduler
- Collaborative editor `STRETCH`

## Track E: Senior · Frontend System Design

Module slug `senior-frontend-design`. Topic map from: GreatFrontEnd public playbook (RADIO outline); MDN; web.dev.

### 1. Frontend designs (10)

- A framework for frontend design questions
- News feed
- Chat
- Autocomplete
- Image gallery
- Dashboard
- Video player
- E-commerce product page
- Spreadsheet `STRETCH`
- Design tool `STRETCH`

## Platform limits that affect this track

1. The in-browser JavaScript runner auto-tests timers and promises (added with the Utilities batch); it has no DOM and cannot import modules.
2. The React live preview cannot run tests or load extra packages.
3. Markdown does not render Mermaid, so diagrams will be ASCII.
4. There is no separate "track" setting: Senior modules appear in the sidebar and dashboard next to the 30-day modules.
5. Docker, Redis and PostgreSQL are not installed on this machine, which limits what can be verified by running it.
