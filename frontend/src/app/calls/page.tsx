'use client';

import Link from 'next/link';
import { AlertTriangle, CheckCircle2, FileText, PhoneCall, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { useVenue } from '@/components/venue/VenueProvider';
import { ApiClient, CallRecord, EscalationRecord } from '@/lib/api';

type TranscriptTurn = { role: string; content: string; created_at: string };
type View = 'history' | 'attention';
const duration = (seconds: number | null) => seconds == null ? '—' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const dateTime = (value: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

function isInternalToolPayload(turn: TranscriptTurn): boolean {
  const role = (turn.role || '').toLowerCase();
  if (role === 'tool' || role === 'system' || role === 'function') return true;
  const text = (turn.content || '').trim();
  if (!text) return true;
  if (
    (text.startsWith("{'") && text.endsWith("}")) ||
    (text.startsWith('{"') && text.endsWith('}')) ||
    text.startsWith("{'results':") ||
    text.startsWith("{'success':") ||
    text.startsWith("{'error':")
  ) {
    return true;
  }
  return false;
}

export default function CallsPage() {
  const { activeVenue } = useVenue();
  const [view, setView] = useState<View>(() => typeof window !== 'undefined' && window.location.search.includes('attention') ? 'attention' : 'history');
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isResolving, setIsResolving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!activeVenue) return;
    setIsLoading(true); setError(null);
    try {
      const [callResult, escalationResult] = await Promise.all([ApiClient.getCalls({ restaurant_id: activeVenue.id, per_page: 50 }), ApiClient.getEscalations({ restaurant_id: activeVenue.id, per_page: 50 })]);
      setCalls(callResult.calls); setEscalations(escalationResult.escalations);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load calls.'); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { void load(); }, [activeVenue]); // eslint-disable-line react-hooks/exhaustive-deps

  const openTranscript = async (call: CallRecord) => {
    setSelectedCall(call); setTurns([]); setError(null);
    try {
      const result = await ApiClient.getCallTranscript(call.id);
      const rawTurns = (result.turns || []) as TranscriptTurn[];
      setTurns(rawTurns.filter((t) => !isInternalToolPayload(t)));
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load this transcript.'); }
  };
  const resolve = async (id: string) => {
    setIsResolving(id); setError(null);
    try { await ApiClient.resolveEscalation(id); setEscalations((items) => items.filter((item) => item.id !== id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to resolve the escalation.'); }
    finally { setIsResolving(null); }
  };
  const filteredCalls = useMemo(() => calls.filter((call) => `${call.caller_name ?? ''} ${call.caller_number ?? ''}`.toLowerCase().includes(query.toLowerCase())), [calls, query]);

  return <AppShell><div className="space-y-6 max-w-6xl mx-auto">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-2xl font-bold tracking-tight">Calls</h2><p className="text-sm text-slate-500">Review conversations and handoffs — <bdi>{activeVenue?.name ?? 'your restaurant'}</bdi></p></div><Link href="/live-calls" className="btn-primary"><PhoneCall size={16}/>Open simulator</Link></div>
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1"><button onClick={() => setView('history')} className={`rounded-md px-3 py-2 text-sm font-medium ${view === 'history' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>History</button><button onClick={() => setView('attention')} className={`rounded-md px-3 py-2 text-sm font-medium ${view === 'attention' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>Needs attention {escalations.length ? `(${escalations.length})` : ''}</button></div>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
    {view === 'history' ? <div className="grid gap-5 md:grid-cols-5 items-start"><section className="glass-card overflow-hidden md:col-span-3 flex flex-col max-h-[680px]"><div className="border-b border-slate-200/80 p-4 shrink-0"><label className="relative block"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input className="input-dark pl-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search caller or phone"/></label></div>{isLoading ? <div className="divide-y divide-slate-100 p-2">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3 p-4 animate-pulse"><div className="h-9 w-9 rounded-full bg-slate-200/80 shrink-0" /><div className="flex-1 space-y-2"><div className="h-3.5 w-32 rounded bg-slate-200/80" /><div className="h-2.5 w-44 rounded bg-slate-100" /></div><div className="h-3.5 w-14 rounded bg-slate-100" /></div>)}</div> : filteredCalls.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">No calls match this view.</p> : <div className="divide-y divide-slate-100 overflow-y-auto scrollbar-thin flex-1">{filteredCalls.map((call) => <button key={call.id} onClick={() => void openTranscript(call)} className={`flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-slate-50 ${selectedCall?.id === call.id ? 'bg-blue-50/90' : ''}`}><div className="rounded-full bg-blue-50 p-2 text-blue-700 shrink-0"><PhoneCall size={16}/></div><div className="min-w-0 flex-1"><p className="font-semibold truncate" dir="auto">{call.caller_name || 'Phone customer'}</p><p className="truncate text-xs text-slate-500">{call.caller_number || 'No caller ID'} · {dateTime(call.created_at)}</p></div><div className="text-right text-xs text-slate-500 shrink-0"><p className="font-mono">{duration(call.duration_seconds)}</p><p className={`font-medium ${call.ai_resolution ? 'text-teal-700' : 'text-amber-700'}`}>{call.ai_resolution ? 'AI resolved' : call.status.toLowerCase()}</p></div></button>)}</div>}</section><aside className="glass-card min-h-[420px] max-h-[680px] overflow-y-auto scrollbar-thin p-5 md:col-span-2 md:sticky md:top-24">{selectedCall ? <div className="space-y-4"><div className="border-b border-slate-100 pb-3"><h3 className="font-semibold">Conversation</h3><p className="text-sm text-slate-500" dir="auto">{selectedCall.caller_name || selectedCall.caller_number || 'Phone customer'}</p></div><div className="space-y-3">{turns.length === 0 ? <p className="text-sm text-slate-500">No transcript was recorded for this call.</p> : turns.map((turn, index) => <div key={`${turn.created_at}-${index}`} className={`rounded-xl p-3.5 text-sm ${turn.role === 'customer' ? 'bg-blue-50/90 border border-blue-100' : 'bg-slate-50 border border-slate-200/80'}`}><p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{turn.role === 'customer' ? 'Customer' : 'Assistant'}</p><p dir="auto" className="leading-relaxed">{turn.content}</p></div>)}</div></div> : <div className="flex min-h-[360px] flex-col items-center justify-center text-center text-sm text-slate-500"><FileText className="mb-3 text-slate-400"/><p>Select a call to read its transcript.</p></div>}</aside></div> : <section className="space-y-3">{isLoading ? <div className="glass-card p-8 text-center text-sm text-slate-500">Loading handoffs…</div> : escalations.length === 0 ? <div className="glass-card p-10 text-center"><CheckCircle2 className="mx-auto mb-3 text-teal-700"/><h3 className="font-semibold">No open handoffs</h3><p className="mt-1 text-sm text-slate-500">The team has no customer calls waiting for a response.</p></div> : escalations.map((item) => <article className="glass-card-hover p-5" key={item.id}><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex gap-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-700" size={19}/><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.reason.replaceAll('_', ' ').toLowerCase()}</h3><span className="status-pill status-preparing">{item.priority.toLowerCase()}</span><span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">Staff Handoff</span></div><p className="mt-2 max-w-2xl text-sm text-slate-600" dir="auto">{item.description || String(item.ai_context.summary || 'The AI requested staff assistance.')}</p><p className="mt-2 text-xs text-slate-500">{dateTime(item.created_at)}</p></div></div><button disabled={isResolving === item.id} onClick={() => void resolve(item.id)} className="btn-primary shrink-0 disabled:opacity-60">{isResolving === item.id ? 'Resolving…' : 'Mark resolved'}</button></div></article>)}</section>}
  </div></AppShell>;
}
