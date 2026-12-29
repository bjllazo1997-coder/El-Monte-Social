import { AppView, AssistantId } from '../types';

export interface AssistantProfile {
  id: AssistantId;
  name: string;
  role: string;
  shortRole: string;
  voiceLabel: string;
  avatarUrl: string;
  summary: string;
  relatedView: AppView;
  relatedViewLabel: string;
  suggestedPrompts: string[];
}

export const AI_ASSISTANTS: AssistantProfile[] = [
  {
    id: 'winston',
    name: 'Winston',
    role: 'Guía de Catálogo, Precios y Plan Gratuito',
    shortRole: 'Catálogo y precios',
    voiceLabel: 'Voz cálida masculina',
    avatarUrl: '/src/assets/images/avatar_winston_1798501817027.jpg',
    summary:
      'Te explica las 16 redes sociales, los 7 servicios, el Plan Gratuito y los precios exactos de $1.99 a $16.99.',
    relatedView: 'catalogo',
    relatedViewLabel: 'Ir al catálogo',
    suggestedPrompts: [
      '¿Cómo funciona el Plan Gratuito?',
      '¿Qué precios exactos maneja El Monte Social?',
      '¿Qué servicios hay para YouTube y redes?',
    ],
  },
  {
    id: 'val',
    name: 'Val',
    role: 'Especialista en YouTube Studio, Google Studio y Proveedores',
    shortRole: 'Studio y proveedores',
    voiceLabel: 'Voz clara femenina',
    avatarUrl: '/src/assets/images/avatar_val_1798501818705.jpg',
    summary:
      'Te guía con campañas de YouTube Studio, Google Studio y los proveedores externos para cada red y servicio.',
    relatedView: 'proveedores',
    relatedViewLabel: 'Ver proveedores',
    suggestedPrompts: [
      '¿Cómo armo una campaña en YouTube Studio y Google Studio?',
      '¿Qué proveedores externos vienen incluidos?',
      '¿Cómo exporto mis proveedores en JSON?',
    ],
  },
  {
    id: 'sofi',
    name: 'Sofi',
    role: 'Experta en Reparador de Links y Audiencia sin Bots',
    shortRole: 'Links y sin bots',
    voiceLabel: 'Voz amable femenina',
    avatarUrl: '/src/assets/images/avatar_sofi_1798501817815.jpg',
    summary:
      'Te muestra cómo arreglar links rotos automáticamente y configurar audiencia orgánica real sin bots.',
    relatedView: 'links',
    relatedViewLabel: 'Abrir Mis Links',
    suggestedPrompts: [
      '¿Qué errores arregla el reparador de links?',
      '¿Cómo aseguran un enfoque sin bots?',
      '¿Cómo segmento idioma, región y temática?',
    ],
  },
  {
    id: 'josue',
    name: 'Josué',
    role: 'Asesor de Billetera, Débito, Correo y App Móvil',
    shortRole: 'Pagos y app móvil',
    voiceLabel: 'Voz práctica masculina',
    avatarUrl: '/src/assets/images/avatar_josue_1798501818959.jpg',
    summary:
      'Te ayuda con el bono diario de 250 Points, pagos simulados con débito, tu correo e instalación en el teléfono.',
    relatedView: 'billetera',
    relatedViewLabel: 'Ir a Billetera',
    suggestedPrompts: [
      '¿Cómo instalo El Monte Social en mi teléfono?',
      '¿Cómo funciona el pago con tarjeta de débito?',
      '¿Cómo conecto mi correo electrónico para entrar?',
    ],
  },
];

export const AI_ASSISTANT_MAP: Record<AssistantId, AssistantProfile> = AI_ASSISTANTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AssistantId, AssistantProfile>,
);

export const ROUNDTABLE_PROMPTS = [
  'Expliquen entre los 4 cómo funciona El Monte Social paso a paso.',
  '¿Cómo empiezo gratis y luego paso a una campaña en YouTube Studio?',
  '¿Qué necesito revisar antes de hacer mi primer pedido sin bots?',
];
