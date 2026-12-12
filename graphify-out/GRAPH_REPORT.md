# Graph Report - Call center project  (2026-12-11)

## Corpus Check
- 110 files · ~104,295 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1229 nodes · 2823 edges · 95 communities (74 shown, 12 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 276 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- orchestrator.py
- ._merge_display_modifiers
- ApiClient
- test_audit_remediation.py
- synthesize_speech
- LocalPOSConnector
- AIOrchestrator
- arabic_speech_normalizer.py
- package.json
- orders.py
- compilerOptions
- voice.py
- create_sms_payment_link.py
- ._ensure_menu_cache
- parse_menu_text_heuristically
- test_twilio_webhook.py
- benchmark_voice_turn.py
- .stream_message
- next.config.js
- User
- VoiceDine AI — Requirements Gathering & Specification Document
- SecurityAndTimingMiddleware
- text_to_speech
- lifespan
- What You Must Do When Invoked
- OrderEngine
- escalations.py
- simulate_pos_push.py
- VoiceDine AI — Autonomous Restaurant Voice Call Center
- graphify reference: extra exports and benchmark
- Restaurant POS Integrations Skill
- Twilio Voice & Telephony Skill
- tts_service.py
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
- ._maybe_recover_followup_item_customization
- normalize_arabic_text
- MenuRAGEngine
- auth.py
- prewarm_tts_phrases
- schemas/restaurant.py
- layout.tsx
- ._augment_messages_with_rag
- calls/page.tsx
- security.py
- _LRUAudioCache
- prompt_builder.py
- .initialize
- _synthesize_with_elevenlabs
- ._addon_polarity_and_topic
- health_check
- analytics.py
- set_sqlite_pragma
- _make_stream_chunks
- orders/page.tsx
- MenuService
- Settings
- Project: VoiceDine AI — Restaurant Voice Call Center
- models/__init__.py
- live-calls/page.tsx

## God Nodes (most connected - your core abstractions)
1. `AIOrchestrator` - 102 edges
2. `User` - 55 edges
3. `OrderEngine` - 54 edges
4. `ApiClient` - 50 edges
5. `Restaurant` - 46 edges
6. `normalize_arabic_text()` - 43 edges
7. `MenuService` - 37 edges
8. `Order` - 34 edges
9. `GUID` - 31 edges
10. `Location` - 31 edges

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

## Communities (95 total, 12 thin omitted)

### Community 1 - "._merge_display_modifiers"
Cohesion: 0.29
Nodes (4): Build a crisp MSA reply directly from verified tool outputs with modifier read-…, Merge OrderItemModifier names and comma-split special_instructions without…, Serialize an OrderItem including deduplicated modifiers and…, Format an added order item in crisp MSA including quantity, size, and modifiers.

### Community 3 - "test_audit_remediation.py"
Cohesion: 0.14
Nodes (38): get_settings(), init_db(), Async SQLAlchemy database engine and session management., Create all tables on startup and ensure new columns and indexes exist on legacy…, get_conversation_state(), FastAPI main application: entry point, CORS, lifespan, and router mounting., Call, CallStatus (+30 more)

### Community 4 - "synthesize_speech"
Cohesion: 0.19
Nodes (11): prepare_text_for_speech(), Synthesize via Edge TTS (Azure Neural voices) keeping crisp MSA voices first., Return MP3 audio bytes for ``text`` and the voice profile used., Normalize raw LLM text into natural spoken Egyptian colloquial Arabic., synthesize_speech(), _synthesize_with_edge_tts(), VoiceProfile, Verify P1-1 (normalize_for_tts #1005 + 188.1 EGP & normalize_stt_transcript)… (+3 more)

### Community 5 - "LocalPOSConnector"
Cohesion: 0.09
Nodes (22): ABC, CanonicalOrder, ConnectionStatus, IPOSConnector, POSOrderResponse, POSOrderStatus, IPOSConnector: Abstract base class defining the canonical POS interface. All…, Canonical POS interface. Implementations must map external APIs to this… (+14 more)

### Community 6 - "AIOrchestrator"
Cohesion: 0.16
Nodes (9): AIOrchestrator, Orchestrates conversations, tool calling, and order state., Strip conversational/delivery wrappers and reject non-location phrases or food…, Return 'complete' for street/landmark/number addresses, or 'partial' for vague…, Deterministic tool-calling fallback in Modern Standard Arabic., Execute an AI tool call against backend services., Resolve item name in English or Arabic to an actual menu item using fast in-…, Record pickup vs. delivery choice and delivery address on state and Order. (+1 more)

### Community 7 - "arabic_speech_normalizer.py"
Cohesion: 0.18
Nodes (21): Arabic Speech & Text Normalizer Facade. - Delegates pre-TTS speech…, apply_light_egyptian_tashkeel(), _expand_fractional_egp_pre_tts(), _format_decimal_number(), _format_order_number(), _format_percentage(), _format_phone_for_speech(), normalize_for_tts() (+13 more)

### Community 8 - "package.json"
Cohesion: 0.06
Nodes (33): dependencies, lucide-react, next, react, react-dom, recharts, devDependencies, autoprefixer (+25 more)

### Community 9 - "orders.py"
Cohesion: 0.08
Nodes (48): add_item(), cancel_order(), confirm_order(), create_order(), get_kds_snapshot(), get_order(), _handle_kds_ws(), kds_websocket_alias() (+40 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+9 more)

### Community 11 - "voice.py"
Cohesion: 0.10
Nodes (34): CallerLookupRequest, _evaluate_openai_readiness(), get_ai_status(), get_call_transcript(), list_calls(), lookup_caller(), _normalize_stt_text(), AsyncSession (+26 more)

### Community 12 - "create_sms_payment_link.py"
Cohesion: 0.29
Nodes (9): format_sms_message(), generate_mock_stripe_session(), main(), Any, Simulate Stripe checkout.Session.create response., Simulator for generating SMS checkout links and testing Stripe webhook…, Format SMS text message sent to the caller., Generate mock checkout.session.completed event. (+1 more)

### Community 13 - "._ensure_menu_cache"
Cohesion: 0.14
Nodes (7): Extract canonical size cue ('كبير', 'وسط', 'صغير', 'دبل', 'سنجل') from an…, Fallback deterministic multi-item extractor across customer turns (and…, Ensure active restaurant menu tree, flat items, and RAG index are cached in…, Normalize colloquial/English sizes (e.g. 'single', 'double', 'large') to…, Keep a natural Arabic spoken name by stripping English parentheticals and slash…, Classify a menu item into mains, sides, drinks, or desserts (category-first,…, Generate a concise, menu-grounded upsell question based on what is missing from…

### Community 14 - "parse_menu_text_heuristically"
Cohesion: 0.40
Nodes (5): main(), parse_menu_text_heuristically(), Any, Parse common restaurant menu line formats using robust regex patterns. Handles…, Menu text extraction tool that converts unstructured menu text into VoiceDine…

### Community 15 - "test_twilio_webhook.py"
Cohesion: 0.40
Nodes (5): generate_mock_twiml(), Generate expected TwiML response for Twilio Voice stream connection., Test script for simulating Twilio inbound phone call webhook and TwiML…, Simulate parsing Twilio form-data and generating the TwiML stream payload., simulate_incoming_call()

### Community 16 - "benchmark_voice_turn.py"
Cohesion: 0.50
Nodes (4): Calculate pipeline stage metrics., Benchmark voice response latency and evaluation simulator for VoiceDine. Usage:…, run_benchmark(), simulate_turn_latency()

### Community 17 - ".stream_message"
Cohesion: 0.13
Nodes (15): Process a customer message and return the AI response., Streaming version of process_message with real-time clause chunking and tool…, Persist extracted pickup/delivery mode and address verification flags to state…, Return True if the assistant text claims the order was already confirmed/sent…, Return True if any user message in conversation history mentions a dish or food…, Auto-recover unregistered order items when DB cart has 0 items but LLM claimed…, Enforce server-side order confirmation if caller requested or LLM claimed…, Log a conversation turn to the database using in-memory state/turn_index. (+7 more)

### Community 19 - "User"
Cohesion: 0.27
Nodes (20): create_location(), create_restaurant(), get_ai_config(), get_restaurant(), list_locations(), list_restaurants(), list_venues(), onboard_restaurant() (+12 more)

### Community 21 - "VoiceDine AI — Requirements Gathering & Specification Document"
Cohesion: 0.11
Nodes (17): 1. Identify Stakeholders, 2. Plan the Approach, 3. Conduct Elicitation (Business Needs & Problems Solved), 4. Document Observations & Findings, 5. Analyze and Prioritize (MoSCoW Framework), 6. Verify and Validate, 7. Manage Changes, A. Functional Requirements (`FR`) (+9 more)

### Community 27 - "SecurityAndTimingMiddleware"
Cohesion: 0.40
Nodes (4): Request, HTTP middleware to: 1. Measure total request execution time and inject…, SecurityAndTimingMiddleware, BaseHTTPMiddleware

### Community 28 - "text_to_speech"
Cohesion: 0.25
Nodes (8): Request, Synthesize an agent reply with the Egyptian Arabic customer-service neural…, text_to_speech(), Base error for speech synthesis., The neural voice service failed or returned no audio., TTSError, TTSUpstreamError, Exception

### Community 31 - "lifespan"
Cohesion: 0.40
Nodes (5): close_redis(), lifespan(), _prewarm_startup_tts_fillers(), Pre-synthesize static conversational filler phrases in the background without…, Startup and shutdown lifecycle hooks.

### Community 32 - "What You Must Do When Invoked"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 33 - "OrderEngine"
Cohesion: 0.05
Nodes (54): AsyncSession, UUID, publish_kds_event(), Publish a real-time event to the restaurant's KDS channel (kds:{restaurant_id})., Serialize an SQLAlchemy Order model into a clean KDS ticket payload., serialize_order_for_kds(), Escalation, EscalationPriority (+46 more)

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

### Community 40 - "tts_service.py"
Cohesion: 0.23
Nodes (11): close_tts_http_session(), _coerce_prosody_sign(), Neural Text-to-Speech service (Microsoft Azure Neural voices via edge-tts &…, Cleanly close the shared module-level TTS HTTP session during app shutdown., Input text, voice, or prosody configuration is invalid., Choose voice + prosody for Modern Standard Arabic., resolve_voice_profile(), TTSValidationError (+3 more)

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

### Community 69 - "._maybe_recover_followup_item_customization"
Cohesion: 0.13
Nodes (11): _coerce_positive_qty(), _extract_quantity_from_text(), Safely coerce tool quantity arguments (int, float, digit str, or Arabic word)…, Normalize Arabic food text, unifying 'لحمه'/'لحمة' -> 'لحم' for Shawarma/meat…, Resolve a spoken/requested modifier name against menu_item['modifier_groups']…, Normalize colloquial Arabic add-on/removal/reduction phrases into clean POS…, Deterministically extract spoken add-on, removal, or custom note clauses from…, If cart already has >= 1 item and caller sent a pure follow-up customization… (+3 more)

### Community 70 - "normalize_arabic_text"
Cohesion: 0.13
Nodes (12): Detect pickup/delivery choice, clean delivery address, and return (type, addr,…, Detect pickup vs. delivery choice and extract delivery address from caller…, Alias for pickup/delivery fulfillment extraction., Return True only when caller explicitly commands final order submission in this…, Return True if the caller explicitly asked to confirm/submit the order., Return True if the caller also asked a menu/price/policy question or requested…, Return True when the caller declines an upsell / extra item prompt., Return True if the caller affirms a read-back delivery address. (+4 more)

### Community 71 - "MenuRAGEngine"
Cohesion: 0.11
Nodes (19): _encode_dense_vector(), MenuRAGDocument, MenuRAGEngine, UUID, Multi-Tenant Hybrid Menu RAG Engine for VoiceDine. Combines: 1. Dense…, Encode weighted text fields into an L2-normalized float32 vector (subword…, In-memory hybrid Vector + BM25 + Fuzzy index for a single restaurant's menu., Return [(doc_idx, hybrid_score, vec_score, bm25_score)] sorted descending. (+11 more)

### Community 72 - "auth.py"
Cohesion: 0.17
Nodes (20): create_demo_session(), DemoSessionRequest, DemoSessionResponse, get_me(), login(), AsyncSession, BaseModel, get (+12 more)

### Community 73 - "prewarm_tts_phrases"
Cohesion: 0.50
Nodes (4): prewarm_tts_phrases(), Pre-synthesize a list of phrases into the LRU audio cache., Pre-synthesize common conversational fillers into the LRU audio cache on…, warmup_filler_cache()

### Community 74 - "schemas/restaurant.py"
Cohesion: 0.17
Nodes (17): AIConfigResponse, AIConfigUpdate, LocationCreate, LocationResponse, LocationUpdate, LoginRequest, OnboardCategory, OnboardMenuItem (+9 more)

### Community 75 - "layout.tsx"
Cohesion: 0.40
Nodes (3): metadata, VenueProvider(), next

### Community 76 - "._augment_messages_with_rag"
Cohesion: 0.20
Nodes (5): Load Order with populate_existing=True so Order.items/modifiers stay fresh when…, Retrieve relevant menu items + `ai_notes` via Hybrid RAG for the latest caller…, Keep system message + most recent non-orphaned conversation turns to stay well…, Build OpenAI/Groq chat.completions.create kwargs with RAG-augmented messages…, Augment turn with Hybrid Menu RAG context and invoke active LLM with instant…

### Community 77 - "calls/page.tsx"
Cohesion: 0.11
Nodes (25): CallsPage(), dateTime(), duration(), isInternalToolPayload(), TranscriptTurn, View, MenuItem, useDebounce() (+17 more)

### Community 79 - "security.py"
Cohesion: 0.13
Nodes (20): _check_memory_rate_limit(), enforce_rate_limit(), get_client_ip(), get_current_user(), _is_trusted_proxy(), _normalize_role_name(), AsyncSession, Request (+12 more)

### Community 80 - "_LRUAudioCache"
Cohesion: 0.28
Nodes (3): _LRUAudioCache, True OrderedDict-backed LRU cache so repeated phrases (greetings, fillers,…, OrderedDict

### Community 81 - "prompt_builder.py"
Cohesion: 0.20
Nodes (11): build_menu_overview(), build_menu_summary(), build_system_prompt(), _modifier_signature(), Prompt Builder: Constructs the AI system prompt with live restaurant context.…, Return a canonical signature for an item's modifier groups to enable…, Sanitize greeting string to ensure truthful AI identity and clear MSA phrasing., Convert menu data into a deduplicated, token-minimal summary for fast LLM calls. (+3 more)

### Community 82 - ".initialize"
Cohesion: 0.29
Nodes (3): Lookup caller history from DB (scoped to tenant & restaurant) or fallback CRM…, Initialize the conversation and return the personalized greeting., set_conversation_state()

### Community 83 - "_synthesize_with_elevenlabs"
Cohesion: 0.40
Nodes (5): _get_tts_http_session(), Return a reusable module-level aiohttp.ClientSession for low-latency TTS HTTP…, Synthesize via ElevenLabs API reusing a persistent module-level HTTP session., _synthesize_with_elevenlabs(), ClientSession

### Community 85 - "health_check"
Cohesion: 0.67
Nodes (3): health_check(), get, root()

### Community 86 - "analytics.py"
Cohesion: 0.17
Nodes (13): API Router: aggregates all v1 route modules., get_dashboard_kpis(), get_orders_by_status(), AsyncSession, get, UUID, Analytics API: KPIs, charts, and operational metrics for the dashboard., Get order count grouped by status. (+5 more)

### Community 90 - "orders/page.tsx"
Cohesion: 0.19
Nodes (10): KdsNotification, KitchenDisplaySystemPage(), mergeOrderItemModifiersAndNotes(), OrderItem, OrderRecord, StationFilter, ThermalTicketModal(), TicketCard() (+2 more)

### Community 96 - "MenuService"
Cohesion: 0.06
Nodes (50): Invalidate cached RAG index when menu items, notes, or 86'd statuses change., create_category(), create_menu(), create_menu_item(), get_full_menu(), AsyncSession, get, patch (+42 more)

### Community 100 - "Settings"
Cohesion: 0.15
Nodes (10): Config, field_validator, Validate critical security settings in demo, hosted_demo, and production…, Resolve active OpenAI, Groq, or LLM API key., Resolve active AI provider (auto-detects Groq if key starts with gsk_)., Resolve OpenAI-compatible API base URL., Resolve model name appropriate for the active provider., Settings (+2 more)

### Community 106 - "Project: VoiceDine AI — Restaurant Voice Call Center"
Cohesion: 0.18
Nodes (10): Architecture, Code Layout, Demo Session & Owner Auth ↔ Voice & KDS WebSockets, Feature Inventory, Hybrid Menu RAG & `ai_notes` ↔ Orchestrator & `/menu` UI, Interface Contracts, Milestones, OrderEngine ↔ Fulfillment, Delivery Fee & KDS State Persistence (+2 more)

### Community 112 - "models/__init__.py"
Cohesion: 0.11
Nodes (37): Base, GUID, Portable UUID column type that works on both PostgreSQL and SQLite., Platform-independent UUID type. Uses PostgreSQL's native UUID type when…, AuditLog, AuditLog model for immutable event tracking across all tenant actions., Central models export ensuring all ORM relationships are registered., Menu (+29 more)

### Community 150 - "live-calls/page.tsx"
Cohesion: 0.25
Nodes (13): arrayBufferToBase64(), createEmptyOrderDraft(), DraftItem, formatPaymentMethod(), isSelfEcho(), LivePhoneCallingPage(), mapOrderPayloadToDraft(), mergeItemModifiersAndNotes() (+5 more)

## Knowledge Gaps
- **192 isolated node(s):** `Config`, `nextConfig`, `name`, `version`, `private` (+187 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 560 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AIOrchestrator` connect `AIOrchestrator` to `orchestrator.py`, `._merge_display_modifiers`, `OrderEngine`, `test_audit_remediation.py`, `MenuService`, `._maybe_recover_followup_item_customization`, `normalize_arabic_text`, `MenuRAGEngine`, `LocalPOSConnector`, `voice.py`, `._augment_messages_with_rag`, `._ensure_menu_cache`, `models/__init__.py`, `.stream_message`, `.initialize`, `._addon_polarity_and_topic`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Why does `OrderEngine` connect `OrderEngine` to `orchestrator.py`, `test_audit_remediation.py`, `AIOrchestrator`, `orders.py`, `models/__init__.py`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Why does `MenuService` connect `MenuService` to `orchestrator.py`, `OrderEngine`, `test_audit_remediation.py`, `AIOrchestrator`, `MenuRAGEngine`, `models/__init__.py`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 17 inferred relationships involving `AIOrchestrator` (e.g. with `MenuRAGEngine` and `CanonicalOrder`) actually correct?**
  _`AIOrchestrator` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 40 inferred relationships involving `User` (e.g. with `get_dashboard_kpis()` and `get_orders_by_status()`) actually correct?**
  _`User` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `OrderEngine` (e.g. with `AIOrchestrator` and `add_item()`) actually correct?**
  _`OrderEngine` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Are the 30 inferred relationships involving `Restaurant` (e.g. with `AIOrchestrator` and `create_demo_session()`) actually correct?**
  _`Restaurant` has 30 INFERRED edges - model-reasoned connections that need verification._