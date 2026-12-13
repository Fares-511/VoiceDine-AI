# Graph Report - Call center project  (2026-12-12)

## Corpus Check
- 110 files · ~110,049 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1253 nodes · 2886 edges · 93 communities (76 shown, 8 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 283 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- order_engine.py
- normalize_arabic_text
- ApiClient
- test_audit_remediation.py
- synthesize_speech
- LocalPOSConnector
- AIOrchestrator
- arabic_speech_normalizer.py
- package.json
- orders.py
- compilerOptions
- security.py
- create_sms_payment_link.py
- ._ensure_menu_cache
- parse_menu_text_heuristically
- test_twilio_webhook.py
- benchmark_voice_turn.py
- .process_message
- next.config.js
- restaurants.py
- VoiceDine AI — Requirements Gathering & Specification Document
- SecurityAndTimingMiddleware
- VoiceProfile
- database.py
- What You Must Do When Invoked
- OrderEngine
- escalations.py
- simulate_pos_push.py
- VoiceDine AI — Autonomous Restaurant Voice Call Center
- graphify reference: extra exports and benchmark
- Restaurant POS Integrations Skill
- Twilio Voice & Telephony Skill
- resolve_voice_profile
- VoiceDine Commercial Restaurant Voice SaaS Rules
- realtime_audio_bridge.py
- simulate_kds_events.py
- verify_tenant_isolation.py
- Stripe SMS Payment Integration Skill
- crm_lookup_simulator.py
- Caller CRM & Memory Skill
- graphify reference: query, path, explain
- Twilio Voice TwiML Cheatsheet for VoiceDine
- Voice Latency & Conversational Evals Skill
- Agent Guidelines & Always-On Directives
- AI Menu Extractor Skill
- compute_call_economics
- Call Analytics & Cost Monitoring Skill
- Docker Production Deployment Skill
- Kitchen Display System (KDS) Skill
- Multi-Tenant SaaS Security & Isolation Skill
- OpenAI Realtime Voice Skill
- deploy_check.py
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- rules/graphify.md
- extraction-spec.md
- workflows/graphify.md
- AppShell
- ._tool_modify_order_item
- ._process_fallback_turn
- MenuRAGEngine
- auth.py
- tts_service.py
- User
- analytics.py
- ._augment_messages_with_rag
- calls/page.tsx
- cancellation_engine.py
- publish_kds_event
- _LRUAudioCache
- .initialize
- _handle_kds_ws
- ._generate_order_number
- schemas/menu.py
- _get_edge_tts_semaphore
- orders/page.tsx
- text_to_speech
- Settings
- Project: VoiceDine AI — Restaurant Voice Call Center
- MenuService
- live-calls/page.tsx

## God Nodes (most connected - your core abstractions)
1. `AIOrchestrator` - 105 edges
2. `User` - 55 edges
3. `OrderEngine` - 54 edges
4. `ApiClient` - 50 edges
5. `Restaurant` - 48 edges
6. `normalize_arabic_text()` - 45 edges
7. `MenuService` - 37 edges
8. `Order` - 34 edges
9. `Location` - 32 edges
10. `GUID` - 31 edges

## Surprising Connections (you probably didn't know these)
- `AIOrchestrator` --uses--> `MenuRAGEngine`  [INFERRED]
  backend/app/ai/orchestrator.py → backend/app/ai/menu_rag.py
- `MenuService` --uses--> `MenuRAGEngine`  [INFERRED]
  backend/app/services/menu_service.py → backend/app/ai/menu_rag.py
- `main()` --uses--> `MenuRAGEngine`  [INFERRED]
  backend/test_menu_rag.py → backend/app/ai/menu_rag.py
- `AIOrchestrator` --uses--> `CanonicalOrder`  [INFERRED]
  backend/app/ai/orchestrator.py → backend/app/integrations/base.py
- `AIOrchestrator` --uses--> `Conversation`  [INFERRED]
  backend/app/ai/orchestrator.py → backend/app/models/call.py

## Import Cycles
- None detected.

## Communities (93 total, 8 thin omitted)

### Community 0 - "order_engine.py"
Cohesion: 0.15
Nodes (15): Serialize an SQLAlchemy Order model into a clean KDS ticket payload., serialize_order_for_kds(), OrderItem, OrderItemModifier, OrderType, PaymentMethod, str, Order, OrderItem, OrderItemModifier ORM models with deterministic state machine. (+7 more)

### Community 1 - "normalize_arabic_text"
Cohesion: 0.13
Nodes (11): Build a crisp MSA reply directly from verified tool outputs with modifier read-…, Return True only when caller explicitly commands final order submission in this…, Merge OrderItemModifier names and comma-split special_instructions without…, Serialize an OrderItem including deduplicated modifiers and…, Keep a natural Arabic spoken name by stripping English parentheticals and slash…, Classify a menu item into mains, sides, drinks, or desserts (category-first,…, Generate a concise, menu-grounded upsell question based on what is missing from…, Format an added order item in crisp MSA including quantity, size, and modifiers. (+3 more)

### Community 3 - "test_audit_remediation.py"
Cohesion: 0.06
Nodes (86): AI Call Orchestrator: Manages the conversation flow, tool execution, and…, AI Tool Definitions: Strict schema definitions for LLM function calling.…, CallerLookupRequest, _evaluate_openai_readiness(), get_ai_status(), get_call_transcript(), list_calls(), lookup_caller() (+78 more)

### Community 4 - "synthesize_speech"
Cohesion: 0.29
Nodes (7): _has_valid_openai_key(), prepare_text_for_speech(), Return MP3 audio bytes for ``text`` and the voice profile used., Normalize raw LLM text into natural spoken Egyptian colloquial Arabic., synthesize_speech(), main(), Standalone Modern Standard Arabic (الفصحى) Voice & Fast-Path Verification…

### Community 5 - "LocalPOSConnector"
Cohesion: 0.09
Nodes (22): ABC, CanonicalOrder, ConnectionStatus, IPOSConnector, POSOrderResponse, POSOrderStatus, IPOSConnector: Abstract base class defining the canonical POS interface. All…, Canonical POS interface. Implementations must map external APIs to this… (+14 more)

### Community 6 - "AIOrchestrator"
Cohesion: 0.15
Nodes (9): AIOrchestrator, Orchestrates conversations, tool calling, and order state., Strip conversational/delivery wrappers and reject non-location phrases or food…, Return 'complete' for street/landmark/number addresses, or 'partial' for vague…, Execute an AI tool call against backend services., Resolve item name in English or Arabic to an actual menu item using fast in-…, Record pickup vs. delivery choice and delivery address on state and Order., Resolve a 0-based cart item index (ordered by created_at) via item_name or… (+1 more)

### Community 7 - "arabic_speech_normalizer.py"
Cohesion: 0.18
Nodes (21): Arabic Speech & Text Normalizer Facade. - Delegates pre-TTS speech…, apply_light_egyptian_tashkeel(), _expand_fractional_egp_pre_tts(), _format_decimal_number(), _format_order_number(), _format_percentage(), _format_phone_for_speech(), normalize_for_tts() (+13 more)

### Community 8 - "package.json"
Cohesion: 0.06
Nodes (33): dependencies, lucide-react, next, react, react-dom, recharts, devDependencies, autoprefixer (+25 more)

### Community 9 - "orders.py"
Cohesion: 0.14
Nodes (33): add_item(), cancel_order(), confirm_order(), create_order(), get_kds_snapshot(), get_order(), list_orders(), AsyncSession (+25 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+9 more)

### Community 11 - "security.py"
Cohesion: 0.14
Nodes (18): _check_memory_rate_limit(), enforce_rate_limit(), get_client_ip(), get_current_user(), _is_trusted_proxy(), _normalize_role_name(), AsyncSession, Request (+10 more)

### Community 12 - "create_sms_payment_link.py"
Cohesion: 0.29
Nodes (9): format_sms_message(), generate_mock_stripe_session(), main(), Any, Simulate Stripe checkout.Session.create response., Simulator for generating SMS checkout links and testing Stripe webhook…, Format SMS text message sent to the caller., Generate mock checkout.session.completed event. (+1 more)

### Community 13 - "._ensure_menu_cache"
Cohesion: 0.18
Nodes (7): Normalize Arabic food text, unifying 'لحمه'/'لحمة' -> 'لحم' for Shawarma/meat…, Extract canonical size cue ('كبير', 'وسط', 'صغير', 'دبل', 'سنجل') from an…, Return True if any user message in conversation history mentions a dish or food…, Fallback deterministic multi-item extractor across customer turns (and…, Deterministic Guardrail 1: Refuse off-topic or prompt-injection requests before…, Deterministic Guardrail 2: Detect incomplete/cut-off speech or multi-item menu…, Ensure active restaurant menu tree, flat items, and RAG index are cached in…

### Community 14 - "parse_menu_text_heuristically"
Cohesion: 0.40
Nodes (5): main(), parse_menu_text_heuristically(), Any, Parse common restaurant menu line formats using robust regex patterns. Handles…, Menu text extraction tool that converts unstructured menu text into VoiceDine…

### Community 15 - "test_twilio_webhook.py"
Cohesion: 0.40
Nodes (5): generate_mock_twiml(), Generate expected TwiML response for Twilio Voice stream connection., Test script for simulating Twilio inbound phone call webhook and TwiML…, Simulate parsing Twilio form-data and generating the TwiML stream payload., simulate_incoming_call()

### Community 16 - "benchmark_voice_turn.py"
Cohesion: 0.50
Nodes (4): Calculate pipeline stage metrics., Benchmark voice response latency and evaluation simulator for VoiceDine. Usage:…, run_benchmark(), simulate_turn_latency()

### Community 17 - ".process_message"
Cohesion: 0.13
Nodes (15): Process a customer message and return the AI response., Streaming version of process_message with real-time clause chunking and tool…, Persist extracted pickup/delivery mode and address verification flags to state…, Return True if the assistant text claims the order was already confirmed/sent…, Auto-recover unregistered order items when DB cart has 0 items but LLM claimed…, Enforce server-side order confirmation if caller requested or LLM claimed…, If cart already has >= 1 item and caller sent a pure follow-up customization…, Keep tool history payloads compact so subsequent turns don't bloat prompt… (+7 more)

### Community 19 - "restaurants.py"
Cohesion: 0.12
Nodes (36): create_location(), create_restaurant(), get_ai_config(), get_restaurant(), list_locations(), list_restaurants(), list_venues(), onboard_restaurant() (+28 more)

### Community 21 - "VoiceDine AI — Requirements Gathering & Specification Document"
Cohesion: 0.11
Nodes (17): 1. Identify Stakeholders, 2. Plan the Approach, 3. Conduct Elicitation (Business Needs & Problems Solved), 4. Document Observations & Findings, 5. Analyze and Prioritize (MoSCoW Framework), 6. Verify and Validate, 7. Manage Changes, A. Functional Requirements (`FR`) (+9 more)

### Community 27 - "SecurityAndTimingMiddleware"
Cohesion: 0.40
Nodes (4): Request, HTTP middleware to: 1. Measure total request execution time and inject…, SecurityAndTimingMiddleware, BaseHTTPMiddleware

### Community 28 - "VoiceProfile"
Cohesion: 0.22
Nodes (8): _get_tts_http_session(), Return a reusable module-level aiohttp.ClientSession for low-latency TTS HTTP…, Synthesize natural Arabic MP3 audio via OpenAI Neural TTS (tts-1) as cloud…, Synthesize via ElevenLabs API reusing a persistent module-level HTTP session., _synthesize_with_elevenlabs(), _synthesize_with_openai_tts(), VoiceProfile, ClientSession

### Community 31 - "database.py"
Cohesion: 0.17
Nodes (10): get_db(), AsyncSession, Async SQLAlchemy database engine and session management., FastAPI dependency for database sessions., set_sqlite_pragma(), str, Tenant, User, and Role ORM models for multi-tenant SaaS isolation., SubscriptionTier (+2 more)

### Community 32 - "What You Must Do When Invoked"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 33 - "OrderEngine"
Cohesion: 0.19
Nodes (12): Order, OrderEngine, UUID, Remove an item from the order by its index (0-based)., Calculate and return the order total breakdown including delivery_fee and…, Move from CONFIRMED → SENT_TO_POS (called after POS connector accepts)., POS acknowledged the order — persist immediately and broadcast to KDS., Generic status update with state machine enforcement. (+4 more)

### Community 34 - "escalations.py"
Cohesion: 0.22
Nodes (13): EscalationListResponse, EscalationResponse, list_escalations(), AsyncSession, BaseModel, get, patch, UUID (+5 more)

### Community 35 - "simulate_pos_push.py"
Cohesion: 0.33
Nodes (10): CanonicalOrder, CanonicalOrderItem, format_thermal_ticket(), main(), Simulation script for converting VoiceDine canonical orders into Toast, Square,…, Map canonical order to Toast v2 bulk orders payload., Map canonical order to Square Orders v2 payload., Format ESC/POS kitchen print string. (+2 more)

### Community 36 - "VoiceDine AI — Autonomous Restaurant Voice Call Center"
Cohesion: 0.18
Nodes (10): API Endpoints Reference (`/api/v1`), Architecture Overview, Getting Started, Key Features, Local Verification Commands (`Makefile`), Option A: Local Quick Start (Windows PowerShell), Option B: Docker Compose Stack, Project Structure (+2 more)

### Community 37 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 38 - "Restaurant POS Integrations Skill"
Cohesion: 0.22
Nodes (8): 1. Canonical POS Interface (`IPOSConnector`), 2. Toast POS v2 Integration, 3. Square POS Integration, 4. Kitchen Thermal Receipt Printer (ESC/POS), 5. Testing & Verification, Mapping Principles:, Mapping Principles:, Restaurant POS Integrations Skill

### Community 39 - "Twilio Voice & Telephony Skill"
Cohesion: 0.22
Nodes (8): 1. Architecture Overview, 2. Inbound Webhook Handling, 3. WebSocket Media Stream Protocol, 4. Live Staff Transfer (Human Handoff), 5. Testing & Verification, Messages Received from Twilio:, Messages Sent to Twilio:, Twilio Voice & Telephony Skill

### Community 40 - "resolve_voice_profile"
Cohesion: 0.32
Nodes (8): _coerce_prosody_sign(), Input text, voice, or prosody configuration is invalid., Choose voice + prosody for Modern Standard Arabic., resolve_voice_profile(), TTSValidationError, _validate_prosody(), _validate_voice(), Pattern

### Community 41 - "VoiceDine Commercial Restaurant Voice SaaS Rules"
Cohesion: 0.25
Nodes (7): 1. Zero API Key Exposure in Frontend, 2. Multi-Tenant Restaurant Isolation, 3. Telephony Safety & Graceful Human Fallback, 4. Financial & Order Data Integrity, 5. Real-Time Kitchen & Caller Operations, 6. Real-Time Voice Streaming & Low Latency, VoiceDine Commercial Restaurant Voice SaaS Rules

### Community 42 - "realtime_audio_bridge.py"
Cohesion: 0.25
Nodes (7): format_twilio_clear_message(), mulaw_to_pcm16_24k(), pcm16_24k_to_mulaw(), OpenAI Realtime Audio Bridge Simulation. Demonstrates bi-directional G.711 mu-…, Convert 8kHz G.711 mu-law from Twilio into 24kHz PCM16 for OpenAI Realtime., Convert 24kHz PCM16 from OpenAI into 8kHz G.711 mu-law for Twilio phone stream., Twilio instruction to immediately dump buffered audio on caller interruption.

### Community 43 - "simulate_kds_events.py"
Cohesion: 0.29
Nodes (6): calculate_ticket_urgency(), Any, Kitchen Display System (KDS) Event Simulator. Demonstrates ticket splitting by…, Splits a canonical order ticket into individual station screens., Calculates color tier for KDS ticket header based on elapsed prep time., route_ticket_by_station()

### Community 44 - "verify_tenant_isolation.py"
Cohesion: 0.38
Nodes (5): assert_tenant_access(), Multi-Tenant Isolation Audit Script. Validates that simulated user requests…, Verifies that the user context has explicit rights to access…, self_or_list(), TenantContext

### Community 45 - "Stripe SMS Payment Integration Skill"
Cohesion: 0.29
Nodes (6): 1. End-to-End Payment Flow, 2. Stripe Checkout Session Configuration, 3. Twilio SMS Dispatch, 4. Webhook Handler (`checkout.session.completed`), 5. Testing & Verification, Stripe SMS Payment Integration Skill

### Community 46 - "crm_lookup_simulator.py"
Cohesion: 0.33
Nodes (5): generate_personalized_greeting(), inject_allergy_guardrails(), Customer CRM Lookup & Prompt Personalization Simulator. Demonstrates caller…, Generates customized voice prompt greeting based on phone number history., Generates prompt constraint if customer has known allergies.

### Community 47 - "Caller CRM & Memory Skill"
Cohesion: 0.33
Nodes (5): 1. Zero-Latency Pre-Call Lookup, 2. Dynamic Greeting Personalization Pattern, 3. Customer Profile Schema, 4. Privacy & Consent, Caller CRM & Memory Skill

### Community 48 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 49 - "Twilio Voice TwiML Cheatsheet for VoiceDine"
Cohesion: 0.33
Nodes (5): 1. Bi-directional Media Stream, 2. Live Human Staff Transfer (Fallback), 3. Play Pre-recorded Audio or Neural Voice, 4. Audio Specifications, Twilio Voice TwiML Cheatsheet for VoiceDine

### Community 50 - "Voice Latency & Conversational Evals Skill"
Cohesion: 0.33
Nodes (5): 1. Production Voice Latency Budget (Target: < 700ms), 2. Barge-In (Interruption Handling) Protocol, 3. Core Evaluation Scenarios, 4. Running the Benchmark Harness, Voice Latency & Conversational Evals Skill

### Community 51 - "Agent Guidelines & Always-On Directives"
Cohesion: 0.40
Nodes (4): 1. Always Use Graphify for Codebase & Architecture Questions, 2. VoiceDine Restaurant SaaS Core Rules, 3. Always-On Production Skills Suite, Agent Guidelines & Always-On Directives

### Community 52 - "AI Menu Extractor Skill"
Cohesion: 0.40
Nodes (4): 1. Target Schema (`RestaurantOnboardRequest`), 2. LLM Extraction Prompt, 3. Python Extraction Tool, AI Menu Extractor Skill

### Community 53 - "compute_call_economics"
Cohesion: 0.40
Nodes (4): compute_call_economics(), Any, Voice Call Unit Economics and ROI Calculator. Demonstrates telecommunication…, Calculates granular call costs and net restaurant savings.

### Community 54 - "Call Analytics & Cost Monitoring Skill"
Cohesion: 0.40
Nodes (4): 1. Unit Economics Formula, 2. Business KPI Metrics, 3. Real-Time Sentiment & Frustration Detection, Call Analytics & Cost Monitoring Skill

### Community 55 - "Docker Production Deployment Skill"
Cohesion: 0.40
Nodes (4): 1. Multi-Container Orchestration (`docker-compose.prod.yml`), 2. Caddyfile Configuration (Zero-Config SSL & WSS), 3. Pre-Flight Deployment Checklist, Docker Production Deployment Skill

### Community 56 - "Kitchen Display System (KDS) Skill"
Cohesion: 0.40
Nodes (4): 1. Ticket Lifecycle & State Transitions, 2. Station Routing Architecture, 3. Real-Time WebSocket Message Schema, Kitchen Display System (KDS) Skill

### Community 57 - "Multi-Tenant SaaS Security & Isolation Skill"
Cohesion: 0.40
Nodes (4): 1. Multi-Tenant Role Hierarchy, 2. Strict Tenant Scoping in FastAPI, 3. Database Query Isolation Rule, Multi-Tenant SaaS Security & Isolation Skill

### Community 58 - "OpenAI Realtime Voice Skill"
Cohesion: 0.40
Nodes (4): 1. Realtime Architecture & Audio Pipeline, 2. Session Configuration Payload, 3. Barge-in / Interruption Protocol, OpenAI Realtime Voice Skill

### Community 59 - "deploy_check.py"
Cohesion: 0.50
Nodes (3): check_deployment_readiness(), Pre-flight Production Deployment Checker. Verifies essential environment…, Audits environment configuration for cloud readiness.

### Community 60 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 61 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 62 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 69 - "._tool_modify_order_item"
Cohesion: 0.12
Nodes (11): _coerce_positive_qty(), _extract_quantity_from_text(), Safely coerce tool quantity arguments (int, float, digit str, or Arabic word)…, Resolve a spoken/requested modifier name against menu_item['modifier_groups']…, Normalize colloquial/English sizes (e.g. 'single', 'double', 'large') to…, Normalize colloquial Arabic add-on/removal/reduction phrases into clean POS…, Deterministically extract spoken add-on, removal, or custom note clauses from…, Extract ('add'|'remove'|'reduce'|'note', normalized_core_topic) for conflict… (+3 more)

### Community 70 - "._process_fallback_turn"
Cohesion: 0.13
Nodes (9): Detect pickup/delivery choice, clean delivery address, and return (type, addr,…, Detect pickup vs. delivery choice and extract delivery address from caller…, Alias for pickup/delivery fulfillment extraction., Return True if the caller explicitly asked to confirm/submit the order., Deterministic tool-calling fallback in Modern Standard Arabic., Return True if the caller also asked a menu/price/policy question or requested…, Return True when the caller declines an upsell / extra item prompt., Return True if the caller affirms a read-back delivery address. (+1 more)

### Community 71 - "MenuRAGEngine"
Cohesion: 0.10
Nodes (20): _encode_dense_vector(), MenuRAGDocument, MenuRAGEngine, UUID, Multi-Tenant Hybrid Menu RAG Engine for VoiceDine. Combines: 1. Dense…, Encode weighted text fields into an L2-normalized float32 vector (subword…, In-memory hybrid Vector + BM25 + Fuzzy index for a single restaurant's menu., Return [(doc_idx, hybrid_score, vec_score, bm25_score)] sorted descending. (+12 more)

### Community 72 - "auth.py"
Cohesion: 0.17
Nodes (20): create_demo_session(), DemoSessionRequest, DemoSessionResponse, get_me(), login(), AsyncSession, BaseModel, get (+12 more)

### Community 73 - "tts_service.py"
Cohesion: 0.16
Nodes (13): close_tts_http_session(), _is_edge_tts_circuit_open(), prewarm_tts_phrases(), Neural Text-to-Speech service (Microsoft Azure Neural voices via edge-tts &…, Reset the Edge-TTS circuit breaker and per-voice cooldowns., Cleanly close the shared module-level TTS HTTP session during app shutdown., Synthesize via Edge TTS (Azure Neural voices) with fast per-voice timeout and…, Pre-synthesize a list of phrases into the LRU audio cache. (+5 more)

### Community 74 - "User"
Cohesion: 0.30
Nodes (17): create_category(), create_menu(), create_menu_item(), get_full_menu(), AsyncSession, get, patch, post (+9 more)

### Community 75 - "analytics.py"
Cohesion: 0.22
Nodes (10): API Router: aggregates all v1 route modules., get_dashboard_kpis(), get_orders_by_status(), AsyncSession, get, UUID, Analytics API: KPIs, charts, and operational metrics for the dashboard., Get order count grouped by status. (+2 more)

### Community 76 - "._augment_messages_with_rag"
Cohesion: 0.20
Nodes (5): Load Order with populate_existing=True so Order.items/modifiers stay fresh when…, Retrieve relevant menu items + `ai_notes` via Hybrid RAG for the latest caller…, Keep system message + most recent non-orphaned conversation turns to stay well…, Build OpenAI/Groq chat.completions.create kwargs with RAG-augmented messages…, Augment turn with Hybrid Menu RAG context and invoke active LLM with instant…

### Community 77 - "calls/page.tsx"
Cohesion: 0.09
Nodes (25): CallsPage(), dateTime(), duration(), isInternalToolPayload(), TranscriptTurn, View, ibmPlexArabic, inter (+17 more)

### Community 78 - "cancellation_engine.py"
Cohesion: 0.10
Nodes (15): AsyncSession, UUID, AuditService, AsyncSession, UUID, Audit Service: immutable event logging for all tenant actions., Create an immutable audit log entry., CancellationEngine (+7 more)

### Community 79 - "publish_kds_event"
Cohesion: 0.28
Nodes (7): publish_kds_event(), UUID, Redis Pub/Sub Event Broadcaster for Kitchen Display System (KDS). Enables real-…, Publish a real-time event to the restaurant's KDS channel (kds:{restaurant_id})., Async generator yielding parsed events from kds:{restaurant_id} channel., subscribe_kds_events(), Update order fulfillment type (pickup/delivery) and delivery address on the…

### Community 80 - "_LRUAudioCache"
Cohesion: 0.28
Nodes (3): _LRUAudioCache, True OrderedDict-backed LRU cache so repeated phrases (greetings, fillers,…, OrderedDict

### Community 81 - ".initialize"
Cohesion: 0.14
Nodes (13): Lookup caller history from DB (scoped to tenant & restaurant) or fallback CRM…, Initialize the conversation and return the personalized greeting., build_menu_overview(), build_menu_summary(), build_system_prompt(), _modifier_signature(), Prompt Builder: Constructs the AI system prompt with live restaurant context.…, Return a canonical signature for an item's modifier groups to enable… (+5 more)

### Community 82 - "_handle_kds_ws"
Cohesion: 0.39
Nodes (8): _handle_kds_ws(), kds_websocket_alias(), kds_websocket_standard(), WebSocket, Validate demo session or authenticated user JWT against restaurant_id. If…, Real-time Kitchen Display System (KDS) WebSocket endpoint mounted at…, Alias for KDS WebSocket matching /orders/kds/ws path., _validate_kds_ws_auth()

### Community 83 - "._generate_order_number"
Cohesion: 0.50
Nodes (3): generate_order_number(), Generate a 4-digit human-friendly order number., Generate a collision-proof order number using a daily Redis atomic counter…

### Community 84 - "schemas/menu.py"
Cohesion: 0.17
Nodes (17): Common Pydantic types, validators, and sanitization schemas for VoiceDine., Sanitize input string by removing dangerous HTML/JS tags, scripts, and event…, sanitize_html(), MenuCategoryCreate, MenuCategoryResponse, MenuCreate, MenuItemCreate, MenuItemResponse (+9 more)

### Community 85 - "_get_edge_tts_semaphore"
Cohesion: 0.67
Nodes (3): _get_edge_tts_semaphore(), Limit concurrent Bing Edge-TTS sockets so parallel clauses never trigger…, Semaphore

### Community 90 - "orders/page.tsx"
Cohesion: 0.14
Nodes (17): KdsNotification, KitchenDisplaySystemPage(), mergeOrderItemModifiersAndNotes(), OrderItem, OrderRecord, StationFilter, ThermalTicketModal(), TicketCard() (+9 more)

### Community 92 - "text_to_speech"
Cohesion: 0.25
Nodes (8): Request, Synthesize an agent reply with the Egyptian Arabic customer-service neural…, text_to_speech(), Base error for speech synthesis., The neural voice service failed or returned no audio., TTSError, TTSUpstreamError, Exception

### Community 100 - "Settings"
Cohesion: 0.15
Nodes (10): Config, field_validator, Validate critical security settings in demo, hosted_demo, and production…, Resolve active OpenAI, Groq, or LLM API key., Resolve active AI provider (auto-detects Groq if key starts with gsk_)., Resolve OpenAI-compatible API base URL., Resolve model name appropriate for the active provider., Settings (+2 more)

### Community 106 - "Project: VoiceDine AI — Restaurant Voice Call Center"
Cohesion: 0.18
Nodes (10): Architecture, Code Layout, Demo Session & Owner Auth ↔ Voice & KDS WebSockets, Feature Inventory, Hybrid Menu RAG & `ai_notes` ↔ Orchestrator & `/menu` UI, Interface Contracts, Milestones, OrderEngine ↔ Fulfillment, Delivery Fee & KDS State Persistence (+2 more)

### Community 112 - "MenuService"
Cohesion: 0.05
Nodes (66): Base, init_db(), Create all tables on startup and ensure new columns and indexes exist on legacy…, cache_menu(), check_rate_limit(), close_redis(), get_cached_menu(), get_redis() (+58 more)

### Community 150 - "live-calls/page.tsx"
Cohesion: 0.25
Nodes (13): arrayBufferToBase64(), createEmptyOrderDraft(), DraftItem, formatPaymentMethod(), isSelfEcho(), LivePhoneCallingPage(), mapOrderPayloadToDraft(), mergeItemModifiersAndNotes() (+5 more)

## Knowledge Gaps
- **195 isolated node(s):** `Config`, `nextConfig`, `name`, `version`, `private` (+190 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 572 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AIOrchestrator` connect `AIOrchestrator` to `order_engine.py`, `normalize_arabic_text`, `OrderEngine`, `test_audit_remediation.py`, `._tool_modify_order_item`, `._process_fallback_turn`, `MenuRAGEngine`, `LocalPOSConnector`, `._augment_messages_with_rag`, `._ensure_menu_cache`, `cancellation_engine.py`, `MenuService`, `.process_message`, `.initialize`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Why does `OrderEngine` connect `OrderEngine` to `order_engine.py`, `test_audit_remediation.py`, `AIOrchestrator`, `orders.py`, `cancellation_engine.py`, `publish_kds_event`, `MenuService`, `_handle_kds_ws`, `._generate_order_number`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `Restaurant` connect `test_audit_remediation.py` to `order_engine.py`, `OrderEngine`, `AIOrchestrator`, `auth.py`, `orders.py`, `security.py`, `MenuService`, `_handle_kds_ws`, `restaurants.py`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 17 inferred relationships involving `AIOrchestrator` (e.g. with `MenuRAGEngine` and `CanonicalOrder`) actually correct?**
  _`AIOrchestrator` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 40 inferred relationships involving `User` (e.g. with `get_dashboard_kpis()` and `get_orders_by_status()`) actually correct?**
  _`User` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `OrderEngine` (e.g. with `AIOrchestrator` and `add_item()`) actually correct?**
  _`OrderEngine` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Are the 32 inferred relationships involving `Restaurant` (e.g. with `AIOrchestrator` and `create_demo_session()`) actually correct?**
  _`Restaurant` has 32 INFERRED edges - model-reasoned connections that need verification._