import { CreditCard, Lock, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatUsd } from '../data/catalog';
import {
  buildMaskedCard,
  detectDebitBrand,
  formatCardNumber,
  formatCvv,
  formatExpiry,
  formatMaskedCardLabel,
  MaskedDebitCard,
  onlyDigits,
  validateDebitCard,
} from '../utils/debitCard';

interface DebitCardModalProps {
  isOpen: boolean;
  title: string;
  subtitle: string;
  amountUsd: number;
  savedCards: MaskedDebitCard[];
  onClose: () => void;
  onConfirm: (card: MaskedDebitCard, saveReference: boolean) => void;
}

export function DebitCardModal({
  isOpen,
  title,
  subtitle,
  amountUsd,
  savedCards,
  onClose,
  onConfirm,
}: DebitCardModalProps) {
  const [selectedSavedId, setSelectedSavedId] = useState<string>('new');
  const [holderName, setHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [saveRef, setSaveRef] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedSavedId(savedCards.length > 0 ? savedCards[0].id : 'new');
      setHolderName('');
      setCardNumber('');
      setExpiry('');
      setCvv('');
      setError('');
    }
  }, [isOpen, savedCards]);

  if (!isOpen) return null;

  const detectedBrand = detectDebitBrand(onlyDigits(cardNumber));

  const fillTestCard = () => {
    setSelectedSavedId('new');
    setHolderName('Usuario Demo El Monte Social');
    setCardNumber('4532 0151 1283 0366');
    setExpiry('12/29');
    setCvv('482');
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedSavedId !== 'new') {
      const existing = savedCards.find((c) => c.id === selectedSavedId);
      if (existing) {
        onConfirm(existing, false);
        return;
      }
    }

    const validationError = validateDebitCard({
      holderName,
      cardNumber,
      expiry,
      cvv,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    const masked = buildMaskedCard({
      holderName,
      cardNumber,
      expiry,
      cvv,
    });
    onConfirm(masked, saveRef);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debit-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-900">
            <CreditCard className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
            <h2 id="debit-modal-title" className="font-display text-lg font-semibold">
              Pago con tarjeta de débito
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pago con tarjeta"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
              <p className="text-sm font-medium text-slate-900 truncate">{subtitle}</p>
            </div>
            <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums shrink-0">
              {formatUsd(amountUsd)}
            </p>
          </div>

          {savedCards.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-700">
                Tarjetas de débito guardadas
              </span>
              <div className="space-y-1.5">
                {savedCards.map((card) => (
                  <label
                    key={card.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                      selectedSavedId === card.id
                        ? 'border-[#DC2626] bg-[#DC2626]/5'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="saved-debit-card"
                        checked={selectedSavedId === card.id}
                        onChange={() => {
                          setSelectedSavedId(card.id);
                          setError('');
                        }}
                        className="accent-[#DC2626]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-mono font-medium text-slate-900 tabular-nums">
                          {formatMaskedCardLabel(card.brand, card.last4)}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {card.holderName} · Vence {card.expiry}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}

                <label
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                    selectedSavedId === 'new'
                      ? 'border-[#DC2626] bg-[#DC2626]/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="saved-debit-card"
                    checked={selectedSavedId === 'new'}
                    onChange={() => {
                      setSelectedSavedId('new');
                      setError('');
                    }}
                    className="accent-[#DC2626]"
                  />
                  <span className="text-sm font-medium text-slate-900">
                    Usar otra tarjeta de débito
                  </span>
                </label>
              </div>
            </div>
          )}

          {selectedSavedId === 'new' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">Datos de la tarjeta</span>
                <button
                  type="button"
                  onClick={fillTestCard}
                  className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  Usar tarjeta de prueba
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="debit-holder" className="block text-xs text-slate-600">
                  Nombre en la tarjeta
                </label>
                <input
                  id="debit-holder"
                  type="text"
                  autoComplete="cc-name"
                  value={holderName}
                  onChange={(e) => {
                    setHolderName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nombre y apellido"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[42px]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="debit-number" className="block text-xs text-slate-600">
                    Número de tarjeta de débito
                  </label>
                  {onlyDigits(cardNumber).length > 0 && (
                    <span className="text-[11px] font-medium text-slate-600">{detectedBrand}</span>
                  )}
                </div>
                <input
                  id="debit-number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumber(e.target.value));
                    if (error) setError('');
                  }}
                  placeholder="0000 0000 0000 0000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[42px] tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="debit-expiry" className="block text-xs text-slate-600">
                    Vencimiento
                  </label>
                  <input
                    id="debit-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={expiry}
                    onChange={(e) => {
                      setExpiry(formatExpiry(e.target.value));
                      if (error) setError('');
                    }}
                    placeholder="MM/AA"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[42px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="debit-cvv" className="block text-xs text-slate-600">
                    CVV
                  </label>
                  <input
                    id="debit-cvv"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    value={cvv}
                    onChange={(e) => {
                      setCvv(formatCvv(e.target.value));
                      if (error) setError('');
                    }}
                    placeholder="123"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[42px] tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveRef}
                  onChange={(e) => setSaveRef(e.target.checked)}
                  className="accent-[#DC2626]"
                />
                <span>Recordar solo los últimos 4 dígitos para próximos pedidos</span>
              </label>
            </div>
          )}

          {error && (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors cursor-pointer min-h-[44px]"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums">Pagar {formatUsd(amountUsd)} con débito</span>
            </button>
            <p className="text-[11px] text-slate-500 leading-relaxed text-center">
              Simulación local de tarjeta de débito. No se realizan cobros reales ni se almacena el
              número completo ni el CVV.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
