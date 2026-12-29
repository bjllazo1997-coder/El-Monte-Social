import {
  ArrowRight,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AI_ASSISTANT_MAP,
  AI_ASSISTANTS,
  ROUNDTABLE_PROMPTS,
} from '../data/assistants';
import { AppView, AssistantId } from '../types';

interface AssistantsViewProps {
  initialAssistantId?: AssistantId;
  onNavigate: (view: AppView) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  assistantId?: AssistantId;
  text: string;
  createdAt: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AssistantsView({
  initialAssistantId = 'winston',
  onNavigate,
}: AssistantsViewProps) {
  const [selectedId, setSelectedId] = useState<AssistantId>(initialAssistantId);
  const [mode, setMode] = useState<'single' | 'roundtable'>('single');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAssistantId, setLoadingAssistantId] = useState<AssistantId | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [speakingAssistantId, setSpeakingAssistantId] = useState<AssistantId | null>(null);
  const [synthesizingId, setSynthesizingId] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const stopSequenceRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeAssistant = AI_ASSISTANT_MAP[selectedId];

  useEffect(() => {
    setSelectedId(initialAssistantId);
  }, [initialAssistantId]);

  const stopAudio = useCallback(() => {
    stopSequenceRef.current = true;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    setSpeakingMessageId(null);
    setSpeakingAssistantId(null);
    setSynthesizingId(null);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
      audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      audioCacheRef.current.clear();
    };
  }, [stopAudio]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const base64ToObjectUrl = (base64: string, mimeType: string): string => {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  };

