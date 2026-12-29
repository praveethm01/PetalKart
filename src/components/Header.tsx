import { useState } from 'react';
import { Flower2, Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView, BackendMode, UserProfile } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  cartCount: number;
  backendMode: BackendMode;
  onOpenCart: () => void;
  onSignInClick: () => void;
}

export function Header({
  activeView,
  onNavigate,
  userProfile,
  isSignedIn,
  cartCount,
  backendMode,
  onOpenCart,
  onSignInClick,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountLabel = !isSignedIn
    ? 'Sell / Sign in'
    : userProfile?.role === 'seller'
      ? 'Seller Studio'
      : 'My Account';

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'market', label: 'Market' },
    { id: 'prices', label: 'Price Board' },
    { id: 'bouquet', label: 'Bouquet Studio' },
    { id: 'sellers', label: 'Sellers' },
    { id: 'account', label: accountLabel },
  ];

  const handleNav = (id: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#faf7f2]/88 backdrop-blur-md border-b border-[#e5ddd0]/90">
      <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('market')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full bg-[#173228] text-[#faf7f2] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
            <Flower2 className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight text-[#173228]">
            PetalKart
          </span>
        </button>

        {/* Primary nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#56615b]"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#171d1a] ${
                  active ? 'text-[#171d1a] font-semibold' : ''
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#c84b5b]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            title={
              backendMode === 'cloud'
                ? 'Synced live with Firebase Cloud Firestore'
                : 'Synced live across browser tabs with instant local persistence'
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white/80 text-[11px] font-medium text-[#56615b] whitespace-nowrap"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full animate-live-dot ${
                backendMode === 'cloud' ? 'bg-emerald-600' : 'bg-[#d48b22]'
              }`}
            />
            {backendMode === 'cloud' ? 'Cloud Live' : 'Local Live'}
          </span>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#173228] text-white rounded-full hover:bg-[#0f241c] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums shadow-xs"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{cartCount > 0 ? `Bag (${cartCount})` : 'Bag'}</span>
          </button>

          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignInClick}
              className="hidden md:inline-flex px-3.5 py-2 text-xs font-semibold text-[#173228] border border-[#173228]/25 rounded-full hover:bg-[#e6efe9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 text-[#171d1a] rounded-lg hover:bg-[#f2ece2] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#e5ddd0] bg-[#faf7f2] px-5 py-3 flex flex-col gap-1 shadow-md"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e6efe9] text-[#173228] font-semibold'
                    : 'text-[#56615b] hover:bg-[#f2ece2] hover:text-[#171d1a]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-1 border-t border-[#e5ddd0] flex items-center justify-between px-3.5 text-xs text-[#56615b]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendMode === 'cloud' ? 'bg-emerald-600' : 'bg-[#d48b22]'
                }`}
              />
              {backendMode === 'cloud' ? 'Cloud Live Sync' : 'Local Live Storage'}
            </span>
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignInClick();
                }}
                className="font-semibold text-[#173228] underline underline-offset-4 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
