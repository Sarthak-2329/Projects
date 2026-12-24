# Messenger interview prep

## 1. Project snapshot

Messenger is a browser-based chat application with verified accounts, direct and group messaging, image attachments, history, presence, typing indicators, and read receipts. The browser sends durable operations over HTTP and receives live updates over Socket.IO. MongoDB stores accounts and conversations, Redis can coordinate live API instances and queue email work, and eligible direct-message text is encrypted in the browser. (`README.MD`, `frontend/src/App.jsx`, `backend/src/lib/createApp.js`, `backend/src/lib/socket.js`, `frontend/src/store/useChatStore.js`)

**30 seconds.** “Messenger lets people create verified accounts and chat one-to-one or in groups. I use an HTTP API to save messages to MongoDB and Socket.IO rooms to push updates. The app also handles presence and receipts, queues transactional email through a separate worker when Redis is configured, and supports browser-side encryption for eligible direct-message text.” (`auth.controller.js`, `message.controller.js`, `conversation.controller.js`, `backend/src/lib/{socket,queue}.js`, `frontend/src/lib/crypto.js`)

**Two minutes.** “The core problem is keeping a chat responsive while giving users a durable history. [INFERRED] The intended user is a small group or individuals who want text and image chat from their browser. First, a user signs up, receives a verification link, and gets an HTTP-only session cookie when verification succeeds. The React client restores that session and connects a socket. The user can open a contact or create a group, load a bounded page of messages, send an image or text, and see arrival and read signals. The write goes through an HTTP controller and gets a database ID before a live event goes out. Socket rooms direct events to the right user or group, and Redis can carry broadcasts across instances. If a direct chat has the necessary keys, the browser encrypts text and MongoDB stores ciphertext. Group text, images, and metadata are visible to the service. I’d highlight the distinction between a persistence ACK and a recipient reading the message. The next things I’d improve are membership revocation, reliable retry semantics, and encryption key lifecycle.” (`frontend/src/store/{useAuthStore,useChatStore}.js`, `backend/src/controllers/{auth,message,conversation}.controller.js`, `backend/src/lib/socket.js`, `frontend/src/lib/crypto.js`)

**Scale of the code.** About 6,700 nonblank lines across 69 JavaScript, JSX, and CSS files in the two source trees, backend tests and load scripts. This excludes dependency locks, docs, static binaries, and root/config files. There are two application packages, three API routers, three Mongo models, two Node process entry points and five Compose services. Actual audience, original motivation, and production traffic are [UNKNOWN - ASK ME] (U1, U2). (`backend/package.json`, `frontend/package.json`, `backend/src`, `frontend/src`, `backend/tests`, `backend/loadtest`, `docker-compose.yml`)

## 2. Tech stack and why

The rationales below are [INFERRED]. Personal reasons are [UNKNOWN - ASK ME] (U1). Brace notation in file references names sibling files. Bare controller filenames refer to `backend/src/controllers/`.

| Technology and evidence | Likely fit | Alternatives and project-specific cost |
|---|---|---|
| JavaScript, Node, Express 4 (`backend/package.json`, `backend/src/lib/createApp.js`) | Shared language with React, small middleware surface, I/O-friendly runtime | TypeScript adds request/event contracts and build friction. Fastify supplies schema-first validation, at the cost of porting middleware. Node still spends CPU on bcrypt and JSON parsing. |
| React, Router, Vite, Tailwind (`frontend/package.json`, `frontend/src/App.jsx`, `frontend/tailwind.config.js`) | Component-based SPA and static deployment suit an interactive signed-in app | Next.js adds SSR and integrated routing with more runtime decisions. Vue offers a comparable SPA with a different ecosystem. Vite alone leaves runtime API contracts to the app. |
| Zustand and Axios (`frontend/src/store`, `frontend/src/lib/axios.js`) | Lightweight cross-component socket state and centralized credentialed HTTP | Context plus reducers reduces dependencies but needs update discipline. TanStack Query adds caching and invalidation but still needs socket integration. Current stores mix fetches, timers, UI and auth state. |
| MongoDB and Mongoose ODM (`backend/src/lib/db.js`, `backend/src/models`) | Flexible message shapes, embedded group membership, schema validation | PostgreSQL gives stronger relational constraints and transactional lifecycle. Native Mongo driver removes ODM abstractions but requires explicit validation and serialization. Mongoose refs do not enforce foreign keys. |
| Socket.IO, Redis adapter and ioredis (`backend/src/lib/socket.js`) | Reconnect support and room fan-out without custom WebSocket protocol, with optional cross-instance coordination | Raw WebSocket offers control with hand-built reconnect and rooms. SSE plus HTTP gives simpler receive-only streaming but needs a separate path for typing events. Redis pub/sub gives live fan-out without durable replay. |
| BullMQ and Redis (`backend/src/lib/queue.js`, `backend/src/worker.js`) | Retry policy and separately scalable provider calls | Synchronous Resend calls give immediate feedback at the cost of API latency. A managed queue reduces Redis operations but adds a cloud dependency. Redis here coordinates presence and jobs, with no general query cache. |
| bcryptjs, jsonwebtoken, cookie parser (`auth.controller.js`, `backend/src/lib/utils.js`, `backend/src/middleware/auth.middleware.js`) | Salted password hashes and self-contained signed credentials using an HTTP-only cookie | Argon2id supplies memory hardness and requires dependency/runtime support. Opaque server-side sessions make revocation straightforward and require shared session state. Current JWT middleware still loads the user from MongoDB. |
| Web Crypto and IndexedDB (`frontend/src/lib/crypto.js`) | Browser primitives and durable local key handles | A reviewed messaging protocol adds identity, rotation and forward secrecy at much greater integration cost. TLS plus server-side encryption offers easier recovery with server-readable content. |
| Resend, Cloudinary, Arcjet (`backend/src/lib/{resend,cloudinary,arcjet}.js`) | Buy email delivery, media hosting and request protection | SMTP/SES, object storage with signed uploads, or edge and Redis-backed throttles offer more control with more setup. The repo depends on provider latency, policies and quotas. |
| Docker, nginx, GitHub Actions, Pino, Prometheus client (`docker-compose.yml`, `frontend/nginx.conf`, `.github/workflows/ci.yml`, `backend/src/lib/{logger,metrics}.js`) | Reproducible local topology, same-origin routing, automated checks, structured telemetry | PaaS can handle ingress and TLS with platform constraints. Managed monitoring adds dashboards and alert routing at operational cost. Hosting choice is U3. |

## 3. Architecture

```mermaid
flowchart LR
  UI[React and Zustand] <-->|HTTP and Socket.IO| N[nginx in Compose]
  UI --- K[(IndexedDB keys)]
  N <--> A[Express and Socket.IO]
  A <--> M[(MongoDB)]
  A <--> R[(Redis jobs and presence)]
  A --> C[Cloudinary]
  A --> P[Arcjet]
  R --> W[BullMQ worker]
  W --> E[Resend]
  A -. Direct email fallback .-> E
```

| Area | Responsibility |
|---|---|
| `frontend/src/main.jsx`, `App.jsx`, `pages/`, `components/`, `hooks/` | Bootstrap, route/session gates, account and chat views, user input, message rendering and keyboard sounds. `frontend/public/` contains bundled visual and audio assets. |
| `frontend/src/store/`, `lib/` | `useAuthStore` owns identity, socket, online IDs and unread badges. `useChatStore` owns selected chat, history, typing state and send actions. `crypto.js` owns local keys and crypto. `axios.js` configures credentials and API base. |
| `backend/src/server.js`, `lib/createApp.js`, `lib/socket.js` | Start after Mongo connects, compose Express middleware, share an HTTP server with Socket.IO, attach realtime handlers. `worker.js` is a separate process. |
| `backend/src/routes/`, `middleware/`, `controllers/`, `models/` | MVC-style routing and handler separation with Mongoose models. Middleware chains handle request protection and auth. Controllers coordinate persistence, provider calls, and broadcasts directly. There is no separate repository layer. |
| `backend/src/lib/`, `emails/` | Infrastructure wrappers and helpers for providers, tokens, queues, metrics and logs. Email handlers and templates are shared by worker and fallback. |
| `backend/tests/`, `backend/loadtest/`, `docs/`, root docs and config | Functional tests, k6 workload, operational walkthrough, benchmark record, packaging and CI. |

### Signup and verification

