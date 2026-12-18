import React, { useState } from 'react';
import { Award, Building2, X } from 'lucide-react';
import type { GalleryPhoto, SchoolDatabase } from '../types/school';
import { SafeImage } from './SafeImage';

interface AboutViewProps {
  data: SchoolDatabase;
}

export const AboutView: React.FC<AboutViewProps> = ({ data }) => {
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const { about } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16 animate-tds-enter">
      {/* Intro & Architectural Photo */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-semibold text-[#0284C7] tracking-wide">
            О школе TDS
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E3D] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {about.headline}
          </h1>
          <p className="text-base sm:text-lg font-medium text-slate-700 leading-relaxed">
            {about.subtitle}
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {about.overview}
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {about.philosophy}
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            <SafeImage
              src="/src/assets/images/tds_about_campus_1797584585362.jpg"
              alt="Библиотечный атриум и учебное пространство школы TDS"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Key Institutional Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {about.highlights.map((item) => (
          <div
            key={item.label}
            className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-2"
          >
            <p className="text-xs font-semibold text-[#0284C7]">{item.label}</p>
            <p className="font-display text-xl font-bold text-[#0B1E3D]">
              {item.value}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </section>

      {/* History & Achievements */}
      <section className="space-y-8">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
          <Award className="w-6 h-6 text-[#0284C7]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
            История и достижения школы
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {about.milestones.map((milestone) => (
            <div
              key={milestone.id}
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-2.5"
            >
              <span className="font-mono-num text-sm font-bold text-[#0284C7]">
                {milestone.year}
              </span>
              <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                {milestone.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {milestone.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* School Photo Gallery */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Building2 className="w-6 h-6 text-[#0284C7]" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
              Фотографии школы
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Всего снимков в архиве: <span className="font-mono-num font-semibold text-[#0B1E3D]">{data.gallery.length}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.gallery.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelectedPhoto(photo)}
              className="group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-sky-300 transition-colors cursor-pointer"
            >
              <div className="aspect-4/3 w-full bg-slate-100 overflow-hidden">
                <SafeImage
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#0284C7]">{photo.section}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{photo.createdAt}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0B1E3D]">
                  {photo.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                  {photo.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E3D]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200 animate-tds-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-16/10 bg-slate-900">
              <SafeImage
                src={selectedPhoto.imageUrl}
                alt={selectedPhoto.title}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/95 text-[#0B1E3D] flex items-center justify-center hover:bg-white shadow-md cursor-pointer"
                aria-label="Закрыть фотографию"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#0284C7]">{selectedPhoto.section}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{selectedPhoto.createdAt}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B1E3D]">
                {selectedPhoto.title}
              </h3>
              <p className="text-sm text-slate-600">{selectedPhoto.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
