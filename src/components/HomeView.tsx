import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Clock, Utensils } from 'lucide-react';
import type { NewsArticle, SchoolDatabase, WeekdayKey } from '../types/school';
import type { NavSection } from './Header';
import { SafeImage } from './SafeImage';
import { formatRuDate } from './NewsModal';

interface HomeViewProps {
  data: SchoolDatabase;
  onNavigate: (section: NavSection) => void;
  onSelectNews: (article: NewsArticle) => void;
}

const WEEKDAY_NAMES_RU: Record<number, string> = {
  0: 'Воскресенье',
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
};

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getCurrentWeekdayKey(): WeekdayKey {
  const d = new Date().getDay();
  if (d === 2) return 'tue';
  if (d === 3) return 'wed';
  if (d === 4) return 'thu';
  if (d === 5) return 'fri';
  return 'mon';
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  onNavigate,
  onSelectNews,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const formattedClock = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const todayLabel = `${WEEKDAY_NAMES_RU[now.getDay()] ?? 'Учебный день'}, ${new Intl.DateTimeFormat(
    'ru-RU',
    { day: 'numeric', month: 'long' }
  ).format(now)}`;

  const currentPhaseIndex = useMemo(() => {
    const milestones = data.dailyMilestones;
    for (let i = milestones.length - 1; i >= 0; i--) {
      if (currentMinutes >= toMinutes(milestones[i].time)) {
        return i;
      }
    }
    return -1;
  }, [currentMinutes, data.dailyMilestones]);

  const activePhaseText = useMemo(() => {
    if (currentMinutes < toMinutes('08:30')) {
      return 'Школа готовится к открытию · Завтрак в 08:30';
    }
    if (currentMinutes < toMinutes('09:00')) {
      return 'Утренний завтрак · Первый урок в 09:00';
    }
    if (currentMinutes < toMinutes('12:15')) {
      return 'Идут утренние уроки · Обед в 12:15';
    }
    if (currentMinutes < toMinutes('12:55')) {
      return 'Время обеда в школьной столовой';
    }
    if (currentMinutes < toMinutes('15:25')) {
      return 'Дневной учебный блок · Полдник в 15:25';
    }
    if (currentMinutes < toMinutes('15:45')) {
      return 'Время полдника';
    }
    if (currentMinutes < toMinutes('16:35')) {
      return 'Заключительный учебный блок · Завершение в 16:35';
    }
    return 'Учебный день завершён в 16:35';
  }, [currentMinutes]);

  const featuredNews = useMemo(() => {
    return data.news.find((n) => n.featured) || data.news[0] || null;
  }, [data.news]);

  const secondaryNews = useMemo(() => {
    return data.news.filter((n) => n.id !== featuredNews?.id).slice(0, 3);
  }, [data.news, featuredNews]);

  const sampleClass = data.classes[0];
  const sampleWeekdayKey = getCurrentWeekdayKey();
  const sampleLessons = sampleClass ? data.schedules[sampleClass.id]?.[sampleWeekdayKey] ?? [] : [];

  return (
    <div className="animate-tds-enter space-y-20">
      {/* 1. Hero Section */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
              <div className="space-y-5">
                <p className="text-xs sm:text-sm font-semibold text-[#0284C7] tracking-wide">
                  Официальный портал школы TDS · Полный учебный день 08:30 – 16:35
                </p>

                <h1
                  className="font-display font-extrabold text-[#0B1E3D] tracking-tight leading-[1.1]"
                  style={{
                    fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)',
                    textWrap: 'balance',
                  }}
                >
                  Добро пожаловать в школу TDS
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Современная академическая среда, где утренние занятия с 09:00 гармонично сочетаются со сбалансированным питанием, научными лабораториями и проектным развитием до 16:35.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Расписание уроков</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('meals')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-slate-300 text-[#0B1E3D] text-sm font-semibold hover:border-[#0284C7] hover:text-[#0284C7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Меню питания</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <SafeImage
                  src="/src/assets/images/tds_campus_hero_1797584582540.jpg"
                  alt="Главный кампус школы TDS"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Блок «Сегодня в школе» */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
              {todayLabel}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D] tracking-tight">
              Сегодня в школе
            </h2>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600">
            <Clock className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
            <span className="font-mono-num font-semibold text-[#0B1E3D]">{formattedClock}</span>
            <span aria-hidden="true">·</span>
            <span>{activePhaseText}</span>
          </div>
        </div>

        {/* 5 key school day milestones */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {data.dailyMilestones.map((milestone, idx) => {
            const isCurrent = idx === currentPhaseIndex;
            return (
              <div
                key={milestone.time}
                className={`rounded-xl p-5 border transition-colors ${
                  isCurrent
                    ? 'bg-[#0B1E3D] text-white border-[#0B1E3D]'
                    : 'bg-white text-[#0B1E3D] border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`font-mono-num text-xl font-bold ${
                      isCurrent ? 'text-sky-300' : 'text-[#0284C7]'
                    }`}
                  >
                    {milestone.time}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isCurrent ? 'text-sky-200' : 'text-slate-400'
                    }`}
                  >
                    {milestone.endTime ? `до ${milestone.endTime}` : 'Финиш дня'}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold mb-1.5">
                  {milestone.title}
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isCurrent ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  {milestone.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Today's quick summary strip: Meals & Sample Class */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Utensils className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                  Меню столовой на сегодня
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('meals')}
                className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Подробное меню →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.meals.map((meal) => (
                <div
                  key={meal.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0284C7]">{meal.typeLabel}</span>
                    <span className="font-mono-num text-slate-500">{meal.time}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B1E3D] leading-snug">
                    {meal.dishTitle}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                  Уроки с 09:00 {sampleClass ? `· ${sampleClass.name}` : ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Все классы →
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {sampleLessons.slice(0, 4).map((lesson) => (
                <div
                  key={lesson.id}
                  className="py-2 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="font-medium text-[#0B1E3D] truncate">
                    {lesson.order}. {lesson.subject}
                  </span>
                  <span className="font-mono-num text-xs text-slate-500 whitespace-nowrap shrink-0">
                    {lesson.startTime} – {lesson.endTime}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Последние школьные новости */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
              Школьная хроника
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D] tracking-tight">
              Последние новости TDS
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B1E3D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Все новости и объявления</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {featuredNews && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Lead Featured Story */}
            <article className="lg:col-span-7 group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() => onSelectNews(featuredNews)}
                className="text-left flex flex-col h-full cursor-pointer"
              >
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  <SafeImage
                    src={featuredNews.imageUrl}
                    alt={featuredNews.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 sm:p-8 flex flex-col justify-between flex-1 space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0284C7]">
                        {featuredNews.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={featuredNews.date} className="font-mono-num">
                        {formatRuDate(featuredNews.date)}
                      </time>
                    </div>
                    <h3
                      className="font-display text-xl sm:text-2xl font-bold text-[#0B1E3D] group-hover:text-[#0284C7] transition-colors leading-snug"
                      style={{ textWrap: 'balance' }}
                    >
                      {featuredNews.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {featuredNews.summary}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7]">
                    <span>Читать полностью</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </article>

            {/* Secondary News List */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              {secondaryNews.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-sky-300 transition-colors flex-1 flex flex-col justify-center"
                >
                  <button
                    type="button"
                    onClick={() => onSelectNews(item)}
                    className="text-left space-y-2 w-full cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0284C7]">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={item.date} className="font-mono-num">
                        {formatRuDate(item.date)}
                      </time>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1E3D] group-hover:text-[#0284C7] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
