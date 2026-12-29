import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { BackToSchoolCanvas } from './components/BackToSchoolCanvas';
import { EVENT_PRESETS, THEME_OPTIONS, type PosterPreset } from './components/posterThemes';
import type { HostContext, HostTier, PaperSize, ThemeId, ToastNotice } from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

interface PosterFormState extends Record<string, unknown> {
  headlineTop: string;
  badgeText: string;
  headlineBottom: string;
  tagline: string;
  description: string;
  eventDate: string;
  schoolName: string;
  eventTime: string;
  infoLabel: string;
  contactInfo: string;
  showGrid: boolean;
  showDoodles: boolean;
  showIllustration: boolean;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'back-to-school-poster-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;

const FIRST_PRESET = EVENT_PRESETS[0];

const DEFAULT_FORM_STATE: PosterFormState = {
  headlineTop: FIRST_PRESET.headlineTop,
  badgeText: FIRST_PRESET.badgeText,
  headlineBottom: FIRST_PRESET.headlineBottom,
  tagline: FIRST_PRESET.tagline,
  description: FIRST_PRESET.description,
  eventDate: FIRST_PRESET.eventDate,
  schoolName: FIRST_PRESET.schoolName,
  eventTime: FIRST_PRESET.eventTime,
  infoLabel: FIRST_PRESET.infoLabel,
  contactInfo: FIRST_PRESET.contactInfo,
  showGrid: true,
  showDoodles: true,
  showIllustration: true,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: PosterFormState
): PosterFormState {
  const pickString = (key: keyof PosterFormState, maxLen: number): string => {
    const val = raw[key];
    return typeof val === 'string' ? val.slice(0, maxLen) : (defaults[key] as string);
  };
  const pickBool = (key: keyof PosterFormState): boolean => {
    const val = raw[key];
    return typeof val === 'boolean' ? val : (defaults[key] as boolean);
  };

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    headlineTop: pickString('headlineTop', 16),
    badgeText: pickString('badgeText', 6),
    headlineBottom: pickString('headlineBottom', 18),
    tagline: pickString('tagline', 48),
    description: pickString('description', 110),
    eventDate: pickString('eventDate', 18),
    schoolName: pickString('schoolName', 40),
    eventTime: pickString('eventTime', 16),
    infoLabel: pickString('infoLabel', 28),
    contactInfo: pickString('contactInfo', 48),
    showGrid: pickBool('showGrid'),
    showDoodles: pickBool('showDoodles'),
    showIllustration: pickBool('showIllustration'),
    paperSize,
    themeId,
  };
}