```mermaid
sequenceDiagram
  participant UI as Signup and verification pages
  participant A as Auth router and Arcjet
  participant C as Auth controller
  participant DB as MongoDB
  participant Q as BullMQ and worker
  participant E as Resend
  UI->>A: POST signup
  A->>C: signup
  C->>DB: Save bcrypt hash and verification digest
  C->>Q: Schedule email asynchronously
  C-->>UI: 201 pending verification
  Q->>E: Send raw token link
  UI->>A: POST verify-email with token
  A->>C: verifyEmail
  C->>DB: Find digest and expiry, mark verified, clear token
  C-->>UI: 200 user and JWT cookie
```

Direct fallback runs in the Node API process if queueing is unavailable. Verification also schedules a welcome email. (`frontend/src/pages/{SignUpPage,VerifyEmailPage}.jsx`, `auth.controller.js` `signup`, `verifyEmail`, `backend/src/lib/queue.js` `enqueueEmail`)

### Direct message send

```mermaid
sequenceDiagram
  participant UI as MessageInput and chat store
  participant A as Message router and protectRoute
  participant C as sendMessage controller
  participant DB as MongoDB
  participant S as Socket.IO and presence
  participant Peer as Peer browser
  UI->>UI: Encrypt eligible text with peer public key
  UI->>A: POST messages/send/id
  A->>DB: Load caller after JWT verification
  A->>C: Pass caller and payload
  C->>DB: Check receiver and save message
  C->>S: Check receiver presence
  opt Receiver online
    C->>DB: Save delivered state
    C->>S: Emit newMessage to receiver room
    S-->>Peer: Receive and decrypt eligible text
  end
  C->>S: Emit newMessage to sender room
  C-->>UI: 201 with persisted message and ack
```

Uploads happen before database save. Sender socket and HTTP paths can overlap, and the store reconciles by persisted ID. (`frontend/src/components/{MessageInput,ChatContainer}.jsx`, `frontend/src/store/useChatStore.js` `sendMessage`, `addIncomingMessage`, `message.controller.js` `sendMessage`)

### Group history

```mermaid
sequenceDiagram
  participant UI as ChatContainer and chat store
  participant A as Conversation router and auth middleware
  participant C as getGroupMessages
  participant DB as MongoDB
  UI->>A: GET conversations/id/messages with optional cursor
  A->>DB: Verify caller exists
  A->>C: Dispatch authenticated request
  C->>DB: Load group and inspect membership
  alt Active member
    C->>DB: Query bounded page and populate senders
    C->>DB: Schedule bulk readBy update
    C-->>UI: 200 oldest-to-newest within page
  else Missing group or membership
    C-->>UI: 404 or 403
  end
```

Group sending performs the same membership check, saves the message, bumps group recency, and emits `newGroupMessage`. Socket handshake auth joins the user's room and membership-derived group rooms. Client-side typing and read events include `typing`, `stopTyping`, `joinGroup`, and `messageRead`. Server events include presence (`getOnlineUsers`), receipt updates, `groupCreated`, and `memberLeftGroup` (emitted by the server, with no matching listener in the auth store). Redis presence uses per-user socket sets, an online-user index, and a 60-second TTL with a 30-second refresh interval. (`conversation.controller.js`, `backend/src/lib/socket.js`, `frontend/src/store/useAuthStore.js`)

### Speak for two to three minutes

“I'd draw the browser, Node API, MongoDB and Redis first. The browser is a React SPA with Zustand stores for the session, presence, active conversation and history. nginx serves the compiled SPA in Compose and proxies API and socket traffic, which keeps browser requests on one origin. Express owns the API, and Socket.IO shares the HTTP server. Middleware validates the session cookie and loads the user, so handlers derive the caller from the session. Group history and send handlers additionally check membership. MongoDB has users, standalone messages and group conversations with embedded membership. Direct chats derive the pair from sender and receiver IDs. Histories query by time and return a bounded page. On a send, the controller stores the message and pushes an event to the relevant room. The HTTP ACK tells the client the write succeeded. Delivery status uses presence as a heuristic, and reads are a separate action. Redis lets rooms span instances and coordinates presence. It also backs a separate BullMQ email workflow. Cloudinary hosts image bytes while Mongo stores URLs. The direct-message crypto path loads a browser-local private key, obtains the peer key through the API, and encrypts eligible text before it leaves the browser. If a live event is missed, Mongo still holds the message. Adding explicit catch-up, stable pagination, and stronger room revocation would make that split more reliable.” (`frontend/nginx.conf`, `frontend/src/store`, `backend/src/lib/{createApp,socket,queue}.js`, `backend/src/controllers`, `backend/src/models`, `frontend/src/lib/crypto.js`)

## 4. Database and schema

All three collections use an ObjectId primary key with MongoDB's unique `_id` index, Mongoose `createdAt` and `updatedAt` Date fields, and the default Number version field `__v`. References are resolved by Mongoose population or aggregation. MongoDB does not enforce referential integrity here. Evidence for the field and index definitions is `backend/src/models/{User,Message,Conversation}.js`.

| Collection | Fields and constraints |
|---|---|
| `users` | `email` required unique lowercase trimmed String, `fullName` required String, `password` required String with schema minimum 6 and excluded by default, `profilePic` String default empty, `isEmailVerified` Boolean default false, `emailVerifyToken` and `passwordResetToken` optional Strings, `emailVerifyExpires` and `passwordResetExpires` optional Dates. All four token fields are excluded by default. `publicKey` String max 100, default null. Unique index on email. |
| `messages` | `senderId` required User ObjectId, `receiverId` User ObjectId required when no conversation, `conversationId` Conversation ObjectId default null, `text` trimmed String max 2000, `encryptedText` String max 8000, `iv` String max 32, `image` optional String URL, `status` enum String sent/delivered/read default sent, `deliveredAt` and `readAt` Dates default null, `readBy` User ObjectId array. Compounds `senderId:1, receiverId:1, createdAt:-1`, `receiverId:1, status:1`, and `conversationId:1, createdAt:-1`. |
| `conversations` | `name` required trimmed String max 100, `createdBy` required User ObjectId, `avatar` String default empty, `members` array of Mongoose subdocuments with their own ObjectId, required User `userId`, String `role` admin/member default member, Date `joinedAt` default now. Multikey compound `members.userId:1, updatedAt:-1`. |

```mermaid
erDiagram
  USER ||--o{ MESSAGE : sends
  USER o|--o{ MESSAGE : receives_dm
  USER ||--o{ CONVERSATION : creates
  CONVERSATION o|--o{ MESSAGE : contains
  CONVERSATION ||--o{ MEMBERSHIP : embeds
  USER ||--o{ MEMBERSHIP : participates
  USER }o--o{ MESSAGE : reads_group_message
```

`MEMBERSHIP` is a diagram entity for the embedded array. The controllers distinguish direct and group messages, while the model's conditional receiver rule alone does not enforce exclusive shapes or a valid text/image combination. The design keeps user profiles separate, embeds membership and reader IDs, and uses a group timestamp as derived recency. SQL normal forms only loosely apply. [INFERRED] Embedding makes group lookup and single-document membership updates straightforward. PostgreSQL would make membership uniqueness, foreign keys, receipts and multi-table transactions easier to enforce. The trade-off is more joins and an explicit migration workflow. There is no checked-in migration runner or multi-document transaction in the inspected persistence flows. Legacy plaintext stays readable, and pre-verification accounts need a rollout plan because login checks for a true verification flag. Verify real index creation and legacy handling with U7. (`backend/src/models`, `backend/src/lib/db.js`, `auth.controller.js` `login`, `conversation.controller.js` `leaveGroup`, `frontend/src/components/ChatContainer.jsx`)

