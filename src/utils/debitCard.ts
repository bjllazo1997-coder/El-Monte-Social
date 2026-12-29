export type DebitCardBrand = 'Visa' | 'Mastercard' | 'Débito';

export interface DebitCardFormValues {
  holderName: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export interface MaskedDebitCard {
  id: string;
  brand: DebitCardBrand;
  last4: string;
  holderName: string;
  expiry: string;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function detectDebitBrand(rawDigits: string): DebitCardBrand {
  if (rawDigits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(rawDigits)) return 'Mastercard';
  return 'Débito';
}

export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function formatExpiry(value: string): string {
  const digits = onlyDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function formatCvv(value: string): string {
  return onlyDigits(value).slice(0, 4);
}

export function validateDebitCard(values: DebitCardFormValues): string | null {
  const name = values.holderName.trim();
  const digits = onlyDigits(values.cardNumber);
  const expDigits = onlyDigits(values.expiry);
  const cvvDigits = onlyDigits(values.cvv);

  if (name.length < 3) {
    return 'Ingresa el nombre completo del titular de la tarjeta.';
  }
  if (digits.length < 15 || digits.length > 16) {
    return 'El número de tarjeta de débito debe tener 16 dígitos.';
  }
  if (expDigits.length !== 4) {
    return 'Ingresa la fecha de vencimiento en formato MM/AA.';
  }
  const month = parseInt(expDigits.slice(0, 2), 10);
  const year = 2000 + parseInt(expDigits.slice(2, 4), 10);
  if (Number.isNaN(month) || month < 1 || month > 12) {
    return 'El mes de vencimiento debe estar entre 01 y 12.';
  }
  const now = new Date();
  const expEnd = new Date(year, month, 0, 23, 59, 59);
  if (expEnd < now) {
    return 'La tarjeta indicada está vencida.';
  }
  if (cvvDigits.length < 3 || cvvDigits.length > 4) {
    return 'Ingresa un código de seguridad (CVV) válido de 3 o 4 dígitos.';
  }
  return null;
}

export function buildMaskedCard(values: DebitCardFormValues): MaskedDebitCard {
  const digits = onlyDigits(values.cardNumber);
  return {
    id: `card-${Date.now()}-${digits.slice(-4)}`,
    brand: detectDebitBrand(digits),
    last4: digits.slice(-4),
    holderName: values.holderName.trim(),
    expiry: formatExpiry(values.expiry),
  };
}

export function formatMaskedCardLabel(brand: DebitCardBrand, last4: string): string {
  return `${brand} •••• ${last4}`;
}
