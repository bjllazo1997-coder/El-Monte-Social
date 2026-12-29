import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { ALL_SOCIAL_NETWORKS, formatDateShort, NETWORK_META } from '../data/catalog';
import { SavedSocialLink, SocialNetwork } from '../types';
import { diagnoseAndFixSocialLink, isSafeHttpUrl } from '../utils/socialLinks';
import { NetworkIcon } from './NetworkIcon';

interface LinksViewProps {
  savedLinks: SavedSocialLink[];
  onAddLink: (network: SocialNetwork, label: string, url: string) => void;
  onUpdateLink: (id: string, patch: { network?: SocialNetwork; label?: string; url?: string }) => void;
  onDeleteLink: (id: string) => void;
  onUseLinkInCatalog: (network: SocialNetwork) => void;
  onNotify: (msg: string) => void;
}

const NETWORKS = ALL_SOCIAL_NETWORKS;

export function LinksView({
  savedLinks,
  onAddLink,
  onUpdateLink,
  onDeleteLink,
  onUseLinkInCatalog,
  onNotify,
}: LinksViewProps) {
  const [rawInput, setRawInput] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState<SocialNetwork>('youtube');
  const [labelInput, setLabelInput] = useState('');
  const [filterNetwork, setFilterNetwork] = useState<'all' | SocialNetwork>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editNetwork, setEditNetwork] = useState<SocialNetwork>('youtube');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const diagnosis = useMemo(
    () => diagnoseAndFixSocialLink(rawInput, selectedNetwork),
    [rawInput, selectedNetwork],
  );

  const editDiagnosis = useMemo(
    () => diagnoseAndFixSocialLink(editUrl, editNetwork),
    [editUrl, editNetwork],
  );

  const filteredLinks = useMemo(() => {
    if (filterNetwork === 'all') return savedLinks;
    return savedLinks.filter((item) => item.network === filterNetwork);
  }, [savedLinks, filterNetwork]);

  const handleSaveFixed = (e: FormEvent) => {
    e.preventDefault();
    if (!rawInput.trim()) {
      onNotify('Pega primero un enlace o @usuario.');
      return;
    }
    if (!diagnosis.isValid) {
      onNotify('El enlace no tiene un formato válido.');
      return;
    }
    const targetNetwork = diagnosis.detectedNetwork ?? selectedNetwork;
    const finalUrl = diagnosis.fixedUrl;
    const finalLabel =
      labelInput.trim() || `${NETWORK_META[targetNetwork].label} guardado`;
    onAddLink(targetNetwork, finalLabel, finalUrl);
    setRawInput('');
    setLabelInput('');
    onNotify('Enlace reparado y guardado en Mis Links.');
  };

  const handleApplyFixToInput = () => {
    if (diagnosis.canAutoFix) {
      setRawInput(diagnosis.fixedUrl);
      if (diagnosis.detectedNetwork) setSelectedNetwork(diagnosis.detectedNetwork);
    }
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      onNotify('Enlace copiado al portapapeles.');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      onNotify('No se pudo copiar automáticamente.');
    }
  };

  const startEdit = (item: SavedSocialLink) => {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditUrl(item.url);
    setEditNetwork(item.network);
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (!editDiagnosis.isValid) {
      onNotify('Revisa el formato del enlace antes de guardar.');
      return;
    }
    onUpdateLink(editingId, {
      network: editDiagnosis.detectedNetwork ?? editNetwork,
      label: editLabel.trim() || `${NETWORK_META[editNetwork].label} guardado`,
      url: editDiagnosis.fixedUrl,
    });
    setEditingId(null);
    onNotify('Enlace actualizado correctamente.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 pb-16">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
          Mis Links y Reparador
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Corrige enlaces rotos, elimina parámetros de rastreo, convierte @usuarios o links cortos
          y guarda tus perfiles listos para usar en cualquier pedido.
        </p>
      </div>

      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Arreglar o agregar un enlace
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Soporta las 16 redes sociales (youtu.be, m.youtube.com, twitter.com, t.me, threads.net,
            discord.gg, open.spotify.com, kick.com, enlaces sin https://, parámetros ?si= y
            @usuarios).
          </p>
        </div>

        <form onSubmit={handleSaveFixed} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor="repair-network" className="block text-xs font-medium text-slate-700">
                Red social
              </label>
              <select
                id="repair-network"
                value={selectedNetwork}
                onChange={(e) => setSelectedNetwork(e.target.value as SocialNetwork)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
              >
                {NETWORKS.map((net) => (
                  <option key={net} value={net}>
                    {NETWORK_META[net].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="repair-label" className="block text-xs font-medium text-slate-700">
                Nombre o alias (opcional)
              </label>
              <input
                id="repair-label"
                type="text"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Ej. Video lanzamiento, Canal secundario"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="repair-url" className="block text-xs font-medium text-slate-700">
                Enlace o @usuario
              </label>
              <input
                id="repair-url"
                type="text"
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="youtu.be/abc123?si=xyz o @tucanal"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
              />
            </div>
          </div>

          {rawInput.trim() && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-xs font-semibold ${
                    !diagnosis.isValid
                      ? 'text-[#DC2626]'
                      : diagnosis.networkMismatch
                        ? 'text-[#B45309]'
                        : 'text-[#15803D]'
                  }`}
                >
                  {!diagnosis.isValid
                    ? 'Enlace con error de formato'
                    : diagnosis.networkMismatch
                      ? `Red detectada: ${NETWORK_META[diagnosis.detectedNetwork!].label} (distinta a ${NETWORK_META[selectedNetwork].label})`
                      : diagnosis.canAutoFix
                        ? 'Se encontraron mejoras automáticas'
                        : 'Enlace limpio y listo para usar'}
                </p>

                {diagnosis.canAutoFix && (
                  <button
                    type="button"
                    onClick={handleApplyFixToInput}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Aplicar corrección</span>
                  </button>
                )}
              </div>

              {diagnosis.isValid && (
                <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                  <code className="font-mono text-xs text-slate-800 truncate">
                    {diagnosis.fixedUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('preview', diagnosis.fixedUrl)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                  >
                    {copiedId === 'preview' ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copiar</span>
                  </button>
                </div>
              )}

              {(diagnosis.issues.length > 0 || diagnosis.changes.length > 0) && (
                <ul className="text-xs text-slate-600 space-y-1">
                  {diagnosis.changes.map((chg) => (
                    <li key={chg}>· {chg}</li>
                  ))}
                  {!diagnosis.canAutoFix &&
                    diagnosis.issues.map((iss) => <li key={iss}>· {iss}</li>)}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors cursor-pointer min-h-[44px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Reparar y guardar enlace</span>
            </button>

            {rawInput && (
              <button
                type="button"
                onClick={() => setRawInput('')}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[44px]"
              >
                Limpiar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Enlaces guardados ({filteredLinks.length})
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilterNetwork('all')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${
                filterNetwork === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Todas
            </button>
            {NETWORKS.map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setFilterNetwork(net)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${
                  filterNetwork === net
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <NetworkIcon network={net} className="w-3.5 h-3.5" />
                <span>{NETWORK_META[net].label}</span>
              </button>
            ))}
          </div>
        </div>

        {filteredLinks.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-semibold text-slate-900">
              No hay enlaces guardados en esta red
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Usa el reparador de arriba para agregar tu primer canal o publicación.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl divide-y divide-slate-100">
            {filteredLinks.map((item) => {
              const isEditing = editingId === item.id;
              const health = diagnoseAndFixSocialLink(item.url, item.network);
              const safeHref = isSafeHttpUrl(item.url) ? item.url : null;

              if (isEditing) {
                return (
                  <div key={item.id} className="p-5 space-y-4 bg-slate-50/70">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <select
                        value={editNetwork}
                        onChange={(e) => setEditNetwork(e.target.value as SocialNetwork)}
                        aria-label="Editar red social"
                        className="md:col-span-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg min-h-[42px]"
                      >
                        {NETWORKS.map((net) => (
                          <option key={net} value={net}>
                            {NETWORK_META[net].label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        aria-label="Editar nombre"
                        placeholder="Alias del enlace"
                        className="md:col-span-3 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg min-h-[42px]"
                      />
                      <input
                        type="text"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        aria-label="Editar URL"
                        placeholder="https://..."
                        className="md:col-span-7 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg min-h-[42px]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={
                            !editDiagnosis.isValid
                              ? 'text-[#DC2626] font-medium'
                              : editDiagnosis.canAutoFix
                                ? 'text-[#B45309] font-medium'
                                : 'text-[#15803D] font-medium'
                          }
                        >
                          {!editDiagnosis.isValid
                            ? 'Formato inválido'
                            : editDiagnosis.canAutoFix
                              ? 'Corrección automática disponible'
                              : 'Enlace válido'}
                        </span>
                        {editDiagnosis.canAutoFix && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditUrl(editDiagnosis.fixedUrl);
                              if (editDiagnosis.detectedNetwork) {
                                setEditNetwork(editDiagnosis.detectedNetwork);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-slate-900 underline underline-offset-2 hover:text-[#DC2626] cursor-pointer"
                          >
                            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Auto-arreglar</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer min-h-[38px]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-[#15803D] cursor-pointer min-h-[38px]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Guardar cambios</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <NetworkIcon network={item.network} className="w-3.5 h-3.5" />
                        {NETWORK_META[item.network].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Actualizado {formatDateShort(item.updatedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          !health.isValid
                            ? 'text-[#DC2626] font-medium'
                            : health.canAutoFix
                              ? 'text-[#B45309] font-medium'
                              : 'text-[#15803D] font-medium'
                        }
                      >
                        {!health.isValid
                          ? 'Revisar formato'
                          : health.canAutoFix
                            ? 'Mejorar URL'
                            : 'Válido'}
                      </span>
                    </div>

                    <p className="font-display text-base font-semibold text-slate-900">
                      {item.label}
                    </p>
                    <p className="font-mono text-xs text-slate-600 truncate">{item.url}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {health.canAutoFix && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateLink(item.id, {
                            url: health.fixedUrl,
                            network: health.detectedNetwork ?? item.network,
                          });
                          onNotify(`Enlace de ${item.label} reparado.`);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#B45309] bg-amber-50 rounded-lg hover:bg-amber-100 cursor-pointer min-h-[38px]"
                      >
                        <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Arreglar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.url)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[38px]"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar</span>
                    </button>

                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 min-h-[38px]"
                        title="Abrir enlace en pestaña nueva"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[38px]"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUseLinkInCatalog(item.network)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] cursor-pointer min-h-[38px]"
                    >
                      <span>Pedir</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteLink(item.id)}
                      aria-label={`Eliminar ${item.label}`}
                      className="inline-flex items-center justify-center w-9 h-9 text-slate-400 hover:text-[#DC2626] hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
