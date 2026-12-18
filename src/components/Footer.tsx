import React from 'react';
import { TdsLogo } from './TdsLogo';
import type { NavSection } from './Header';

interface FooterProps {
  onNavigate: (section: NavSection) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#0B1E3D] text-white border-t border-[#132C54] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
          <div className="space-y-4">
            <TdsLogo variant="dark" showFullLabel />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Образовательное пространство полного дня: фундаментальные знания, научные проекты, спорт и здоровое питание.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Разделы портала</h3>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Главная
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Расписание уроков
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('meals')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Расписание питания
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Новости школы
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  О школе
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Админ-панель
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Режим учебного дня</h3>
            <dl className="space-y-1.5 text-sm text-slate-300">
              <div className="flex justify-between gap-4">
                <dt>Завтрак</dt>
                <dd className="font-mono-num text-sky-300">08:30</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Начало уроков</dt>
                <dd className="font-mono-num text-sky-300">09:00</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Обед</dt>
                <dd className="font-mono-num text-sky-300">12:15</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Полдник</dt>
                <dd className="font-mono-num text-sky-300">15:25</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Окончание уроков</dt>
                <dd className="font-mono-num text-sky-300">16:35</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Школа TDS. Все права защищены.</p>
          <p>Учебный график полного дня: 08:30 – 16:35</p>
        </div>
      </div>
    </footer>
  );
};