| Operation | Representative query and scale behavior |
|---|---|
| Direct history | `find({$or:[{senderId:a,receiverId:b},{senderId:b,receiverId:a}],createdAt:{$lt:before}}).sort({createdAt:-1}).limit(50)`. Both branches have a compound index candidate. Confirm merge/sort and docs examined via explain. Date-only cursor skips ties at a page boundary. Use a stable pair ID and `(createdAt,_id)` cursor. (`message.controller.js` `getMessagesByUserId`) |
| Group history | `find({conversationId:g,createdAt:{$lt:before}}).sort({createdAt:-1}).limit(50)`. Index supports the range, populate adds sender lookup work, and the asynchronous read update touches all unread records for that group. (`conversation.controller.js` `getGroupMessages`) |
| Delivery lookup and read update | `find({receiverId:u,status:"sent"})` matches the receipt compound. Read updates additionally filter on sender and use `$ne` for status. Evaluate `(receiverId,senderId,status)` for the latter based on observed selectivity. (`backend/src/lib/socket.js`, `message.controller.js` `markMessagesAsRead`) |
| Inbox | `$match → $addFields → $sort → $group → $sort → $lookup → $project`. Work grows with message history. Group list also does one latest-message query per group plus population, a real N+1 despite parallel promises. Store a last-message pointer/summary or use a measured aggregation. (`message.controller.js` `getChatPartners`, `conversation.controller.js` `getUserGroups`) |
| Account lookup | `findOne({email})` uses the declared unique index once built. Token digest lookups have no declared index. Add selective digest indexes and atomically consume tokens. Expiring an embedded Date via a TTL index would remove the user document, so enforce expiry in the query or move tokens to their own collection. (`auth.controller.js`, `backend/src/models/User.js`) |

## 5. API design

Authoritative HTTP sources are `backend/src/lib/createApp.js`, `backend/src/routes/{auth,message,conversation}.route.js` and the matching controllers. Paths below combine prefix and suffix. `UserView` is `{_id,fullName,email,profilePic,publicKey}`. `Message` and `Conversation` use section 4, with users populated where noted. Most controller failures are `{message}`. All three API routers can return 403/429 via Arcjet. Protected routes additionally return 401 for missing or invalid/expired JWT, 404 for a removed user, or 500 for auth infrastructure failures. Bad or oversized JSON can return parser-level 400/413 with a different body format.

| Method and path | JWT | Purpose and input | Success | Endpoint-specific errors |
|---|---|---|---|---|
| POST /api/auth/signup | No | Register `{fullName,email,password}` | 201 `{pendingVerification,email,message}` | 400 input/duplicate check, 500 unexpected |
| POST /api/auth/login | No | Authenticate `{email,password}` | 200 UserView + cookie | 400 bad/missing credentials, 403 EMAIL_UNVERIFIED, 500 unexpected |
| POST /api/auth/logout | No | Clear cookie, no body | 200 `{message}` | Router policy errors |
| POST /api/auth/forgot-password | No | Request reset `{email}` | 200 generic `{message}` | 400 missing email, 500 unexpected |
| POST /api/auth/reset-password/:token | No | Change password `{password}` | 200 `{message}` | 400 invalid inputs/token, 500 unexpected |
| POST /api/auth/verify-email | No | Verify with `{token}` | 200 UserView + cookie | 400 missing/invalid/expired token, 500 unexpected |
| POST /api/auth/resend-verification | No | Reissue link `{email}` | 200 generic `{message}` | 400 missing email/already verified, 500 unexpected |
| PUT /api/auth/update-profile | Yes | Upload avatar `{profilePic}` | 200 UserView | 400 missing or validation/cast error, 500 provider or DB failure |
| PUT /api/auth/publish-key | Yes | Publish `{publicKey}` | 200 UserView | 400 validation, 500 unexpected |
| GET /api/auth/check | Yes | Restore session | 200 UserView | Auth middleware errors |
| GET /api/messages/contacts | Yes | Discover verified peers | 200 UserView array | 400 cast, 500 unexpected |
| GET /api/messages/chats | Yes | Latest DM per peer | 200 UserView array enriched with `lastMessageText` or `lastMessageEncryptedText,lastMessageIv`, plus `lastMessageImage,lastMessageAt,lastMessageSenderId,isEncrypted` | 400 cast, 500 unexpected |
| GET /api/messages/:id | Yes | DM history with peer ID and optional `cursor,limit` | 200 Message array | 400 invalid cursor/limit/ID, 500 unexpected |
| POST /api/messages/send/:id | Yes | Send to peer, `{text?,image?,encryptedText?,iv?}` | 201 `{ack:true,message}` | 400 invalid input/ID, 404 peer missing, 500 provider or DB failure |
| PUT /api/messages/:id/read | Yes | Mark incoming DM from peer read | 200 `{success:true,readAt}` | 400 bad ID, 500 unexpected |
| POST /api/conversations | Yes | Create group `{name,members:ID[]}` | 201 populated Conversation + `skipped` IDs | 400 validation/ID, 500 unexpected |
| GET /api/conversations | Yes | List caller's groups | 200 populated Conversation array with `lastMessage` summary or null | 400 cast, 500 unexpected |
| GET /api/conversations/:id/messages | Yes | Group history with optional `cursor,limit` | 200 Message array with populated sender | 400 limit/cursor/ID, 403 nonmember, 404 missing group, 500 unexpected |
| POST /api/conversations/:id/messages | Yes | Send `{text?,image?}` to group | 201 `{ack:true,message}` with populated sender | 400 input/ID, 403 nonmember, 404 missing group, 500 provider or DB failure |
| POST /api/conversations/:id/leave | Yes | Leave group | 200 `{message}` | 400 nonmember/ID, 404 missing group, 500 unexpected |
| GET /api/health | No | Health probe | 200 `{status,uptime,timestamp,services:{database,redis}}` | 503 when a checked dependency is unhealthy |
| GET /metrics | No | Export Prometheus metrics | 200 exposition text | 500 on generation failure |

Socket.IO's `/socket.io/` transport uses handshake auth. In the single-process build, production Express can serve static files and a wildcard GET SPA fallback, which may return HTML for an unknown GET API route. nginx serves a client-side route fallback in Compose. (`backend/src/server.js`, `backend/src/lib/socket.js`, `frontend/nginx.conf`)

**Interview take.** “[INFERRED] The route layout follows the UI's tasks. Group messages are already scoped resources, while the earlier DM API uses action names and peer IDs. Both histories default to 50, accept 1–100, and expect a date cursor. Contacts and inboxes lack paging or filter options. The contract has no version prefix, structured validation schema, consistent error code, next-cursor metadata or send idempotency key. I'd standardize the contract, preserve existing callers during migration, and keep receipt writes out of history GET.” (`backend/src/routes`, `createApp.js`, `message.controller.js`, `conversation.controller.js`)

## 6. Authentication and authorization

- **Signup and login.** `signup` lowercases/trims email, checks basic syntax and password length, hashes with bcryptjs cost 10 and stores an unverified account. Verification uses 32 random bytes encoded as hex, stores a SHA-256 digest and a 24-hour expiry, clears the token and issues a JWT on success. Login compares the bcrypt hash and rejects unverified accounts. (`auth.controller.js` `signup`, `verifyEmail`, `login`, `backend/src/models/User.js`)
- **Session.** Seven-day signed JWT contains user ID. Cookie is HTTP-only and SameSite=Lax, with Secure conditional on production and HTTPS `CLIENT_URL`. Axios and Socket.IO send credentials. HTTP middleware verifies and looks up the user per request. Socket middleware verifies the cookie at handshake and populates `socket.user`. There is no refresh endpoint, OAuth integration, or server session registry in the routes. (`backend/src/lib/utils.js`, `backend/src/middleware/{auth.middleware,socket.auth.middleware}.js`, `frontend/src/lib/axios.js`, `frontend/src/store/useAuthStore.js`)
- **Logout and recovery.** Logout clears the browser cookie and the client disconnects its socket after success. A copied JWT remains valid to expiry and existing sockets have no periodic session revalidation. Reset uses a one-hour random token with a stored SHA-256 digest, replaces the bcrypt hash, consumes the token by clearing fields, and requires login afterward. Reset does not invalidate existing JWTs. Prefer atomic conditional token consumption, session revocation/versioning, and socket invalidation. (`auth.controller.js` `logout`, `forgotPassword`, `resetPassword`, `backend/src/lib/socket.js`, `frontend/src/store/useAuthStore.js` `logout`)
- **Authorization.** Caller identity comes from verified claims and the user lookup. DMs scope history/receipts to that caller. Groups check membership for read/send and explicit room join. Creator is admin, and `leaveGroup` transfers the role when the final admin leaves. No global roles or admin-only management endpoints are declared. Group leave fails to remove the member's connected sockets from the room. Typing events lack the corresponding membership gate. Use shared permission checks, room eviction across nodes and authorization regression tests. (`message.controller.js`, `conversation.controller.js`, `backend/src/lib/socket.js`, `backend/src/routes/conversation.route.js`)


## 7. Security review

These are static findings from the inspected code. The review did not exercise the issues against a running deployment.

