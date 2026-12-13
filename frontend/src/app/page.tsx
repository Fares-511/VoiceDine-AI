'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, PhoneCall, ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { useVenue } from '@/components/venue/VenueProvider';
import { ApiClient, EscalationRecord } from '@/lib/api';
import { formatEGP } from '@/lib/currency';

interface DashboardMetrics { total_calls: number; ai_resolution_rate: number; total_orders: number; total_revenue: number; }
interface RecentOrder { id: string; order_number: string; customer_name?: string | null; total: number; status: string; created_at: string; }

const emptyMetrics: DashboardMetrics = { total_calls: 0, ai_resolution_rate: 0, total_orders: 0, total_revenue: 0 };
const metricCards = [
  { key: 'total_calls', label: 'Calls', icon: PhoneCall, format: (value: number) => value.toLocaleString() },
  { key: 'ai_resolution_rate', label: 'Resolved', icon: CheckCircle2, format: (value: number) => `${value.toFixed(0)}%` },
  { key: 'total_orders', label: 'Orders', icon: ClipboardList, format: (value: number) => value.toLocaleString() },
  { key: 'total_revenue', label: 'Call revenue', icon: ReceiptText, format: (value: number) => formatEGP(value) },
] as const;

const statusClass = (status: string) => {
  const s = (status || '').toUpperCase();
  if (['READY', 'COMPLETED'].includes(s)) return 'status-ready';
  if (['PREPARING', 'PENDING', 'PENDING_CONFIRMATION', 'MANUAL_REVIEW'].includes(s)) return 'status-preparing';
  if (['CANCELLED', 'FAILED'].includes(s)) return 'status-cancelled';
  if (s === 'DRAFT') return 'status-draft';
  return 'status-confirmed';
};

export default function DashboardPage() {
  const { activeVenue, isLoading: isVenueLoading } = useVenue();
  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!activeVenue) { setIsLoading(isVenueLoading); return; }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    Promise.all([
      ApiClient.getDashboardMetrics(activeVenue.id),
      ApiClient.getOrders({ restaurant_id: activeVenue.id, page: 1, per_page: 5 }),
      ApiClient.getEscalations({ restaurant_id: activeVenue.id, page: 1, per_page: 3 }),
    ]).then(([nextMetrics, orderResult, escalationResult]) => {
      if (cancelled) return;
      setMetrics(nextMetrics);
      setOrders(orderResult.orders as RecentOrder[]);
      setEscalations(escalationResult.escalations);
    }).catch((cause) => !cancelled && setError(cause instanceof Error ? cause.message : 'Unable to load the overview.'))
      .finally(() => !cancelled && setIsLoading(false));
    return () => { cancelled = true; };
  }, [activeVenue, isVenueLoading]);

  return <AppShell><div className="space-y-6 max-w-6xl mx-auto">
    <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div><h2 className="text-2xl font-bold tracking-tight">Today at a glance</h2><p className="text-sm text-slate-500">Calls, orders, and exceptions — <bdi>{activeVenue?.name ?? 'your restaurant'}</bdi></p></div>
      <Link href="/orders" className="btn-ghost inline-flex items-center gap-1.5 font-medium">View orders <ArrowRight size={15} /></Link>
    </section>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {metricCards.map(({ key, label, icon: Icon, format }) => <div className="glass-card-hover p-5" key={key}><div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">{label}</span><span className="rounded-lg bg-slate-100 p-2 text-blue-700"><Icon size={16} /></span></div><div className="mt-4 text-2xl font-bold tracking-tight">{isLoading ? <span className="inline-block h-7 w-20 animate-pulse rounded-lg bg-slate-200/80" /> : format(metrics[key])}</div></div>)}
    </section>
    {escalations.length > 0 && <section className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-sm"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-700" size={19}/><div className="flex-1"><h3 className="font-semibold text-amber-950">{escalations.length} call{escalations.length === 1 ? '' : 's'} need attention</h3><p className="mt-1 text-sm text-amber-800">{escalations[0].reason.replaceAll('_', ' ').toLowerCase()} needs a staff response.</p></div><Link className="shrink-0 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-200 transition-colors" href="/calls?view=attention">Review</Link></div></section>}
    <section className="glass-card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-200/80 p-5"><div><h3 className="font-semibold">Recent orders</h3><p className="mt-0.5 text-sm text-slate-500">Latest voice-captured orders.</p></div><Link href="/orders" className="text-sm font-semibold text-blue-700 hover:text-blue-800">All orders</Link></div>
      {isLoading ? <div className="divide-y divide-slate-100 p-2">{[0, 1, 2].map((i) => <div key={i} className="flex items-center justify-between px-4 py-4 animate-pulse"><div className="h-4 w-24 rounded bg-slate-200/80" /><div className="h-4 w-32 rounded bg-slate-100" /><div className="h-5 w-20 rounded-full bg-slate-100" /><div className="h-4 w-16 rounded bg-slate-200/80" /></div>)}</div> : orders.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">No orders have been received yet.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50/90 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr></thead><tbody className="divide-y divide-slate-100">{orders.map((order) => <tr key={order.id} className="hover:bg-slate-50/80 transition-colors"><td className="px-5 py-4 font-mono font-semibold">#{order.order_number}</td><td className="px-5 py-4 text-slate-600" dir="auto">{order.customer_name || 'Phone customer'}</td><td className="px-5 py-4"><span className={`status-pill ${statusClass(order.status)}`}>{order.status.replaceAll('_', ' ')}</span></td><td className="px-5 py-4 text-right font-mono font-semibold">{formatEGP(order.total)}</td></tr>)}</tbody></table></div>}
    </section>
  </div></AppShell>;
}
