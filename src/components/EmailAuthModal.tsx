import { Check, LogOut, Mail, Trash2, UserRound, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatDateShort } from '../data/catalog';
import { EmailAccount } from '../types';

interface EmailAuthModalProps {
  isOpen: boolean;
  account: EmailAccount | null;
  recentEmails: EmailAccount[];
  onClose: () => void;
  onConnect: (
    email: string,
    displayName?: string,
  ) => { ok: boolean; error?: string; account?: EmailAccount };
  onSignOut: () => void;
  onRemoveRecent: (email: string) => void;
}

export function EmailAuthModal({
  isOpen,
  account,
  recentEmails,
  onClose,
  onConnect,
  onSignOut,
  onRemoveRecent,
}: EmailAuthModalProps) {
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSwitching(false);
    setEmailInput(account?.email ?? '');
    setNameInput(account?.displayName ?? '');
  }, [isOpen, account]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onConnect(emailInput, nameInput);
    if (!res.ok) {
      setError(res.error ?? 'Revisa tu correo electrónico.');
      return;
    }
    setError('');
    setSwitching(false);
    onClose();
  };

  const handleQuickSelect = (item: EmailAccount) => {
    const res = onConnect(item.email, item.displayName);
    if (res.ok) {
      onClose();
    }
  };

  const showSignedInView = Boolean(account && !switching);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-auth-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              {showSignedInView && account ? (
                <span className="font-display text-lg font-semibold uppercase">
                  {account.displayName.charAt(0) || account.email.charAt(0)}
                </span>
              ) : (
                <Mail className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="email-auth-title"
                className="font-display text-xl font-semibold text-slate-900"
              >
                {showSignedInView ? 'Tu cuenta conectada' : 'Entrar con correo electrónico'}
              </h2>
              <p className="text-xs text-slate-500">
                {showSignedInView
                  ? 'Sesión activa en este dispositivo.'
                  : 'Conecta tu correo para identificar tu perfil El Monte Social.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de cuenta"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showSignedInView && account ? (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#15803D]">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Correo conectado</span>
              </div>
              <p className="font-display text-base font-semibold text-slate-900">
                {account.displayName}
              </p>
              <p className="font-mono text-xs text-slate-700 break-all">{account.email}</p>
              <p className="text-[11px] text-slate-500 pt-1 tabular-nums">
                Último acceso: {formatDateShort(account.connectedAt)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSwitching(true);
                  setEmailInput(account.email);
                  setNameInput(account.displayName);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer min-h-[44px]"
              >
                <UserRound className="w-4 h-4" aria-hidden="true" />
                <span>Editar o cambiar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#DC2626] bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer min-h-[44px]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700">
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="tucorreo@ejemplo.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700">
                Nombre o canal (opcional)
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ej. Estudio Creativo"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
              />
            </div>

            {error && (
              <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors cursor-pointer min-h-[44px]"
            >
              {account ? 'Guardar correo' : 'Entrar con este correo'}
            </button>

            {recentEmails.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">Correos recientes en este equipo</p>
                <div className="space-y-1.5">
                  {recentEmails.map((item) => (
                    <div
                      key={item.email}
                      className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleQuickSelect(item)}
                        className="text-left min-w-0 flex-1 cursor-pointer hover:text-[#DC2626] transition-colors"
                      >
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {item.displayName}
                        </p>
                        <p className="font-mono text-[11px] text-slate-600 truncate">{item.email}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRecent(item.email)}
                        aria-label={`Quitar ${item.email}`}
                        className="text-slate-400 hover:text-[#DC2626] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
          Acceso local en este dispositivo: no se guardan contraseñas ni se envían correos de
          verificación externos. Tus pedidos, enlaces y proveedores permanecen guardados en tu
          navegador.
        </p>
      </div>
    </div>
  );
}