| Area | Current behavior and gap | Fix |
|---|---|---|
| SQL and NoSQL injection | No SQL execution path. Controllers construct Mongoose filters with explicit field names. Scalar validation is uneven, including socket receipt payloads. An ODM's casting is a secondary check. (`auth.controller.js`, `message.controller.js`, `backend/src/lib/socket.js`) | Validate input types and IDs before query construction. Keep operators server-owned and add negative tests for structured values in scalar fields. Parameterize any SQL introduced later. |
| Web XSS and email markup | `ChatContainer` renders text as React content, and the frontend has no `dangerouslySetInnerHTML` call. Email templates interpolate names directly into HTML, introducing markup injection risk. A same-origin script can use available browser key handles. (`frontend/src/components/ChatContainer.jsx`, `backend/src/emails/emailTemplates.js`, `frontend/src/lib/crypto.js`) | Contextually escape email substitutions, restrict URL schemes and hosts, deploy CSP, and preserve text rendering. |
| CSRF | Cookie uses Lax, and JSON requests usually trigger preflight cross-origin. No explicit Origin or anti-CSRF validation, and group history GET writes read state. Same-site and same-origin are different browser boundaries. (`backend/src/lib/{utils,createApp}.js`, `conversation.controller.js` `getGroupMessages`) | Require a trusted Origin and suitable CSRF protection on state changes, use Secure cookies on deployed HTTPS, and move receipt updates to a mutation. |
| CORS and socket origin | Express uses a configured origin or reflects origins with credentials when it is unset. Socket CORS takes the configured client URL. A CORS policy does not replace WebSocket handshake origin enforcement. (`backend/src/lib/{createApp,socket}.js`) | Require explicit allowed origins, enforce handshake origin policy, and exercise the deployed proxy and cookie behavior. |
| Input/abuse | Controllers mix truthiness, string checks, Mongoose casts and length checks. Auth accepts a six-character minimum. A sender can target an existing unverified user. Key publication accepts any nonempty string up to 100 characters and leaves key parsing to clients. Some malformed socket payloads can fail during parameter destructuring. (`auth.controller.js`, `message.controller.js`, `conversation.controller.js`, `backend/src/lib/socket.js`) | Add strict request and event schemas, Unicode/byte and list limits, a stronger password policy, and explicit recipient eligibility. |
| Secrets and tokens | Values come from dotenv/env config. Mongo stores token digests, while queued links contain raw tokens. Default HTTP logging captures URLs, including reset route parameters. Failed jobs are retained. (`backend/.env.example`, `backend/src/lib/{env,createApp,queue}.js`, `auth.controller.js`) | Use a secret manager, redact token-bearing paths and errors, restrict Redis access, and enforce failed-job retention. Rotate secrets and tokens where exposure is confirmed. |
| Rate limiting | Arcjet shield, bot controls and a 100-request/60-second window cover API routers. Exceptions pass through. Socket events and health/metrics are outside this middleware. (`backend/src/lib/arcjet.js`, `backend/src/middleware/arcjet.middleware.js`, `backend/src/routes`, `backend/src/lib/socket.js`) | Add account/IP throttles to auth and recovery, apply payload and event rate limits to sockets, and decide a route-specific failure policy. |
| Upload handling | The browser reads images into data URLs. API accepts upload strings, with inconsistent type checks and no content inspection before calling Cloudinary. A 5 MB JSON cap applies to the whole request and base64 inflates size. DB failures can leave uploaded assets behind. (`frontend/src/components/{MessageInput,ProfileHeader}.jsx`, `backend/src/lib/createApp.js`, `auth.controller.js`, `message.controller.js`, `conversation.controller.js`) | Enforce allowed decoded types, bytes and dimensions, accept only authorized uploaded media references, and clean up orphan assets. Use scoped signed uploads and private delivery where required. |
| Dependency vulnerabilities | npm locks exist and CI installs locked trees, with no advisory audit gate in the workflow. Current advisory status is [UNKNOWN - ASK ME] (U5). (`backend/package-lock.json`, `frontend/package-lock.json`, `.github/workflows/ci.yml`) | Scan locked production dependencies and images, track ownership and severity, and use automated update PRs plus regression checks. |
| Headers and exposure | Express/nginx lack an explicit security header policy. The API port is published in Compose, with public health and metrics routes at that port. (`backend/src/lib/createApp.js`, `backend/src/server.js`, `frontend/nginx.conf`, `docker-compose.yml`) | Configure CSP, frame protection, referrer policy, content type protection, and HSTS at HTTPS ingress. Make metrics private and expose only intended ports. |
| Sensitive logging | HTTP logging selects method, URL and status instead of bodies/cookies. Handler errors can include provider/DB context and queue logs include recipients. Sockets log user identity. Raw URL logging can retain password-reset tokens. (`backend/src/lib/{createApp,logger,queue,socket}.js`) | Scrub sensitive fields and URL segments, validate log retention/access, and use correlation IDs and provider error categories. |
| IDOR and room lifecycle | DMs bind one side to the caller. Group history, sends and joins check membership. Departed members' existing sockets remain in the group room, and typing relay lacks membership validation. (`message.controller.js`, `conversation.controller.js` `leaveGroup`, `backend/src/lib/socket.js`) | Evict all of the leaving user's sockets from the group room across instances, test revocation, and gate every group event. Minimize contact data returned to peers. |
| DM encryption guarantees | The app uses static X25519-derived AES-GCM with random IVs, but trusts server-distributed keys and falls back to plaintext on unavailable keys or encryption errors. A single mutable public key per account makes device changes disruptive. Images, groups, routing metadata and legacy plaintext sit outside the protection. (`frontend/src/lib/crypto.js`, `frontend/src/store/{useAuthStore,useChatStore}.js`, `auth.controller.js` `publishPublicKey`) | Define an explicit encrypted mode that blocks silent downgrade, authenticate key changes, and use a reviewed protocol for device identity, rotation and forward secrecy. |

**“How do you prevent SQL injection and XSS?”** “This app uses MongoDB. I build filters with known fields and derive caller IDs from verified sessions. I'd enforce scalar IDs and strict request and socket schemas to close the gaps. React escapes messages rendered as text. The email templates need context-aware escaping, and I would add a CSP at the ingress. HTTP-only cookies reduce direct token exposure, while script injection would still be serious because a running script could act as the user.” (`message.controller.js`, `backend/src/lib/socket.js`, `frontend/src/components/ChatContainer.jsx`, `backend/src/emails/emailTemplates.js`, `backend/src/lib/utils.js`)

## 8. Scalability and performance

| What exists | What limits it |
|---|---|
| Indexed, bounded history reads and a single DM inbox aggregation (`backend/src/models/Message.js`, `message.controller.js`) | Inbox still groups a user's history, contacts return all verified peers, group list does N+1 lookups, and read receipts can write across a full group history. |
| Redis socket fan-out and shared presence (`backend/src/lib/socket.js`) | Global online-list broadcasts, per-user Redis checks to build that list, and connect-time group joins and pending-receipt work scale with active users and history. The in-memory fallback works on one node. |
| Queue and separate worker (`backend/src/lib/queue.js`, `backend/src/worker.js`) | Mail runs independently of the request when queued. Image uploads remain on the request path. bcrypt, large JSON and foreground DB saves still consume API capacity. |
| Structured logs, request metrics and k6 flow (`backend/src/lib/{createApp,metrics}.js`, `backend/loadtest`, `BENCHMARKS.md`) | The benchmark is a short local run with one Node process and in-memory-server Mongo/presence. It reports 58.37 to 69.02 HTTP requests/s between 50 and 200 VUs, with p95 rising from 622 ms to 5.34 s. Send ACK checks were 460/460 and 612/612 among measured sends, distinct from end-device delivery. Production capacity is U2. |

**100× answer.** “I'd define send ACK and receive-latency SLOs and run a realistic test with steady sockets, recent history and images. First I'd fix the expensive inbox and presence paths, use bounded queries, enforce per-account rate limits, and keep uploads off the API behind signed object storage and a CDN. Next I'd run API replicas behind a WebSocket-capable load balancer with the Redis adapter. If HTTP polling is enabled, I’d configure sticky sessions. I'd scale workers by queue age and observe retries, delivery lag, error rates and Redis latency. Mongo gets explain-led indexing and capacity tuning first, then replicas for availability and tolerant reads, with primary reads when read-your-write matters. I'd consider sharding by a stable conversation key only if measured load needs it, after testing hot groups. I'd use selective caching for stable profile data and inbox summaries with clear invalidation. I'd keep persistent state outside API processes.” (`backend/src/lib/{socket,queue,metrics}.js`, `message.controller.js`, `conversation.controller.js`, `frontend/nginx.conf`)

