'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Headphones,
  Lock,
  LogOut,
  Menu,
  PackageCheck,
  PhoneCall,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiClient, AuthSessionInfo } from '@/lib/api';
import { useVenue } from '@/components/venue/VenueProvider';

const navigation = [
  { label: 'Overview', href: '/', icon: BarChart3 },
  { label: 'Orders', href: '/orders', icon: PackageCheck },
  { label: 'Calls', href: '/calls', icon: Headphones },
  { label: 'Menu', href: '/menu', icon: UtensilsCrossed },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeVenue, isLoading } = useVenue();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Manager / Owner authentication state
  const [authInfo, setAuthInfo] = useState<AuthSessionInfo>({
    isAuthenticated: false,
    isDemo: true,
    role: null,
    isManager: false,
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginReason, setLoginReason] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLocalhost, setIsLocalhost] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const syncAuth = () => setAuthInfo(ApiClient.getAuthInfo());
    syncAuth();

    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      setIsLocalhost(host === 'localhost' || host === '127.0.0.1');

      const handleRequireLogin = (evt: Event) => {
        const customEvt = evt as CustomEvent<{ reason?: string; onSuccess?: () => void }>;
        setLoginReason(customEvt.detail?.reason || 'هذا الإجراء يتطلب تسجيل دخول مدير المطعم.');
        pendingActionRef.current = customEvt.detail?.onSuccess || null;
        setLoginError(null);
        setShowLoginModal(true);
      };

      window.addEventListener('auth_changed', syncAuth);
      window.addEventListener('require_manager_login', handleRequireLogin);
      return () => {
        window.removeEventListener('auth_changed', syncAuth);
        window.removeEventListener('require_manager_login', handleRequireLogin);
      };
    }
  }, []);

  const handleOpenLogin = () => {
    setLoginReason(null);
    setLoginError(null);
    pendingActionRef.current = null;
    setShowLoginModal(true);
  };

  const handleManagerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) return;
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      await ApiClient.login(loginEmail.trim(), loginPassword);
      setAuthInfo(ApiClient.getAuthInfo());
      setShowLoginModal(false);
      setLoginPassword('');
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        pending();
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'فشل تسجيل الدخول، تأكد من البريد الإلكتروني وكلمة المرور.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    ApiClient.clearToken();
    try {
      await ApiClient.ensureDemoToken(activeVenue?.id, true);
    } catch {
      // ignore fallback refresh errors
    }
    setAuthInfo(ApiClient.getAuthInfo());
  };

  const currentPage =
    pathname === '/live-calls'
      ? 'محاكي المكالمات الحية'
      : navigation.find((item) => item.href === pathname)?.label ?? 'Overview';

  const venueName = activeVenue?.name || 'المطعم';
  const currencyCode = activeVenue?.currency || 'EGP';

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${isMenuOpen ? 'app-sidebar-open' : ''}`}>
        <div className="app-brand">
          <div className="app-brand-mark"><PhoneCall size={18} /></div>
          <span>VoiceDine</span>
          <button className="mobile-close" onClick={() => setIsMenuOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>

        {/* Active Restaurant Badge with Currency & 14% VAT */}
        <div className="venue-picker">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white shadow-sm">
            <span className="text-xl shrink-0">🍽️</span>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] uppercase font-semibold text-amber-300 tracking-wider truncate">
                {activeVenue?.cuisine_type || 'المطعم النشط'}
              </div>
              <div className="font-bold text-xs leading-snug text-white" dir="auto">{isLoading ? 'جاري التحميل…' : venueName}</div>
              <div className="text-[10px] text-slate-200 mt-0.5 flex items-center gap-1.5 font-mono">
                <span>{currencyCode}</span>
                <span>•</span>
                <span>14% VAT</span>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-400/40 shrink-0">نشط</span>
          </div>
        </div>

        <nav className="app-navigation" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} className={pathname === item.href ? 'active' : ''} onClick={() => setIsMenuOpen(false)}><Icon size={17} />{item.label}</Link>;
          })}
        </nav>
      </aside>

      <div className="app-content">
        <header className="app-header">
          <button className="mobile-menu" onClick={() => setIsMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          
          <div>
            <p className="eyebrow">{venueName} • إدارة الطلبات</p>
            <h1>{currentPage}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authInfo.isManager ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold whitespace-nowrap">
                  <ShieldCheck size={14} />
                  <span>مدير المطعم</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="العودة لوضع المعاينة"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <LogOut size={13} />
                  <span>خروج</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenLogin}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Lock size={14} />
                <span>تسجيل دخول المدير</span>
              </button>
            )}
            <Link href="/live-calls" className="primary-action whitespace-nowrap">
              <PhoneCall size={16} />
              <span>محاكي المكالمات الحية</span>
            </Link>
          </div>
        </header>

        <main>{children}</main>
      </div>

      {/* Manager / Owner Login Modal */}
      {showLoginModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manager-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  <Lock size={18} />
                </div>
                <div>
                  <h2 id="manager-login-title" className="text-base font-bold text-white">تسجيل دخول مدير المطعم</h2>
                  <p className="text-xs text-slate-300">مطلوب لتعديل المنيو وتغيير توفر الأصناف</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  pendingActionRef.current = null;
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {loginReason && (
              <div className="mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200">
                {loginReason}
              </div>
            )}

            {loginError && (
              <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
                {loginError}
              </div>
            )}

            <form onSubmit={handleManagerLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@burgpalace.com"
                  className="w-full rounded-xl bg-slate-950/70 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">كلمة المرور</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-950/70 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              {isLocalhost && (
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail('admin@burgpalace.com');
                    setLoginPassword('password123');
                  }}
                  className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 px-3 py-2 text-xs text-indigo-200 font-medium transition-colors"
                >
                  تعبئة بيانات المدير التجريبي المحلي (<span dir="ltr">admin@burgpalace.com</span>)
                </button>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLoginModal(false);
                    pendingActionRef.current = null;
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                >
                  {isLoggingIn ? 'جاري الدخول...' : 'دخول وتنفيذ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

