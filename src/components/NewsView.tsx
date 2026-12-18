import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { NewsArticle, NewsCategory, SchoolDatabase } from '../types/school';
import { SafeImage } from './SafeImage';
import { formatRuDate } from './NewsModal';

interface NewsViewProps {
  data: SchoolDatabase;
  onSelectNews: (article: NewsArticle) => void;
}

const CATEGORY_TABS: Array<'Все' | NewsCategory> = [
  'Все',
  'События',
  'Праздники',
  'Олимпиады',
  'Спорт',
  'Экскурсии',
  'Объявления',
];

export const NewsView: React.FC<NewsViewProps> = ({ data, onSelectNews }) => {
  const [selectedCategory, setSelectedCategory] = useState<'Все' | NewsCategory>('Все');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.news.filter((item) => {
      const matchesCat = selectedCategory === 'Все' || item.category === selectedCategory;
      const matchesSearch =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [data.news, searchQuery, selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 animate-tds-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
            Жизнь кампуса TDS
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E3D] tracking-tight">
            Новости школы
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Школьные события, праздники, результаты олимпиад, спортивные турниры, экскурсии и официальные объявления.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по новостям..."
            aria-label="Поиск по новостям"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1E3D] placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Категории новостей"
        className="flex flex-wrap gap-2"
      >
        {CATEGORY_TABS.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-[#0B1E3D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* News Grid */}
      {filteredNews.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-[#0B1E3D]">
            По вашему запросу новостей не найдено
          </p>
          <p className="text-sm text-slate-500">
            Попробуйте выбрать другую категорию или очистить строку поиска.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNews.map((article) => (
            <article
              key={article.id}
              className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectNews(article)}
                className="text-left flex flex-col h-full cursor-pointer"
              >
                <div className="aspect-4/3 w-full bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={article.imageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>

                <div className="p-6 flex flex-col justify-between flex-1 space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0284C7]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={article.date} className="font-mono-num">
                        {formatRuDate(article.date)}
                      </time>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#0B1E3D] group-hover:text-[#0284C7] transition-colors leading-snug">
                      {article.title}
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] pt-2">
                    <span>Подробнее</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