**Latency priorities.**

1. Measure p50/p95 by route template, provider timing, query plans, event loop delay and end-device receive timing. Prevent high-cardinality metric labels from raw paths. (`backend/src/lib/createApp.js`, `backend/loadtest/chat-flow.js`)
2. Scope inbox refreshes to affected rows or coalesce them. Every incoming event currently triggers an inbox or group-list refetch. Materialize group and DM summaries if query profiling supports it. (`frontend/src/store/useAuthStore.js`, `message.controller.js` `getChatPartners`, `conversation.controller.js` `getUserGroups`)
3. ACK the durable send before best-effort presence work, record delivery on recipient acknowledgement and use a single serialized update policy. Add signed uploads with deadlines to remove provider transfer from send latency. (`message.controller.js` `sendMessage`, `conversation.controller.js` `sendGroupMessage`)
4. Use presence deltas for relevant contacts and read watermarks per member. Bound reconnect work and page backlog. (`backend/src/lib/socket.js`, `conversation.controller.js` `getGroupMessages`)

## 9. Deployment and DevOps

**Repository-supported deployment narrative.** “I would start from the checked-in Compose topology. First, configure Mongo and Redis connectivity and provide JWT, Resend, Cloudinary and Arcjet secrets. Second, set the browser origin and email link base to the actual HTTPS site. Third, build and start the frontend, backend, Redis, Mongo and worker using Compose. nginx serves the Vite build and proxies API and WebSocket traffic. Fourth, verify DB and Redis readiness, health and logs, then run a smoke flow covering verification email and a chat between two browsers. Finally, place HTTPS and routing at ingress and keep database, Redis and metrics access private. For a single Node deployment, the root build script can build the SPA and Express serves the distribution if present.” (`docker-compose.yml`, `backend/.env.example`, `backend/src/{server,worker}.js`, `frontend/{Dockerfile,nginx.conf}`, `package.json`)

