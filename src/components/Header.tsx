import { Mail, Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { AppView, EmailAccount } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
  account: EmailAccount | null;
  onOpenAuth: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'planes', label: 'Planes' },
  { id: 'asistentes', label: 'Guías IA' },
  { id: 'pedidos', label: 'Mis Pedidos' },
  { id: 'links', label: 'Mis Links' },
  { id: 'billetera', label: 'Billetera' },
];

export function Header({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  account,
  onOpenAuth,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F8F9FA]/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
        <button
          type="button"
          onClick={() => handleNav('catalogo')}
          className="font-display text-base sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#DC2626] transition-colors"
        >
          El Monte Social
        </button>

        <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-5 xl:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#DC2626]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={account ? `Cuenta conectada: ${account.email}` : 'Entrar con correo electrónico'}
            title={account ? account.email : 'Entrar con correo electrónico'}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {account ? (
              <>
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[11px] font-semibold uppercase flex items-center justify-center shrink-0">
                  {account.displayName.charAt(0) || account.email.charAt(0)}
                </span>
                <span className="hidden lg:inline max-w-[110px] truncate">{account.displayName}</span>
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">Entrar</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums hidden sm:inline">Carrito ({cartCount})</span>
            <span className="tabular-nums sm:hidden">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-slate-100 text-[#DC2626]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[44px]"
            >
              <Mail className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {account ? account.email : 'Entrar con correo electrónico'}
              </span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
