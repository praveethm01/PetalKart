import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, UserProfile } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  cartCount: number;
  onOpenCart: () => void;
  onSignIn: () => void;
}

export function Header({
  activeView,
  onNavigate,
  userProfile,
  isSignedIn,
  cartCount,
  onOpenCart,
  onSignIn,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountLabel = !isSignedIn
    ? 'Sell With Us'
    : userProfile?.role === 'seller'
      ? 'Seller Studio'
      : 'My Account';

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'market', label: 'Market' },
    { id: 'prices', label: 'Live Prices' },
    { id: 'sellers', label: 'Sellers' },
    { id: 'account', label: accountLabel },
  ];

  const handleNav = (id: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#faf9f7]/95 backdrop-blur-sm border-b border-[#e4dfd6]">
      <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('market')}
          className="font-display text-2xl font-semibold tracking-tight text-[#1e3a2f] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
        >
          PetalKart
        </button>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#56605a]"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1a201d] ${
                  active ? 'text-[#1a201d]' : ''
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#1e3a2f]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isSignedIn || cartCount > 0 ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="px-4 py-2 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {cartCount > 0 ? `Bag (${cartCount})` : 'Open Bag'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-[#1a201d] rounded-md hover:bg-[#f2efea] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#e4dfd6] bg-[#faf9f7] px-5 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#eaf0ec] text-[#1e3a2f]'
                    : 'text-[#56605a] hover:bg-[#f2efea] hover:text-[#1a201d]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {!isSignedIn && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSignIn();
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#1e3a2f] border-t border-[#e4dfd6] mt-1 pt-3 cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