| Area | Evidence and gap |
|---|---|
| Build and ingress | Backend uses Node 22 Alpine with prod dependencies. Frontend builds with Node 22 then serves through nginx. Compose publishes ports 80 and 3000 with localhost configuration. TLS, DNS, remote hosting and production topology are [UNKNOWN - ASK ME] (U3). (`backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `frontend/nginx.conf`) |
| Configuration | `env.js` reads `PORT,NODE_ENV,LOG_LEVEL,CLIENT_URL,MONGO_URI,REDIS_URL,JWT_SECRET,RESEND_API_KEY,EMAIL_FROM,EMAIL_FROM_NAME,CLOUDINARY_CLOUD_NAME,CLOUDINARY_API_KEY,CLOUDINARY_API_SECRET,ARCJET_KEY,ARCJET_ENV`. `server.js` validates port and production required variables. Worker requires Redis. `REDIS_URL` appears in runtime/Compose but is missing from the example. Compose interpolation gets environment from the repository root/shell. |
| CI | Main pushes and PRs run backend lint/test, frontend lint/build and Compose config/image builds. Frontend crypto tests are absent from the workflow. CI selects Node 20 while Docker uses 22. Locked backend ESLint and frontend Vite require at least Node 20.19 on the Node 20 line. The root manifest allows >=20.0.0. Pipeline defines validation and has no registry push or deploy step. (`.github/workflows/ci.yml`, package manifests and locks, Dockerfiles) |
| Monitoring and operations | Pino logs and Prometheus metrics exist. `/api/health` checks Mongo connection state and Redis ping or disabled mode, without testing worker throughput or providers. Compose probes Mongo and Redis, with no backend health check configured. Named volumes persist local data. Monitoring alerts, backups/restore drills, staging, rollback, deploy runs, IaC and incident evidence outside the repo are [UNKNOWN - ASK ME] (U4). (`backend/src/lib/{createApp,metrics,logger}.js`, `docker-compose.yml`, `.github/workflows/ci.yml`) |

## 10. Failure cases and edge cases

| Exercise | Current behavior and user impact | Better design |
|---|---|---|
| Mongo down | Boot awaits Mongo and exits if startup fails. Runtime DB requests can fail or wait on connection/buffering. Health uses connection state. (`backend/src/server.js`, `backend/src/lib/{db,createApp}.js`) | Bound DB waits, separate liveness/readiness, return retryable errors, drain on shutdown. |
| Email queue/provider failure | API returns success independently of email scheduling. Failed queue adds can fall back to direct send. Jobs have three attempts with exponential backoff and retained failures. In-process fallback has no durable retry. User may need a fresh link. (`auth.controller.js`, `backend/src/lib/queue.js`, `backend/src/worker.js`) | Durable transactional outbox, provider idempotency, capped retention, queue-age alert and resend policies. |
| Upload error, timeout or DB error after upload | Provider call sits before save. A failed upload fails the request, and a successful upload followed by a failed write can orphan media. No per-operation deadline is evident in these handlers. (`auth.controller.js` `updateProfile`, both send controllers) | Upload staging with ownership checks, bounded timeouts and cleanup. |
| Duplicate send or response loss | Both send routes insert new messages. A timeout after commit is ambiguous, and retry can insert again. Store ID dedupe only reconciles deliveries of an already persisted ID. (`message.controller.js`, `conversation.controller.js`, `frontend/src/store/useChatStore.js`) | Client message ID plus unique scope key and replay of original result. |
| Partial writes and race with leave | DM save precedes delivery write. Group send saves message before touching group and populating it. Last-member leave separately deletes messages and conversation. Concurrent membership edits and sends can interleave with these operations. (`message.controller.js` `sendMessage`, `conversation.controller.js` `sendGroupMessage`, `leaveGroup`) | Conditional updates and transactions for shared invariants, durable publish after commit, cleanup for prior partial states. |
| Expired JWT, reset link or verification link | HTTP auth returns 401 for expired JWT, link handlers return 400 for expired tokens, and the socket remains authenticated for the current connection. Verification and reset read then save, so concurrent requests can both observe a token before consumption. (`backend/src/middleware/auth.middleware.js`, `auth.controller.js`, `backend/src/lib/socket.js`) | Atomic consume, explicit expired-session UI, revocation and handshake/session revalidation policy. |
| Invalid data, oversized uploads | 5 MB JSON parser rejects large bodies. Some bad types hit generic 500, repeated signup can race the unique index, and a group can be created with only the creator if invitees are all filtered. (`backend/src/lib/createApp.js`, `auth.controller.js` `signup`, `conversation.controller.js` `createGroup`) | Typed validation and consistent errors, handle duplicate-key conflict, cap group size and decide minimum valid membership. |
| Disconnect, stale presence or missed live event | Status is derived from presence, and adapter publication gives no application receipt. Unread badges are client memory. A reconnect joins rooms again, while the current client code lacks a durable event replay cursor. (`backend/src/lib/socket.js`, `message.controller.js`, `frontend/src/store/useAuthStore.js`) | Recipient ACK after receipt, reconcile history from last stable cursor on reconnect, persist unread watermarks. |
| Fast chat switching and pagination | Asynchronous history fetches share one message array. Late responses may compete with a new selection. Time-only cursor can omit equal timestamps. (`frontend/src/store/useChatStore.js`, `frontend/src/components/ChatContainer.jsx`, history controllers) | Cancel or key fetches by conversation, sort on timestamp and ID, test rapid switching and interleaved live messages. |

Handlers generally translate validation/cast errors to 400 and log unexpected failures with Pino before returning a generic 500. Parser failures use Express defaults. Socket and background handlers log independently. Add shared error mapping, correlation IDs across API/worker and explicit product events for delivery failures. (`backend/src/controllers`, `backend/src/lib/{createApp,logger,socket,queue}.js`, `backend/src/worker.js`)

## 11. Testing and quality

- **Backend:** Vitest, Supertest and MongoMemoryServer cover signup/verification/login, direct send and ciphertext validation, contacts/history validation, group membership and lifecycle, email dispatch and fallback, health and metrics. `globalSetup.js` and `setup.js` provision and clean database state, and tests share the assembled Express app without calling production listen. (`backend/tests/`, `backend/vitest.config.js`, `backend/src/lib/createApp.js`)
- **Frontend:** `frontend/src/lib/crypto.test.js` covers X25519 keys, IndexedDB mock/cache, encryption/decryption, random IVs, wrong key, tampering and Unicode. Tests use Node Web Crypto with a storage stub. The frontend CI job runs lint/build only. (`frontend/vitest.config.js`, `frontend/package.json`, `.github/workflows/ci.yml`)
- **Tooling:** ESLint on both packages and Vite compile check. No dedicated typecheck, formatting gate or checked-in coverage report found. Test execution and current coverage were outside this static review, and verified coverage/CI status is U5. (`backend/eslint.config.js`, `frontend/eslint.config.js`, manifests, workflow)
- **Tests I'd add first:** cross-instance group revoke and typing permissions, logout/reset and connected socket expiry, concurrent token consume and idempotent sends, timestamp ties, reconnect catch-up, encrypted-mode downgrade/key changes, upload validation, then a browser E2E flow for signup to verified chat. Run frontend tests in CI and exercise a genuine Redis cluster of API instances before promising cross-node behavior. (Sections 6–10 and their source references)


## 12. Trade-offs and design decisions

Rationales in this table are [INFERRED] unless documented in the cited source. Confirm your own reasoning in U1.

| Decision and evidence | Why it fits | Alternative, cost and switching point |
|---|---|---|
| HTTP writes and room broadcasts (`message.controller.js` `sendMessage`) | Clear request result and reuse of request middleware | Socket command/ACK reduces protocol surface for live features but needs equivalent validation and retry contracts. Add an outbox when reliable publication matters. |
| Pair IDs on messages for DMs (`backend/src/models/Message.js`) | Avoid a separate thread creation step | Canonical thread document adds a write and relationship, but makes inbox summaries, shard keys and membership simpler at scale. |
| Embedded group members (`backend/src/models/Conversation.js`) | Fetch role and join time with group | Membership collection adds reads but supports large groups and independently indexed relationships. |
| Time-based history cursors (`getMessagesByUserId`, `getGroupMessages`) | Stable traversal relative to offsets under inserts | Cursor with ID tie-breaker increases API complexity and is needed for lossless traversal. |
| Presence-derived delivery (`message.controller.js`, `backend/src/lib/socket.js`) | Immediate UI feedback with existing online state | Recipient ACK adds protocol state and retries but is required for meaningful delivery semantics. |
| Cookie JWT (`backend/src/lib/utils.js`) | Standard browser credential with simple issuance | Opaque shared sessions or short JWT plus refresh registry cost state and improve revocation. |
| Optional Redis (`backend/src/lib/{socket,queue}.js`) | Local operation with fewer dependencies, scalable mode available | Mandating Redis reduces behavioral differences and increases operational requirements. |
| Worker and fallback (`backend/src/lib/queue.js`, `backend/src/worker.js`) | Keeps provider calls off the response path and supports retries | Transactional outbox takes more plumbing but closes account-write/email-scheduling gap. |
| Cloudinary-hosted images (`sendMessage`, `sendGroupMessage`, `updateProfile`) | Avoids storing binary data with documents | Signed direct uploads need ownership and cleanup logic but cut API transfer cost. |
| Static client crypto for DM text (`frontend/src/lib/crypto.js`, `useChatStore.js`) | Demonstrates browser encryption with a small protocol surface | Verified identity and a reviewed ratchet/protocol are needed for stronger guarantees and device recovery. |
| Multiple delivery targets in deployment (`docker-compose.yml`, `backend/src/server.js`) | Compose supports a separate ingress and worker, while Node can serve a compiled SPA | Standardizing one prod topology simplifies operations and testing when deployment requirements are known. |

## 13. Challenges and hardest bugs

Use these as STAR outlines. The repository establishes the implementations and diffs. The original incidents, your actions and measured outcomes are [UNKNOWN - ASK ME] (U6), so confirm those details before telling the stories in first person.

| Story and evidence | Situation and task | Action | Result you can substantiate |
|---|---|---|---|
| Group room authorization, `97408a3` → `b667ddc` | Initial dynamic joining lacked a membership lookup. Align live read access with API membership. | The fix loads the group and checks that the socket's authenticated user is a member before joining. Review room eviction separately. | The patched join path checks membership. Current HTTP tests cover outsider denial. Socket join/leave regression coverage and observed outcomes need confirmation. (`backend/src/lib/socket.js`, `backend/tests/conversation.test.js`) |
| Duplicate socket setup and own unread badges, `b667ddc` | A connecting socket could be treated as absent, and sender-side sync could inflate unread badges. Keep one connection per auth store and distinguish self events. | The diff guards against an existing socket, including one still connecting, and limits unread updates to messages from another user. | The source now has both guards. User-visible reproduction and before/after rate need confirmation. (`frontend/src/store/useAuthStore.js` `connectSocket`) |
| Client crypto with backward compatibility, `66f17c6` | Add browser encryption while keeping existing plaintext history and the send/receipt path. | The commit introduces local X25519 keys, key publication and AES-GCM, ciphertext/IV fields, and separate plaintext and encrypted render paths. | Crypto unit tests and ciphertext-write integration tests exist. Device migration and plaintext downgrade are known limitations. (`frontend/src/lib/crypto.js`, `frontend/src/components/ChatContainer.jsx`, `backend/tests/message.test.js`) |
| Email background work, `3dbd68e` | Verification, reset and welcome emails need provider I/O and failure handling. | Added shared job dispatch, a BullMQ worker, retry/backoff and direct fallback. | Source defines a separately runnable worker and job tests. Email latency, provider incidents and rollout results need confirmation. (`backend/src/lib/queue.js`, `backend/src/worker.js`, `backend/tests/queue.test.js`) |
| Load saturation, `e79d94b` and `BENCHMARKS.md` | Need an end-to-end workload instead of isolated requests. | The harness runs login, contacts, history, send and socket activity. Compare throughput and tail latency across 50 and 200 VUs. | Reported throughput rises modestly as p95 grows from about 0.62 s to 5.34 s. Profiling evidence for the cause and any subsequent optimization need confirmation. (`backend/loadtest/{runner,chat-flow}.js`) |

## 14. What I'd change if rebuilding

| Priority | Change and reason | Effort |
|---|---|---|
| 1 | Enforce room permissions on every event, evict departed sockets, harden HTTP/session and input contracts, and remove secrets from logging. Close visible authorization and credential gaps first. (Sections 6–7) | Medium |
| 2 | Require explicit encryption policy, build device identity/key verification using a reviewed design, and surface mismatch or unavailable encryption to users. Existing key lifecycle is the most difficult privacy claim to defend. (`frontend/src/lib/crypto.js`, `frontend/src/store`) | High |
| 3 | Use stable conversation identity, explicit send IDs, durable publication and a read watermark. Move receipts to mutations, add stable cursors and transaction boundaries for group lifecycle. (Sections 4, 8, 10) | High |
| 4 | Add socket and browser integration suites, CI crypto tests, runtime compatibility checks and contract schemas shared between front and back ends. (`.github/workflows/ci.yml`, `frontend/src/lib/crypto.test.js`, `backend/tests`) | Medium |
| 5 | Establish HTTPS ingress and least-privilege service wiring, document staging and restore/rollback, and add provider/queue telemetry and alerting. (`docker-compose.yml`, `frontend/nginx.conf`, `backend/src/lib/{metrics,createApp}.js`) | Medium |
| 6 | Profile and simplify inbox, presence and image paths using representative workloads before changing datastore or partitioning. (`backend/loadtest`, `BENCHMARKS.md`, section 8) | Medium |

## 15. My contribution

Project-scoped `git shortlog -sn HEAD -- chat-application` in the parent repository attributes all 43 path-history entries to **Sarthak-2329**. Author-date counts are January 12, February 10, March 3, August 10 and September 8, all in 2026. The latest project-scoped commit is `aaa703f` (September 17, visual changes). The parent repository's HEAD is `776d6f9` (December 6). Early entries include a gitlink removal and conversion to a normal project folder (`880c150`, `38c385d`), so the visible history may omit earlier standalone commits. The August `bee87af` change rebuilt substantial auth/infra/test surfaces, and `8eb33b8` removed a C++ engine experiment. C++ is historical rather than part of the current runtime.

HEAD blame attributes all lines of five sampled files to Sarthak-2329. `backend/src/controllers/message.controller.js` 265, `backend/src/lib/socket.js` 365, `frontend/src/store/useChatStore.js` 437, `frontend/src/lib/crypto.js` 265, and `docker-compose.yml` 123. If the author identity and working contribution match yours (U8), the code and commits support discussing:

- Account verification, login, cookie sessions and recovery, plus the Compose and integration-test expansion (`bee87af`, `auth.controller.js`, `backend/tests/auth.test.js`).
- Live direct chat, presence, receipt handling and optimistic store integration (`88b2f7a`, `bee87af`, `backend/src/lib/socket.js`, `frontend/src/store/useChatStore.js`).
- Group lifecycle and room authorization (`97408a3`, `b667ddc`, `conversation.controller.js`, `backend/tests/conversation.test.js`).
- Queue/worker, E2EE and load-test work (`3dbd68e`, `66f17c6`, `e79d94b`, `backend/src/lib/queue.js`, `frontend/src/lib/crypto.js`, `backend/loadtest`).

`frontend/README.md` and `frontend/public/vite.svg` are scaffold material. Lockfiles are generated, third-party packages supply framework/protocol machinery, and static media provenance is [UNKNOWN - ASK ME] (U8). Blame records Git attribution and cannot establish authorship of copied or generated text. Confirm collaborators, tutorials, generated code, assets and portfolio credit before using ownership language.

## 16. Resume material

Use these after confirming U8. The bullets describe implemented behavior, with the benchmark limited to its documented environment.

- Built a React and Express messaging application with direct and group chats, using MongoDB to persist history and Socket.IO rooms to deliver live updates and receipts. (`frontend/src/store`, `backend/src/controllers`, `backend/src/lib/socket.js`)
- Implemented email-verified signup and password recovery with bcrypt password hashes and expiring token digests, and moved transactional email into a BullMQ worker with retries. (`auth.controller.js`, `backend/src/lib/queue.js`, `backend/src/worker.js`)
- Added browser-side X25519 and AES-GCM encryption for eligible DM text, storing the private key in IndexedDB and retaining readable legacy histories. (`frontend/src/lib/crypto.js`, `frontend/src/components/ChatContainer.jsx`, `backend/src/models/Message.js`)
- Built and documented a k6 chat workload that recorded about 69 HTTP requests/second at 200 virtual users in a short local run, with 612 successful persistence ACK checks from 612 measured sends. (`backend/loadtest`, `BENCHMARKS.md`)
- Containerized the API, email worker, frontend, MongoDB and Redis, and wired lint, backend integration tests and image builds into GitHub Actions. (`docker-compose.yml`, Dockerfiles, `.github/workflows/ci.yml`)

| Metric to collect | Method |
|---|---|
| Send p95 and errors under fixed concurrency | Repeat k6 with warm-up, fixed data volume and hardware. Report HTTP ACK separately from client receive. Use [X%] only after comparing equivalent runs. (`backend/loadtest`, `BENCHMARKS.md`) |
| End-device receive and reconnect recovery | Instrument sender and recipient with a correlation ID, measure receive latency and reconcile missed IDs after network interruptions. (`backend/src/lib/socket.js`, `frontend/src/store/useAuthStore.js`) |
| Query efficiency | Add representative seeded histories and capture explain execution stats, p95 and docs examined for inbox and history. (`message.controller.js`, `conversation.controller.js`) |
| Email reliability | Measure queue age, attempt count, dead jobs and provider delivery status by job type. (`backend/src/lib/queue.js`, `backend/src/worker.js`) |
| Coverage and usage | Collect branch coverage per package in CI and measure distinct active users in an agreed window using privacy-conscious telemetry. Report deployment and time window alongside any number. (`backend/vitest.config.js`, `frontend/vitest.config.js`, `backend/src/lib/metrics.js`) |

## 17. Interview Q&A bank

| Question | Speakable answer and evidence |
|---|---|
| Why did you build it? | “[INFERRED] I wanted to build the full path from a verified account to real-time chat, where the UI stays responsive and the database keeps history. Messenger let me work on delivery and reconnect behavior as well as CRUD.” Confirm the personal reason in U1. (`README.MD`, `backend/src/lib/socket.js`) |
| Explain the architecture. | “React and Zustand own browser state. Express authenticates and saves writes to MongoDB. Socket.IO pushes updates. Redis can coordinate rooms and presence across nodes and backs a separate BullMQ email worker. nginx proxies traffic and Cloudinary stores image content.” (`docker-compose.yml`, `backend/src/lib/createApp.js`, `frontend/src/store`) |
| Why this framework? | “[INFERRED] Express was a small way to compose auth, CORS and request middleware around an HTTP server that also runs Socket.IO. Fastify's schema-first design would reduce validation boilerplate as the public contract grows.” (`backend/package.json`, `backend/src/lib/{createApp,socket}.js`) |
| Why MongoDB over SQL? | “[INFERRED] The app benefits from flexible message documents and embedded small group membership. Postgres becomes attractive when membership and receipt invariants or transactional lifecycle need stronger enforcement.” (`backend/src/models`, `conversation.controller.js`) |
| How did you design endpoints? | “The API mirrors account actions, DM peer operations and group resources. Group message routes are the most resource-oriented. I'd standardize the action-heavy direct routes, introduce a compound cursor, and return consistent error codes.” (`backend/src/routes`, history controllers) |
| How does auth work? | “Signup stores a bcrypt hash and sends a verify link with a token whose digest is stored. Verification or verified login issues an HTTP-only JWT cookie. HTTP and socket auth verify the JWT and load the user. Logout clears the cookie, and server-side revocation would be a follow-up.” (`auth.controller.js`, `backend/src/lib/utils.js`, `backend/src/middleware`) |
| How do you prevent SQL injection and XSS? | “The database path is Mongo with app-built filters. I would tighten boundary types around scalar inputs. Message text renders through React's normal escaping. I'd escape HTML email values explicitly, set CSP, and keep URL validation.” (`message.controller.js`, `frontend/src/components/ChatContainer.jsx`, `backend/src/emails/emailTemplates.js`) |
| What if traffic grows 100×? | “Measure first, simplify inbox and presence work, bound and index queries, move upload traffic off the API, then scale API and workers separately. Redis handles fan-out and the load balancer must support sockets. I would revisit database partitioning once query plans and replica capacity show the need.” (`backend/loadtest`, `backend/src/lib/{socket,queue}.js`, inbox controllers) |
| How would you reduce latency? | “Measure ACK and end-device delivery separately. I'd reduce repeated full list fetches and group N+1 reads, remove Cloudinary transfer from the send path, and keep the ACK tied to persistence while recording client delivery independently.” (`frontend/src/store/useAuthStore.js`, `conversation.controller.js`, `message.controller.js`) |
| How did you deploy it? | “The repo can build a React/nginx image and a Node image, and Compose wires them to MongoDB, Redis and the email worker. CI validates and builds them. For an HTTPS environment I'd configure the actual origin, TLS ingress and secrets, then smoke-test email and chat.” Confirm actual rollout in U3/U4. (`docker-compose.yml`, `.github/workflows/ci.yml`, Dockerfiles) |
| Hardest bug? | “The documented fix I can point to is group socket authorization. The HTTP API checked membership, but the original dynamic room join did not. The patch added a lookup before joining. I'd extend the same lifecycle to active room eviction.” Confirm your experience in U6. (`b667ddc`, `backend/src/lib/socket.js`, `conversation.controller.js`) |
| What would you change? | “First fix authorization throughout the socket lifecycle and make send retries safe. Then enforce honest encrypted-mode and key-change behavior, add cross-node regression tests, and streamline inbox queries.” (Sections 6–10) |
| What exactly did you implement? | “The repository attributes the application changes to one author, including auth, real-time DMs and groups, the email worker and browser encryption. I'd walk through two concrete changes and their tests.” Adjust based on U8. (`97408a3`, `3dbd68e`, `66f17c6`, `backend/tests`) |
| What does ack mean? | “The API returned a saved message ID. The delivered flag comes from presence or a connect-time update. To assert client delivery I'd need a recipient ACK and retry or replay policy.” (`message.controller.js`, `backend/src/lib/socket.js`) |
| Why broadcast to the sender too? | “Other tabs can update the same conversation. The sending tab gets both a socket event and HTTP response. The store removes duplicate persisted IDs and replaces its optimistic item.” (`message.controller.js` `sendMessage`, `frontend/src/store/useChatStore.js`) |
| What happens when Redis is disabled? | “Presence falls back to local connections and email is sent in-process. That is useful for single-node development. Cross-node broadcasts and durable mail retries depend on healthy shared Redis.” (`backend/src/lib/{socket,queue}.js`) |
| What breaks on group leave? | “HTTP membership changes and the last admin can be replaced, but the leaving user's existing sockets can linger in the room. I would evict all of that user's connected sockets and test across instances.” (`conversation.controller.js` `leaveGroup`, `backend/src/lib/socket.js`) |
| Why does a group history request write? | “It starts a bulk update adding the viewer to readBy on all matching group messages. I would make reads explicit and use a per-member high-water mark.” (`conversation.controller.js` `getGroupMessages`) |
| How can pagination skip a message? | “The next page asks for a creation time strictly less than the oldest shown time. Other rows sharing that time can be excluded. Order by timestamp and ID and put both in the cursor.” (Both history controllers) |
| What is the cost of the group sidebar? | “The list queries groups, then queries the newest message separately for each group and populates senders. Parallel promises improve elapsed time but still multiply database work.” (`conversation.controller.js` `getUserGroups`) |
| Is the DM sidebar aggregation cheap? | “It avoids client round trips but sorts and groups the caller's message history and joins user profiles. I would compare explain data and a materialized per-thread summary.” (`message.controller.js` `getChatPartners`) |
| Does all chat text get encrypted? | “Eligible one-to-one text uses browser crypto. Group texts, images, legacy messages and fallback sends remain readable to the service. I'd make a privacy mode explicit and refuse silent downgrade.” (`frontend/src/store/useChatStore.js`, `message.controller.js`, `conversation.controller.js`) |
| What if a user changes devices? | “The account has one server-side public key and the private key lives in browser IndexedDB. A new device can replace the published key. Old messages may fail to decrypt for one or both parties. Per-device keys and authenticated rotation would be a larger protocol change.” (`frontend/src/store/useAuthStore.js`, `frontend/src/lib/crypto.js`, `backend/src/models/User.js`) |
| Is there forward secrecy? | “The app derives an AES-GCM key from static X25519 keys. It uses a fresh random IV per message for nonce uniqueness. Forward secrecy would need ephemeral key evolution and an established protocol.” (`frontend/src/lib/crypto.js` `deriveSharedKey`, `encryptMessage`) |
| Is the key directory trusted? | “Yes. An authenticated account can publish its public key, and peers get it from the server. There is no independent peer identity verification. I would add verified key identity before claiming resistance to active key substitution.” (`auth.controller.js` `publishPublicKey`, `frontend/src/store/useChatStore.js`) |
| What if the response times out after a send? | “The message can be saved even if the browser sees failure. Retrying can create another document. I would use a client-generated message ID, a unique index and replay the original committed result.” (Both send controllers) |
| What if verification email is never sent? | “Account creation and email scheduling are separate. The user can request a fresh verification link. I would persist an outbox record with signup and monitor delivery outcomes.” (`auth.controller.js` `signup`, `resendVerification`, `backend/src/lib/queue.js`) |
| Does resetting a password log out every client? | “Existing JWTs keep their validity until expiry and connected sockets lack revalidation. I would revoke sessions on reset and disconnect linked sockets.” (`auth.controller.js` `resetPassword`, `backend/src/lib/{utils,socket}.js`) |
| Is the reported benchmark production capacity? | “It's a local 30-second workload with one Node process and temporary Mongo. It shows rising tail latency in that environment. Production sizing needs a representative dataset, topology, steady concurrency and client receipt measurements.” (`BENCHMARKS.md`, `backend/loadtest`) |
| What's your first regression test? | “I would assert that revoked membership prevents future group delivery to every associated connection. Then run it across two API nodes.” (`conversation.controller.js`, `backend/src/lib/socket.js`, `backend/tests/conversation.test.js`) |
| What do health checks guarantee? | “The endpoint reports Mongoose connection state and Redis ping or disabled mode. A healthy answer doesn't show that mail is being delivered or a worker is consuming jobs. I'd track queue age, worker health and provider outcomes separately.” (`backend/src/lib/createApp.js`, `backend/src/worker.js`) |

## 18. Code walkthrough cheat sheet

| Start here | Be ready to draw or explain |
|---|---|
| `backend/src/lib/createApp.js` and `backend/src/server.js` | Middleware order, mounting, observability, DB-before-listen and production SPA fallback. |
| `backend/src/controllers/auth.controller.js` | `signup`, `verifyEmail`, `login`, `resetPassword`, `publishPublicKey`. Explain password versus token hashing and session limitations. |
| `backend/src/lib/socket.js` | Handshake, Redis adapter and presence sets, user/group rooms, receipt broadcast and authorization gaps. |
| `backend/src/controllers/message.controller.js` | `sendMessage`, `getMessagesByUserId`, `getChatPartners`. Explain both directions of the pair query and ACK vs delivery. |
| `backend/src/controllers/conversation.controller.js` | `createGroup`, `getUserGroups`, `getGroupMessages`, `leaveGroup`. Explain membership, N+1, bulk receipts and last-admin transfer. |
| `backend/src/models/Message.js` | Conditional receiver field, group vs DM shape, ordering and indexes. |
| `backend/src/lib/queue.js` and `backend/src/worker.js` | `enqueueEmail`, `processEmailJob`, retries, fallback, worker concurrency and shutdown. |
| `frontend/src/store/useAuthStore.js` | `checkAuth`, `initE2EKeys`, `connectSocket`, duplicate connection prevention and unread state. |
| `frontend/src/store/useChatStore.js` | `sendMessage`, `sendGroupMessage`, `addIncomingMessage`, optimistic update and cursor pagination. |
| `frontend/src/lib/crypto.js` and `frontend/src/components/ChatContainer.jsx` | `loadOrGenerateKeyPair`, `deriveSharedKey`, `encryptMessage`, `useDecryptedMessages`. Explain trust in the key directory and failure modes. |

**Revise before the interview.** Compound index prefixes and tie-breaking cursors. JWT/cookie/session revocation and browser origin rules. Redis pub/sub versus durable queues. Socket rooms, ACKs and reconnect. Idempotency, transactional outbox and partial writes. bcrypt vs SHA-256 for different inputs. X25519, AES-GCM, nonce uniqueness, authenticated keys and forward secrecy. Tail latency, test realism and p95 interpretation.

## 19. Open items

- [ ] **U1 — [UNKNOWN - ASK ME]** What prompted the project, who was the intended user, and which stack and design choices were your own deliberate trade-offs?
- [ ] **U2 — [UNKNOWN - ASK ME]** Who actually used it, under what workload, and do you have usage, production latency, receive success or SLO evidence beyond the local benchmark?
- [ ] **U3 — [UNKNOWN - ASK ME]** Was it deployed remotely? Which host, topology, domain and TLS setup did you use, and did Redis/email workers run there?
- [ ] **U4 — [UNKNOWN - ASK ME]** What operational practices existed outside the repo, including CI run results, staging, monitoring, backup/restore, secrets and rollback?
- [ ] **U5 — [UNKNOWN - ASK ME]** Do you have a current lockfile/image advisory scan, verified test runs or measured frontend/backend coverage?
- [ ] **U6 — [UNKNOWN - ASK ME]** For each STAR story, what triggered the work, what did you personally do, what reproducer or evidence did you have, and what changed after the fix?
- [ ] **U7 — [UNKNOWN - ASK ME]** Were schema indexes provisioned in deployed environments, and how were pre-verification accounts or any historical data migrations handled?
- [ ] **U8 — [UNKNOWN - ASK ME]** Which Git identity is yours, and what collaborators, scaffold assets, tutorials, AI assistance or earlier standalone commits should you credit?

**When pressed on weak spots.**

| Probe | Answer gracefully |
|---|---|
| “You call this end-to-end encrypted?” | State the exact DM text path and what happens on fallback, including server-trusted keys and device changes. Risk and remedy are in section 7. |
| “Does an ex-member retain access?” | Acknowledge the room eviction gap and explain the shared auth check and cross-node eviction test. See `leaveGroup` and `socket.js`. |
| “Why call a message delivered?” | Say it's a presence-derived state today, distinguish persistence and read, and describe a client receipt protocol. See `sendMessage`. |
| “Is it highly scalable?” | Quote the documented local workload, the tail-latency rise and which paths you would profile. See `BENCHMARKS.md` and section 8. |
| “How production-ready is it?” | Describe the checked-in packaging, validation, logs and health checks. Be specific about which real controls you can demonstrate, and identify your first security and reliability fixes. See sections 7, 9 and 10. |
| “Did you build everything yourself?” | Attribute your concrete changes by commit and explain the behavior. Credit the scaffold, libraries and any assistance once you reconcile U8. See section 15. |
