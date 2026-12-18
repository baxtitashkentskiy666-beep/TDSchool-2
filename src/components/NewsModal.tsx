import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { NewsArticle } from '../types/school';
import { SafeImage } from './SafeImage';

interface NewsModalProps {
  article: NewsArticle | null;
  onClose: () => void;
}

export function formatRuDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export const NewsModal: React.FC<NewsModalProps> = ({ article, onClose }) => {
  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E3D]/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xl my-auto animate-tds-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video w-full bg-slate-100">
          <SafeImage
            src={article.imageUrl}
            alt={article.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/95 text-[#0B1E3D] flex items-center justify-center hover:bg-white shadow-md transition-colors cursor-pointer"
            aria-label="Закрыть статью"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-[#0284C7] font-semibold">{article.category}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.date} className="font-mono-num">
              {formatRuDate(article.date)}
            </time>
          </div>

          <h2
            id="news-modal-title"
            className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D] leading-snug"
            style={{ textWrap: 'balance' }}
          >
            {article.title}
          </h2>

          <p className="text-base font-medium text-slate-700 leading-relaxed border-b border-slate-100 pb-4">
            {article.summary}
          </p>

          <div className="space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
            {article.content.split('\n').map((paragraph, idx) =>
              paragraph.trim() ? <p key={idx}>{paragraph}</p> : null
            )}
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] transition-colors cursor-pointer"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