function toSafeFilename(parts: string[]): string {
  const joined = parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
  const slug = joined
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

const VISUAL_TOGGLES: Array<{
  field: 'showGrid' | 'showDoodles' | 'showIllustration';
  label: string;
  description: string;
}> = [
  {
    field: 'showGrid',
    label: 'Graph Grid Background',
    description: 'Light square notebook grid across the sheet',
  },
  {
    field: 'showDoodles',
    label: 'Floating Classroom Doodles',
    description: 'Paper airplanes, starburst, swirl & mini pencil',
  },
  {
    field: 'showIllustration',
    label: 'Bottom Scene Illustration',
    description: 'Clouds, giant pencil, waving kids, clock & notebooks',
  },
];

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    headlineTop,
    badgeText,
    headlineBottom,
    tagline,
    description,
    eventDate,
    schoolName,
    eventTime,
    infoLabel,
    contactInfo,
    showGrid,
    showDoodles,
    showIllustration,
    paperSize,
    themeId,
  } = formState;
  const pageCount = SHEET_PAGE_COUNT;

  const updateFormField = useCallback(
    <K extends keyof PosterFormState>(field: K, value: PosterFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleApplyPreset = useCallback(
    (preset: PosterPreset) => {
      setFormState((prev) => ({
        ...prev,
        headlineTop: preset.headlineTop,
        badgeText: preset.badgeText,
        headlineBottom: preset.headlineBottom,
        tagline: preset.tagline,
        description: preset.description,
        eventDate: preset.eventDate,
        schoolName: preset.schoolName,
        eventTime: preset.eventTime,
        infoLabel: preset.infoLabel,
        contactInfo: preset.contactInfo,
      }));
      showToast({
        tone: 'info',
        title: `${preset.label} preset loaded`,
        detail: 'Updated poster headline and event details while keeping your theme and paper size.',
      });
    },
    [setFormState, showToast]
  );

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default Back to School copy, visual layers, US Letter size, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const activePresetId = useMemo(() => {
    const match = EVENT_PRESETS.find(
      (preset) =>
        preset.headlineTop === headlineTop &&
        preset.badgeText === badgeText &&
        preset.headlineBottom === headlineBottom &&
        preset.tagline === tagline
    );
    return match?.id ?? null;
  }, [headlineTop, badgeText, headlineBottom, tagline]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename([headlineTop, badgeText, headlineBottom, schoolName]);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const inputClassName =
    'w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors';

  const controls = (
    <>
      {/* 1. Quick Event Presets */}
      <section aria-labelledby="section-presets" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-presets" className="text-xs font-semibold text-slate-900">
            1. Quick Event Presets
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="School event presets">
          {EVENT_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleApplyPreset(preset)}
                className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Headline & Message */}
      <section aria-labelledby="section-headline" className="space-y-3.5">
        <h2 id="section-headline" className="text-xs font-semibold text-slate-900">
          2. Headline &amp; Message
        </h2>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="headline-top" className="text-xs font-medium text-slate-700">
                Top Headline
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {headlineTop.length}/16
              </span>
            </div>
            <input
              id="headline-top"
              type="text"
              value={headlineTop}
              maxLength={16}
              onChange={(e) => updateFormField('headlineTop', e.target.value)}
              placeholder="BACK"
              className={inputClassName}
            />
          </div>

          <div className="col-span-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="badge-text" className="text-xs font-medium text-slate-700">
                Badge
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {badgeText.length}/6
              </span>
            </div>
            <input
              id="badge-text"
              type="text"
              value={badgeText}
              maxLength={6}
              onChange={(e) => updateFormField('badgeText', e.target.value)}
              placeholder="TO"
              className={inputClassName}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="headline-bottom" className="text-xs font-medium text-slate-700">
              Main Headline
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {headlineBottom.length}/18
            </span>
          </div>
          <input
            id="headline-bottom"
            type="text"
            value={headlineBottom}
            maxLength={18}
            onChange={(e) => updateFormField('headlineBottom', e.target.value)}
            placeholder="SCHOOL"
            className={inputClassName}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="poster-tagline" className="text-xs font-medium text-slate-700">
              Tagline
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {tagline.length}/48
            </span>
          </div>
          <input
            id="poster-tagline"
            type="text"
            value={tagline}
            maxLength={48}
            onChange={(e) => updateFormField('tagline', e.target.value)}
            placeholder="GET READY FOR A FRESH START!"
            className={inputClassName}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="poster-description" className="text-xs font-medium text-slate-700">
              Supporting Copy
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {description.length}/110
            </span>
          </div>
          <textarea
            id="poster-description"
            rows={2}
            value={description}
            maxLength={110}
            onChange={(e) => updateFormField('description', e.target.value)}
            placeholder="New adventures, new friends, and endless learning opportunities await!"
            className={`${inputClassName} resize-none leading-snug`}
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Event Pills & Contact */}
      <section aria-labelledby="section-details" className="space-y-3.5">
        <h2 id="section-details" className="text-xs font-semibold text-slate-900">
          3. Event Pills &amp; Contact
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="event-date" className="text-xs font-medium text-slate-700">
                Date Pill
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {eventDate.length}/18
              </span>
            </div>
            <input
              id="event-date"
              type="text"
              value={eventDate}
              maxLength={18}
              onChange={(e) => updateFormField('eventDate', e.target.value)}
              placeholder="SEP 02"
              className={inputClassName}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="event-time" className="text-xs font-medium text-slate-700">
                Time Pill
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {eventTime.length}/16
              </span>
            </div>
            <input
              id="event-time"
              type="text"
              value={eventTime}
              maxLength={16}
              onChange={(e) => updateFormField('eventTime', e.target.value)}
              placeholder="9:00 AM"
              className={inputClassName}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="school-name" className="text-xs font-medium text-slate-700">
              School / Venue Pill
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {schoolName.length}/40
            </span>
          </div>
          <input
            id="school-name"
            type="text"
            value={schoolName}
            maxLength={40}
            onChange={(e) => updateFormField('schoolName', e.target.value)}
            placeholder="OAKRIDGE ELEMENTARY SCHOOL"
            className={inputClassName}
          />
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          <div className="col-span-2 space-y-1.5">
            <label htmlFor="info-label" className="text-xs font-medium text-slate-700 block">
              Info Label
            </label>
            <input
              id="info-label"
              type="text"
              value={infoLabel}
              maxLength={28}
              onChange={(e) => updateFormField('infoLabel', e.target.value)}
              placeholder="More information:"
              className={inputClassName}
            />
          </div>

          <div className="col-span-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="contact-info" className="text-xs font-medium text-slate-700">
                Website / Contact
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {contactInfo.length}/48
              </span>
            </div>
            <input
              id="contact-info"
              type="text"
              value={contactInfo}
              maxLength={48}
              onChange={(e) => updateFormField('contactInfo', e.target.value)}
              placeholder="www.oakridge-school.edu"
              className={inputClassName}
            />
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Visual Accents */}
      <section aria-labelledby="section-visuals" className="space-y-3">
        <h2 id="section-visuals" className="text-xs font-semibold text-slate-900">
          4. Visual Accents
        </h2>

        <div className="space-y-2">
          {VISUAL_TOGGLES.map((item) => {
            const enabled = formState[item.field];
            return (
              <button
                key={item.field}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => updateFormField(item.field, !enabled)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <div className="min-w-0">
                  <span className="text-xs font-medium text-slate-900 block leading-snug">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-snug mt-0.5">
                    {item.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                    enabled ? 'bg-slate-900 justify-end' : 'bg-slate-200 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 5. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            5. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24 lb copy paper (Ink Saver) or 65–80 lb matte cardstock (Color)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; or &ldquo;Shrink to Fit&rdquo; in your PDF viewer so
          poster proportions, pills, and margins stay exact.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. 36 pt Print-Safe Margins
          </strong>
          Headlines, event pills, contact details, and focal artwork stay comfortably inside a
          0.5 in (12.7 mm) safe zone on US Letter and A4.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp Vector Artwork
          </strong>
          Every letter, doodle, cloud, and classroom character exports as pure scalable vector
          paths so classroom posters print razor-sharp at any DPI.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Back to School Poster Maker"
      toolSubtitle="Customize headlines, event pills, school details & themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <BackToSchoolCanvas
          headlineTop={headlineTop}
          badgeText={badgeText}
          headlineBottom={headlineBottom}
          tagline={tagline}
          description={description}
          eventDate={eventDate}
          schoolName={schoolName}
          eventTime={eventTime}
          infoLabel={infoLabel}
          contactInfo={contactInfo}
          showGrid={showGrid}
          showDoodles={showDoodles}
          showIllustration={showIllustration}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
