import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Calendar, Check, MapPin } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Opportunity } from '../types/motiva';
import { MOTIVA_EASE } from './MotionPrimitives';
import { ReliabilityStamp } from './ReliabilityBadge';

function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate || isoOrDate === 'Not specified' || isoOrDate === 'Rolling') {
    return isoOrDate || 'Not specified';
  }
  const parsed = new Date(isoOrDate.length === 10 ? `${isoOrDate}T12:00:00Z` : isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function OpportunityCard({
  opportunity,
  onNavigate,
  compact = false,
}: {
  opportunity: Opportunity;
  onNavigate: (path: string) => void;
  compact?: boolean;
}) {
  const { isBookmarked, toggleBookmark } = useAuth();
  const bookmarked = isBookmarked(opportunity.id);
  const shouldReduce = useReducedMotion();
  const [justSaved, setJustSaved] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const willSave = !bookmarked;
    void toggleBookmark(opportunity.id);
    if (willSave) {
      setJustSaved(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setJustSaved(false), 1400);
    } else {
      setJustSaved(false);
    }
  };

  return (
    <motion.article
      whileHover={shouldReduce ? undefined : { y: -3 }}
      whileTap={shouldReduce ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.18, ease: MOTIVA_EASE }}
      className="group relative flex flex-col justify-between border border-[#141414]/20 bg-[#F2EBDD] p-4 sm:p-5 transition-[border-color,box-shadow] duration-200 hover:border-[#141414] hover:shadow-[0_6px_0_0_rgba(20,20,20,0.08)] min-w-0"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <ReliabilityStamp
              status={opportunity.verificationStatus}
              isDemoData={opportunity.isDemoData}
              expiryStatus={opportunity.expiryStatus}
            />
          </div>
          <div className="flex items-center gap-1 -mr-2 -mt-2 shrink-0">
            <AnimatePresence>
              {justSaved && (
                <motion.span
                  initial={shouldReduce ? false : { opacity: 0, x: 6, scale: 0.92 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={shouldReduce ? { opacity: 0 } : { opacity: 0, x: 4, scale: 0.92 }}
                  transition={{ duration: 0.18, ease: MOTIVA_EASE }}
                  className="inline-flex items-center gap-0.5 border border-[#6548F5] bg-[#6548F5] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#F2EBDD]"
                >
                  <Check className="w-3 h-3" aria-hidden="true" />
                  Saved
                </motion.span>
              )}
            </AnimatePresence>
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.82 }}
              animate={
                shouldReduce
                  ? undefined
                  : bookmarked
                  ? { scale: [1, 1.22, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.22, ease: MOTIVA_EASE }}
              onClick={handleBookmarkClick}
              aria-label={
                bookmarked
                  ? `Remove bookmark for ${opportunity.title}`
                  : `Bookmark ${opportunity.title}`
              }
              aria-pressed={bookmarked}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 transition-colors ${
                bookmarked
                  ? 'text-[#6548F5]'
                  : 'text-[#141414]/55 hover:text-[#141414]'
              }`}
            >
              <Bookmark
                className="w-5 h-5"
                fill={bookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </motion.button>
          </div>
        </div>

        {/* Clean unboxed inline metadata */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono text-[#141414]/70">
          <span>{opportunity.category}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.discipline}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.remoteStatus}</span>
        </div>

        <h3 className="mt-2 font-display text-lg sm:text-xl font-bold leading-snug text-[#141414] break-words">
          <button
            type="button"
            onClick={() => onNavigate(`/opportunities/${opportunity.id}`)}
            className="text-left hover:underline decoration-2 underline-offset-4 focus-visible:outline-none active:opacity-80 transition-opacity"
          >
            {opportunity.title}
          </button>
        </h3>

        <p className="mt-1 text-sm font-semibold text-[#141414]/80 break-words">
          {opportunity.organisation}
        </p>

        {!compact && (
          <p className="mt-2.5 text-sm leading-relaxed text-[#141414]/75 line-clamp-3">
            {opportunity.description}
          </p>
        )}

        {opportunity.verificationStatus === 'VERIFIABLE' && (
          <p className="mt-3 border border-[#FF6848]/40 bg-[#FF6848]/10 px-3 py-2 text-xs leading-relaxed text-[#141414]">
            Verification in progress. Check the original source before taking action.
          </p>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-[#141414]/15">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#141414]/75">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#547B70] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {opportunity.location !== 'Not specified'
                  ? opportunity.location
                  : opportunity.country}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
              <Calendar className="w-3.5 h-3.5 text-[#FF6848] shrink-0" aria-hidden="true" />
              <span>Due {formatShortDate(opportunity.deadline)}</span>
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#141414]/55 tabular-nums shrink-0">
            Checked {formatShortDate(opportunity.lastCheckedAt)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={() => onNavigate(`/opportunities/${opportunity.id}`)}
            className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-[#141414] px-4 py-2 text-xs font-semibold tracking-wide text-[#F2EBDD] transition-colors hover:bg-[#6548F5] whitespace-nowrap"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </motion.button>

          {opportunity.applicationUrl ? (
            <motion.a
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1 border border-[#141414]/30 px-3.5 py-2 text-xs font-semibold text-[#141414] hover:border-[#141414] hover:bg-[#D0FF24] transition-colors whitespace-nowrap"
            >
              Official Link
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.a>
          ) : (
            <span className="text-[11px] font-mono text-[#141414]/55">
              {opportunity.isDemoData ? 'Demo · no external link' : 'Source inside'}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
