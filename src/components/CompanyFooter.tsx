import { useState } from 'react';
import { X } from 'lucide-react';
import type { AppLanguage } from '../types.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';

interface FooterTopic {
  label: string;
  heading: string;
  body: string;
}

interface CompanyFooterProps {
  language: AppLanguage;
}

export function CompanyFooter({ language }: CompanyFooterProps) {
  const [activeTopic, setActiveTopic] = useState<FooterTopic | null>(null);
  const t = TRANSLATIONS[language].footer;

  return (
    <>
      <footer className="mt-16 border-t border-white/[0.08] pt-12 pb-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:gap-12">
          {t.groups.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3
                className="text-sm font-semibold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {group.title}
              </h3>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => setActiveTopic(item)}
                      className="text-start text-sm text-[#A1A9B8] transition-colors hover:text-white hover:underline"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              className="text-base font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              maxdance
            </span>
            <span className="text-xs text-[#707988]">· {t.tagline}</span>
          </div>
          <p className="text-xs text-[#707988]">{t.copyright}</p>
        </div>
      </footer>

      {activeTopic && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-topic-title"
          onClick={() => setActiveTopic(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-white/10 bg-[#14171D] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="footer-topic-title" className="text-lg font-semibold text-white">
                {activeTopic.heading}
              </h2>
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                aria-label={t.done}
                className="rounded-md p-1.5 text-[#A1A9B8] transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A9B8]">{activeTopic.body}</p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#22C5A6]"
              >
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
