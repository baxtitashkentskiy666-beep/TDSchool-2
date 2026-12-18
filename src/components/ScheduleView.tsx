import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, Coffee } from 'lucide-react';
import type { SchoolDatabase, WeekdayKey } from '../types/school';

interface ScheduleViewProps {
  data: SchoolDatabase;
}

const WEEKDAYS: Array<{ key: WeekdayKey; label: string; short: string }> = [
  { key: 'mon', label: 'Понедельник', short: 'Пн' },
  { key: 'tue', label: 'Вторник', short: 'Вт' },
  { key: 'wed', label: 'Среда', short: 'Ср' },
  { key: 'thu', label: 'Четверг', short: 'Чт' },
  { key: 'fri', label: 'Пятница', short: 'Пт' },
];

function getInitialWeekday(): WeekdayKey {
  const day = new Date().getDay();
  if (day === 2) return 'tue';
  if (day === 3) return 'wed';
  if (day === 4) return 'thu';
  if (day === 5) return 'fri';
  return 'mon';
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({ data }) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => data.classes[0]?.id ?? ''
  );
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>(getInitialWeekday);

  const activeClass = useMemo(() => {
    return data.classes.find((c) => c.id === selectedClassId) || data.classes[0];
  }, [data.classes, selectedClassId]);

  const lessons = useMemo(() => {
    if (!activeClass) return [];
    const list = data.schedules[activeClass.id]?.[selectedDay] ?? [];
    return [...list].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  }, [activeClass, data.schedules, selectedDay]);

  // Interleave meals cleanly in chronological order with lessons
  const timelineRows = useMemo(() => {
    type TimelineRow =
      | { kind: 'lesson'; order: number; subject: string; startTime: string; endTime: string; key: string }
      | { kind: 'meal'; label: string; startTime: string; endTime: string; key: string }
      | { kind: 'dismissal'; label: string; time: string; key: string };

    const rows: TimelineRow[] = [
      {
        kind: 'meal',
        label: 'Завтрак в школьной столовой',
        startTime: '08:30',
        endTime: '08:55',
        key: 'meal-breakfast',
      },
    ];

    let lunchInserted = false;
    let snackInserted = false;

    for (const lesson of lessons) {
      const startMins = toMinutes(lesson.startTime);
      if (!lunchInserted && startMins >= toMinutes('12:15')) {
        rows.push({
          kind: 'meal',
          label: 'Обед и большой перерыв',
          startTime: '12:15',
          endTime: '12:55',
          key: 'meal-lunch',
        });
        lunchInserted = true;
      }
      if (!snackInserted && startMins >= toMinutes('15:25')) {
        rows.push({
          kind: 'meal',
          label: 'Полдник',
          startTime: '15:25',
          endTime: '15:45',
          key: 'meal-snack',
        });
        snackInserted = true;
      }
      rows.push({
        kind: 'lesson',
        order: lesson.order,
        subject: lesson.subject,
        startTime: lesson.startTime,
        endTime: lesson.endTime,
        key: lesson.id,
      });
    }

    if (!lunchInserted && lessons.length > 0) {
      rows.push({
        kind: 'meal',
        label: 'Обед и большой перерыв',
        startTime: '12:15',
        endTime: '12:55',
        key: 'meal-lunch',
      });
    }
    if (!snackInserted && lessons.length > 0) {
      rows.push({
        kind: 'meal',
        label: 'Полдник',
        startTime: '15:25',
        endTime: '15:45',
        key: 'meal-snack',
      });
    }

    rows.push({
      kind: 'dismissal',
      label: 'Окончание учебного дня',
      time: '16:35',
      key: 'end-of-day',
    });

    return rows;
  }, [lessons]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 animate-tds-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
            Учебный процесс · Начало первого урока в 09:00
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E3D] tracking-tight">
            Расписание уроков
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Выберите класс и день недели для просмотра точного времени начала и окончания каждого урока.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 flex items-center gap-3 shrink-0">
          <Clock className="w-5 h-5 text-[#0284C7] shrink-0" aria-hidden="true" />
          <div className="text-xs space-y-0.5">
            <p className="font-semibold text-[#0B1E3D]">Единый график дня</p>
            <p className="font-mono-num text-slate-600">09:00 – 16:35</p>
          </div>
        </div>
      </div>

      {/* Controls: Class Selector & Weekday Tabs */}
      <div className="space-y-5">
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-slate-500">
            Выбор класса
          </label>
          <div
            role="tablist"
            aria-label="Классы школы TDS"
            className="flex flex-wrap gap-2"
          >
            {data.classes.map((cls) => {
              const isSelected = activeClass?.id === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B1E3D] text-white'
                      : 'bg-slate-100 text-[#0B1E3D] hover:bg-slate-200'
                  }`}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-2">
          <div
            role="tablist"
            aria-label="Дни недели"
            className="flex flex-wrap sm:flex-nowrap gap-1.5 w-full sm:w-auto"
          >
            {WEEKDAYS.map((day) => {
              const isSelected = selectedDay === day.key;
              return (
                <button
                  key={day.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDay(day.key)}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#0284C7] shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-[#0B1E3D]'
                  }`}
                >
                  <span className="hidden sm:inline">{day.label}</span>
                  <span className="sm:hidden">{day.short}</span>
                </button>
              );
            })}
          </div>

          {activeClass && (
            <div className="px-3 py-1 text-xs text-slate-600 flex items-center gap-2">
              <span className="font-semibold text-[#0B1E3D]">Класс {activeClass.name}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[260px]">{activeClass.profile}</span>
            </div>
          )}
        </div>
      </div>

      {/* Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {lessons.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-base font-semibold text-[#0B1E3D]">
              На этот день уроки не запланированы
            </p>
            <p className="text-sm text-slate-500">
              Вы можете добавить уроки для выбранного дня в административной панели.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {timelineRows.map((row) => {
              if (row.kind === 'meal') {
                return (
                  <div
                    key={row.key}
                    className="px-5 sm:px-8 py-3.5 bg-sky-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <Coffee className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#0284C7]">
                        {row.label}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs sm:text-sm font-semibold text-[#0284C7]">
                      {row.startTime} – {row.endTime}
                    </span>
                  </div>
                );
              }

              if (row.kind === 'dismissal') {
                return (
                  <div
                    key={row.key}
                    className="px-5 sm:px-8 py-4 bg-[#0B1E3D] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <span className="text-sm font-semibold">{row.label}</span>
                    <span className="font-mono-num text-sm font-bold text-sky-300">
                      {row.time}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={row.key}
                  className="px-5 sm:px-8 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                    <span className="font-mono-num text-xs sm:text-sm font-bold text-slate-400 w-7 shrink-0">
                      {String(row.order).padStart(2, '0')}
                    </span>
                    <span className="font-display text-base sm:text-lg font-semibold text-[#0B1E3D] truncate">
                      {row.subject}
                    </span>
                  </div>

                  <div className="font-mono-num text-xs sm:text-sm font-semibold text-[#0B1E3D] bg-slate-100 px-3 py-1.5 rounded-md whitespace-nowrap shrink-0">
                    {row.startTime} – {row.endTime}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
