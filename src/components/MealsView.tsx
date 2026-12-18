import React from 'react';
import { Check, Clock, Utensils } from 'lucide-react';
import type { SchoolDatabase } from '../types/school';
import { SafeImage } from './SafeImage';

interface MealsViewProps {
  data: SchoolDatabase;
}

export const MealsView: React.FC<MealsViewProps> = ({ data }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 animate-tds-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
            Здоровое школьное питание · Трёхразовый рацион
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E3D] tracking-tight">
            Расписание питания
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Свежие сбалансированные блюда готовятся ежедневно на собственной кухне школы TDS к точному времени каждого перерыва.
          </p>
        </div>

        {/* Summary Timing Strip */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 text-xs sm:text-sm">
          {data.meals.map((meal, index) => (
            <React.Fragment key={meal.id}>
              {index > 0 && <span className="text-slate-300" aria-hidden="true">|</span>}
              <div className="flex items-center gap-2">
                <span className="font-mono-num font-bold text-[#0284C7]">{meal.time}</span>
                <span className="font-semibold text-[#0B1E3D]">{meal.typeLabel}</span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Meal Cards */}
      <div className="space-y-8">
        {data.meals.map((meal, idx) => (
          <article
            key={meal.id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div
              className={`lg:col-span-5 aspect-4/3 lg:aspect-auto min-h-[260px] bg-slate-100 ${
                idx % 2 === 1 ? 'lg:order-2' : ''
              }`}
            >
              <SafeImage
                src={meal.imageUrl}
                alt={`${meal.typeLabel}: ${meal.dishTitle}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-[#0284C7]">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    {meal.time} – {meal.endTime}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0B1E3D]">{meal.typeLabel}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono-num text-slate-500">{meal.calories}</span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D] leading-snug">
                  {meal.dishTitle}
                </h2>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                  {meal.description}
                </p>
              </div>

              {meal.components.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <Utensils className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>Состав приёма пищи</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {meal.components.map((part, pIdx) => (
                      <li
                        key={pIdx}
                        className="flex items-start gap-2 text-sm text-[#0B1E3D]"
                      >
                        <Check
                          className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{part}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