  const playMessageAudio = useCallback(
    async (message: ChatMessage, options?: { waitForEnd?: boolean }): Promise<void> => {
      if (!message.assistantId) return;
      const assistantId = message.assistantId;

      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
        activeAudioRef.current = null;
      }

      if (speakingMessageId === message.id && !options?.waitForEnd) {
        setSpeakingMessageId(null);
        setSpeakingAssistantId(null);
        return;
      }

      setErrorText(null);
      let objectUrl = audioCacheRef.current.get(message.id);

      if (!objectUrl) {
        setSynthesizingId(message.id);
        try {
          const response = await fetch('/api/assistants/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              assistantId,
              text: message.text,
            }),
          });
          const data = await response.json();
          if (!response.ok || !data?.audioBase64) {
            throw new Error(data?.error || 'No se pudo generar la voz del guía.');
          }
          objectUrl = base64ToObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
          audioCacheRef.current.set(message.id, objectUrl);
        } catch (err) {
          setSynthesizingId(null);
          setSpeakingMessageId(null);
          setSpeakingAssistantId(null);
          setErrorText(
            err instanceof Error
              ? err.message
              : 'No se pudo reproducir el audio de voz en este momento.',
          );
          return;
        } finally {
          setSynthesizingId(null);
        }
      }

      if (stopSequenceRef.current && options?.waitForEnd) {
        return;
      }

      await new Promise<void>((resolve) => {
        const audio = new Audio(objectUrl);
        activeAudioRef.current = audio;
        setSpeakingMessageId(message.id);
        setSpeakingAssistantId(assistantId);

        const cleanup = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          setSpeakingMessageId((curr) => (curr === message.id ? null : curr));
          setSpeakingAssistantId((curr) => (curr === assistantId ? null : curr));
          resolve();
        };

        audio.onended = cleanup;
        audio.onerror = () => {
          setErrorText('El navegador no pudo reproducir el audio generado.');
          cleanup();
        };

        audio.play().catch(() => {
          setErrorText(
            'El navegador bloqueó la reproducción automática. Pulsa "Escuchar" en el mensaje para reproducirlo.',
          );
          cleanup();
        });
      });
    },
    [speakingMessageId],
  );

  const callAssistantChat = async (
    assistantId: AssistantId,
    payload: {
      message?: string;
      mode: 'single' | 'intro' | 'roundtable';
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    },
  ): Promise<string> => {
    const response = await fetch('/api/assistants/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assistantId,
        ...payload,
      }),
    });
    const data = await response.json();
    if (!response.ok || !data?.reply) {
      throw new Error(data?.error || 'No se pudo conectar con la inteligencia artificial.');
    }
    return String(data.reply);
  };

  const handlePlayIntro = async (assistantId: AssistantId) => {
    stopAudio();
    stopSequenceRef.current = false;
    setSelectedId(assistantId);
    setMode('single');
    setErrorText(null);
    setIsLoading(true);
    setLoadingAssistantId(assistantId);

    try {
      const reply = await callAssistantChat(assistantId, { mode: 'intro' });
      const msg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        assistantId,
        text: reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, msg]);
      setIsLoading(false);
      setLoadingAssistantId(null);

      if (autoSpeak && !stopSequenceRef.current) {
        await playMessageAudio(msg, { waitForEnd: true });
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Error al consultar la IA.');
    } finally {
      setIsLoading(false);
      setLoadingAssistantId(null);
    }
  };

  const handleRunSequence = async (
    sequenceMode: 'intro' | 'roundtable',
    questionText?: string,
  ) => {
    stopAudio();
    stopSequenceRef.current = false;
    setMode('roundtable');
    setErrorText(null);

    if (sequenceMode === 'roundtable' && questionText) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId('usr'),
          role: 'user',
          text: questionText,
          createdAt: new Date().toISOString(),
        },
      ]);
    }

    setIsLoading(true);
    for (const profile of AI_ASSISTANTS) {
      if (stopSequenceRef.current) break;
      setSelectedId(profile.id);
      setLoadingAssistantId(profile.id);

      try {
        const reply = await callAssistantChat(profile.id, {
          mode: sequenceMode === 'intro' ? 'intro' : 'roundtable',
          message: questionText,
        });
        if (stopSequenceRef.current) break;

        const assistantMsg: ChatMessage = {
          id: makeId('msg'),
          role: 'assistant',
          assistantId: profile.id,
          text: reply,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setLoadingAssistantId(null);

        if (autoSpeak && !stopSequenceRef.current) {
          await playMessageAudio(assistantMsg, { waitForEnd: true });
        }
      } catch (err) {
        setErrorText(err instanceof Error ? err.message : 'Error al consultar la IA.');
        break;
      }
    }

    setIsLoading(false);
    setLoadingAssistantId(null);
  };

  const handleSendSingle = async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (!clean || isLoading) return;

    stopAudio();
    stopSequenceRef.current = false;
    setErrorText(null);
    setInputValue('');

    const userMsg: ChatMessage = {
      id: makeId('usr'),
      role: 'user',
      text: clean,
      createdAt: new Date().toISOString(),
    };

    const relevantHistory = messages
      .filter((m) => m.role === 'user' || m.assistantId === selectedId)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setLoadingAssistantId(selectedId);

    try {
      const reply = await callAssistantChat(selectedId, {
        mode: 'single',
        message: clean,
        history: relevantHistory,
      });

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        assistantId: selectedId,
        text: reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsLoading(false);
      setLoadingAssistantId(null);

      if (autoSpeak && !stopSequenceRef.current) {
        await playMessageAudio(assistantMsg, { waitForEnd: true });
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Error al consultar la IA.');
    } finally {
      setIsLoading(false);
      setLoadingAssistantId(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = inputValue.trim();
    if (!clean || isLoading) return;

    if (mode === 'roundtable') {
      setInputValue('');
      void handleRunSequence('roundtable', clean);
    } else {
      void handleSendSingle(clean);
    }
  };

  const handleClear = () => {
    stopAudio();
    audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
    audioCacheRef.current.clear();
    setMessages([]);
    setErrorText(null);
  };

  const isBusySpeaking = Boolean(speakingMessageId || synthesizingId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 pb-16">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#DC2626]">
            Asistentes con voz · Inteligencia artificial
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Habla con Winston, Val, Sofi y Josué
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Cuatro guías con voz propia que te explican cómo usar El Monte Social: catálogo y plan
            gratuito, campañas en YouTube Studio y Google Studio, reparador de links sin bots,
            pagos simulados y cómo instalar la app en tu teléfono.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isBusySpeaking || isLoading ? (
            <button
              type="button"
              onClick={stopAudio}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer min-h-[44px]"
            >
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Detener voz</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleRunSequence('intro')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors cursor-pointer min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Escuchar presentación de los 4</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (autoSpeak) stopAudio();
              setAutoSpeak((prev) => !prev);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer min-h-[44px] ${
              autoSpeak
                ? 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {autoSpeak ? (
              <Volume2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" aria-hidden="true" />
            )}
            <span>{autoSpeak ? 'Voz automática activa' : 'Solo texto'}</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {AI_ASSISTANTS.map((assistant) => {
          const isSelected = selectedId === assistant.id && mode === 'single';
          const isSpeaking = speakingAssistantId === assistant.id;
          const isThinking = loadingAssistantId === assistant.id && isLoading;

          return (
            <article
              key={assistant.id}
              className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-200 ${
                isSpeaking
                  ? 'border-[#DC2626] ring-1 ring-[#DC2626]/20'
                  : isSelected
                    ? 'border-slate-900'
                    : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedId(assistant.id);
                  setMode('single');
                }}
                className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  {!failedAvatars[assistant.id] ? (
                    <img
                      src={assistant.avatarUrl}
                      alt={`Retrato de ${assistant.name}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedAvatars((prev) => ({ ...prev, [assistant.id]: true }))
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                      <span className="font-display text-4xl font-semibold text-slate-700">
                        {assistant.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    {assistant.shortRole} ·{' '}
                    <span className={isSpeaking ? 'text-[#DC2626] font-semibold' : ''}>
                      {isSpeaking
                        ? 'Hablando ahora'
                        : isThinking
                          ? 'Pensando...'
                          : assistant.voiceLabel}
                    </span>
                  </p>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    {assistant.name}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{assistant.summary}</p>
                </div>
              </button>

              <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handlePlayIntro(assistant.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer disabled:opacity-60 min-h-[38px]"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Escuchar intro</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(assistant.relatedView)}
                  aria-label={assistant.relatedViewLabel}
                  title={assistant.relatedViewLabel}
                  className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer min-h-[38px]"
                >
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                mode === 'single'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hablar con {activeAssistant.name}
            </button>
            <button
              type="button"
              onClick={() => setMode('roundtable')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                mode === 'roundtable'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mesa redonda (los 4)
            </button>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[36px]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpiar conversación</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(mode === 'roundtable' ? ROUNDTABLE_PROMPTS : activeAssistant.suggestedPrompts).map(
              (prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (mode === 'roundtable') {
                      void handleRunSequence('roundtable', prompt);
                    } else {
                      void handleSendSingle(prompt);
                    }
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer disabled:opacity-50 text-left min-h-[38px]"
                >
                  {prompt}
                </button>
              ),
            )}
          </div>

          {errorText && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-[#DC2626]">
              {errorText}
            </div>
          )}

          <div className="min-h-[260px] max-h-[520px] overflow-y-auto space-y-4 pr-1">
            {messages.length === 0 && !isLoading ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-center px-6 space-y-2">
                <Mic className="w-7 h-7 text-slate-400" aria-hidden="true" />
                <p className="font-display text-lg font-semibold text-slate-900">
                  Elige una pregunta o escucha la presentación
                </p>
                <p className="text-sm text-slate-600 max-w-md">
                  Puedes tocar <span className="font-medium text-slate-900">Escuchar intro</span> en
                  Winston, Val, Sofi o Josué, o escribir abajo cualquier duda sobre la aplicación.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-xl bg-slate-900 text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const profile = msg.assistantId ? AI_ASSISTANT_MAP[msg.assistantId] : activeAssistant;
                const isMsgSpeaking = speakingMessageId === msg.id;
                const isMsgSynthesizing = synthesizingId === msg.id;

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    {!failedAvatars[profile.id] ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAvatars((prev) => ({ ...prev, [profile.id]: true }))
                        }
                        className="w-10 h-10 rounded-full object-cover object-top border border-slate-200 shrink-0 mt-0.5"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-sm font-semibold text-slate-700 shrink-0 mt-0.5">
                        {profile.name.charAt(0)}
                      </div>
                    )}

                    <div className="flex-1 max-w-2xl bg-slate-50 border border-slate-200/80 rounded-2xl rounded-tl-sm p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-slate-500">
                          <span className="font-semibold text-slate-900">{profile.name}</span> ·{' '}
                          {profile.shortRole}
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            stopSequenceRef.current = false;
                            void playMessageAudio(msg);
                          }}
                          disabled={isMsgSynthesizing}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[32px] ${
                            isMsgSpeaking
                              ? 'bg-[#DC2626] text-white'
                              : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          {isMsgSynthesizing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              <span>Generando voz</span>
                            </>
                          ) : isMsgSpeaking ? (
                            <>
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>Pausar</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Escuchar</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && loadingAssistantId && (
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0 animate-pulse" />
                <div className="flex-1 max-w-md bg-slate-50 border border-slate-200/80 rounded-2xl rounded-tl-sm p-4 space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    {AI_ASSISTANT_MAP[loadingAssistantId].name} está preparando su explicación...
                  </p>
                  <div className="h-3 bg-slate-200 rounded w-5/6 animate-pulse" />
                  <div className="h-3 bg-slate-200 rounded w-3/5 animate-pulse" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="assistant-question" className="sr-only">
              Escribe tu pregunta para los guías IA
            </label>
            <input
              id="assistant-question"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              maxLength={800}
              disabled={isLoading}
              placeholder={
                mode === 'roundtable'
                  ? 'Pregúntale a Winston, Val, Sofi y Josué al mismo tiempo...'
                  : `Pregúntale a ${activeAssistant.name} cómo funciona El Monte Social...`
              }
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px] disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 min-h-[44px]"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{mode === 'roundtable' ? 'Preguntar a los 4' : 'Enviar'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
