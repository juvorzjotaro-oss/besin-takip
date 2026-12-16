import React, { useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Target,
  Upload,
  X,
} from 'lucide-react';
import { formatDateTR, getTodayKey } from '../utils/dateUtils';
import { exportBackupJSON, importBackupJSON, listSavedDateKeys } from '../utils/storage';
import { fetchAvailableModels, PROVIDER_MODELS } from '../services/geminiService';

const PROVIDER_META = {
  groq: {
    label: 'Groq (Ücretsiz & En Hızlı • Önerilen)',
    placeholder: 'gsk_...',
    keyUrl: 'https://console.groq.com/keys',
    keyLinkText: 'console.groq.com/keys (Ücretsiz anahtar al)',
  },
  openrouter: {
    label: 'OpenRouter (Ücretsiz Yedek Modeller)',
    placeholder: 'sk-or-v1-...',
    keyUrl: 'https://openrouter.ai/keys',
    keyLinkText: 'openrouter.ai/keys (Ücretsiz anahtar al)',
  },
  gemini: {
    label: 'Google Gemini (AI Studio)',
    placeholder: 'AIzaSy...',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyLinkText: 'aistudio.google.com/apikey',
  },
};

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onSelectDate,
  onBackupRestored,
}) {
  const [form, setForm] = useState(settings);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupMessage, setBackupMessage] = useState(null);
  const [liveModels, setLiveModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelFetchError, setModelFetchError] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const savedDates = listSavedDateKeys();
  const activeProvider = form.provider || 'groq';
  const modelOptions =
    liveModels.length > 0
      ? liveModels
      : PROVIDER_MODELS[activeProvider] || PROVIDER_MODELS.groq;

  const handleFetchModels = async () => {
    setModelFetchError('');
    setLoadingModels(true);
    try {
      const list = await fetchAvailableModels(activeProvider, form.apiKey);
      setLiveModels(list);
      if (list.length > 0 && !list.some((m) => m.id === form.model)) {
        setForm((prev) => ({ ...prev, model: list[0].id }));
      }
    } catch (err) {
      setModelFetchError(err.message || 'Modeller alınamadı.');
    } finally {
      setLoadingModels(false);
    }
  };

  const handleGoalChange = (key, val) => {
    setForm((prev) => ({
      ...prev,
      goals: {
        ...prev.goals,
        [key]: Math.max(0, Number(val) || 0),
      },
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 600);
  };

  const handleExport = () => {
    const json = exportBackupJSON(false);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `besintakip-yedek-${formatDateTR(getTodayKey()).replace(/\./g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ type: 'success', text: 'JSON yedeği indirildi (API anahtarı güvenlik için hariç tutuldu).' });
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = importBackupJSON(String(reader.result || ''));
        setBackupMessage({
          type: 'success',
          text: `Yedek başarıyla geri yüklendi (${res.dayCount} gün).`,
        });
        onBackupRestored();
      } catch (err) {
        setBackupMessage({
          type: 'error',
          text: err.message || 'Yedek dosyası okunamadı.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
        {/* Başlık */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Ayarlar, Hedefler ve Yedekleme
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* AI Sağlayıcı ve API Anahtarı */}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
              <KeyRound className="h-4 w-4" />
              <span>Yapay Zeka Sağlayıcısı</span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sağlayıcı
              </label>
              <select
                value={form.provider || 'groq'}
                onChange={(e) => {
                  const nextProvider = e.target.value;
                  const firstModel = PROVIDER_MODELS[nextProvider]?.[0]?.id || '';
                  setForm({ ...form, provider: nextProvider, model: firstModel });
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {Object.entries(PROVIDER_META).map(([id, meta]) => (
                  <option key={id} value={id}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  API Anahtarı (yalnızca bu cihazda saklanır)
                </label>
                <a
                  href={(PROVIDER_META[form.provider || 'groq'] || PROVIDER_META.groq).keyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Anahtar al ↗
                </a>
              </div>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder={
                    (PROVIDER_META[form.provider || 'groq'] || PROVIDER_META.groq).placeholder
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Anahtarı göster/gizle"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Model
                </label>
                {activeProvider !== 'gemini' && (
                  <button
                    type="button"
                    onClick={handleFetchModels}
                    disabled={loadingModels || !form.apiKey?.trim()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline disabled:opacity-50 dark:text-emerald-400"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingModels ? 'animate-spin' : ''}`} />
                    <span>{loadingModels ? 'Yükleniyor...' : 'Hesabıma açık modelleri getir'}</span>
                  </button>
                )}
              </div>
              <select
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {modelOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              {modelFetchError && (
                <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {modelFetchError}
                </p>
              )}
            </div>
          </div>

          {/* Günlük Hedefler */}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
              <Target className="h-4 w-4" />
              <span>Günlük Hedefler</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'calories', label: 'Kalori (kcal)' },
                { key: 'protein', label: 'Protein (g)' },
                { key: 'carbs', label: 'Karbonhidrat (g)' },
                { key: 'fat', label: 'Yağ (g)' },
                { key: 'fiber', label: 'Lif (g)' },
              ].map((field) => (
                <div key={field.key} className={field.key === 'calories' ? 'col-span-2' : ''}>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.goals[field.key]}
                    onChange={(e) => handleGoalChange(field.key, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Kaydet */}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                <span>Kaydedildi</span>
              </>
            ) : (
              <span>Ayarları Kaydet</span>
            )}
          </button>
        </form>

        {/* JSON Yedekleme ve Geri Yükleme */}
        <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            JSON Yedekleme &amp; Geri Yükleme
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              <span>Dışa Aktar (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4" />
              <span>Geri Yükle (JSON)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
          </div>

          {backupMessage && (
            <p
              className={`text-xs ${
                backupMessage.type === 'error'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {backupMessage.text}
            </p>
          )}
        </div>

        {/* Kayıtlı Günler */}
        {savedDates.length > 0 && (
          <div className="mt-5 space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              <CalendarDays className="h-4 w-4" />
              <span>Kayıtlı Günler ({savedDates.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {savedDates.map((dk) => (
                <button
                  key={dk}
                  type="button"
                  onClick={() => {
                    onSelectDate(dk);
                    onClose();
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                >
                  {formatDateTR(dk)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
