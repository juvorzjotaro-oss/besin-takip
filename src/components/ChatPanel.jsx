import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Camera,
  KeyRound,
  Loader2,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { formatDateTR } from '../utils/dateUtils';
import { compressImageFile } from '../utils/imageUtils';

const QUICK_PROMPTS = [
  'Kesin gramaj bilmiyorum, standart porsiyon / ortalama hesap yap.',
  'Bugünkü toplam tüketimimi değerlendir, eksik kalan makro veya mikro besin var mı?',
];

export default function ChatPanel({
  dateKey,
  messages,
  isLoading,
  error,
  hasApiKey,
  onSendMessage,
  onClearChat,
  onOpenSettings,
}) {
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageMimeType, setImageMimeType] = useState(null);
  const [imageError, setImageError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const attachImageFile = async (file) => {
    if (!file) return;
    setImageError('');
    try {
      const { preview, base64, mimeType } = await compressImageFile(file);
      setImagePreview(preview);
      setImageBase64(base64);
      setImageMimeType(mimeType);
    } catch (err) {
      setImageError(err?.message || 'Fotoğraf yüklenemedi, lütfen tekrar deneyin.');
    }
  };

  // Bilgisayarda herhangi bir yerdeyken Ctrl+V ile ekran görüntüsü / fotoğraf yapıştırma
  useEffect(() => {
    const handleGlobalPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            attachImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) attachImageFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) attachImageFile(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLoading) return;
    if (!text.trim() && !imageBase64) return;

    onSendMessage({
      text: text.trim(),
      imageBase64,
      imageMimeType,
      imagePreview,
    });

    setText('');
    clearImage();
  };

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex h-full flex-col bg-white transition dark:bg-slate-900 md:h-auto md:rounded-2xl md:border md:shadow-sm ${
        isDragging
          ? 'md:border-emerald-500 md:ring-2 md:ring-emerald-500/30'
          : 'md:border-slate-200 md:dark:border-slate-800'
      }`}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-emerald-600/15 backdrop-blur-[1px]">
          <div className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg">
            Yemek fotoğrafını buraya bırakın
          </div>
        </div>
      )}
      {/* Başlık */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Besin Asistanı ({formatDateTR(dateKey)})
          </h2>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
            title="Sadece bu günün sohbet geçmişini temizle (besin kayıtları korunur)"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Sohbeti Temizle</span>
          </button>
        )}
      </div>

      {/* API Anahtarı Uyarısı */}
      {!hasApiKey && (
        <div className="m-3 flex flex-col items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Yapay zeka destekli besin ve fotoğraf analizi için Ayarlar&apos;dan ücretsiz{' '}
              <strong>Groq API anahtarınızı</strong> (veya OpenRouter / Gemini) girin.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white transition hover:bg-amber-700"
          >
            Ayarları Aç
          </button>
        </div>
      )}

      {/* Mesaj Listesi */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5 md:max-h-[480px] md:min-h-[260px] md:p-4">
        {messages.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {formatDateTR(dateKey)} günü için ne yediniz?
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Örnek: &ldquo;150 g ızgara tavuk göğsü ve 100 g haşlanmış pirinç yedim&rdquo; veya
              yemeğinizin fotoğrafını yükleyin. Her gün kendi içinde izole saklanır.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    isUser
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-emerald-400'
                  }`}
                >
                  {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                    isUser
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-800 dark:bg-slate-800/90 dark:text-slate-100'
                  }`}
                >
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Yüklenen yemek"
                      className="mb-2 max-h-48 rounded-xl object-cover"
                    />
                  )}
                  <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
            <span>TürKomp &amp; BLS 4.0 verileriyle analiz ediliyor...</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Hızlı Öneriler */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 dark:border-slate-800">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setText((prev) => (prev ? `${prev} ${q}` : q))}
            className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Yüklenen Fotoğraf Önizleme */}
      {imageError && (
        <div className="border-t border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {imageError}
        </div>
      )}

      {imagePreview && (
        <div className="flex items-center gap-3 border-t border-slate-100 bg-emerald-50/60 px-3 py-2 dark:border-slate-800 dark:bg-emerald-950/30">
          <div className="relative shrink-0">
            <img
              src={imagePreview}
              alt="Önizleme"
              className="h-16 w-16 rounded-xl border border-emerald-300 object-cover shadow-sm dark:border-emerald-700"
            />
            <button
              type="button"
              onClick={clearImage}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white shadow hover:bg-rose-600"
              aria-label="Fotoğrafı kaldır"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              Fotoğraf eklendi
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              İstersen not ekle veya direkt gönder butonuna bas.
            </p>
          </div>
        </div>
      )}

      {/* Mesaj Giriş Alanı */}
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-emerald-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-emerald-400"
          aria-label="Yemek fotoğrafı yükle"
          title="Yemek fotoğrafı yükle"
        >
          <Camera className="h-4 w-4" />
        </button>

        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Besin yazın veya Ctrl+V ile fotoğraf yapıştırın..."
          disabled={isLoading}
          className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 sm:min-h-[40px] sm:py-2 sm:text-sm"
        />

        <button
          type="submit"
          disabled={isLoading || (!text.trim() && !imageBase64)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Gönder"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </section>
  );
}
