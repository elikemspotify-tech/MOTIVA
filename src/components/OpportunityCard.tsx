import { ArrowUpRight, Bookmark, Calendar, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Opportunity } from '../types/motiva';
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

  return (
    <motion.article
      whileHover={shouldReduce ? undefined : { y: -2 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col justify-between border border-[#141414]/20 bg-[#F2EBDD] p-4 sm:p-5 transition-colors hover:border-[#141414]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <ReliabilityStamp
            status={opportunity.verificationStatus}
            isDemoData={opportunity.isDemoData}
            expiryStatus={opportunity.expiryStatus}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleBookmark(opportunity.id);
            }}
            aria-label={bookmarked ? `Remove bookmark for ${opportunity.title}` : `Bookmark ${opportunity.title}`}
            className={`min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center transition-colors ${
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
          </button>
        </div>

        {/* Clean unboxed inline metadata */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#141414]/70">
          <span>{opportunity.category}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.discipline}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.remoteStatus}</span>
        </div>

        <h3 className="mt-2 font-display text-lg sm:text-xl font-bold leading-snug text-[#141414]">
          <button
            type="button"
            onClick={() => onNavigate(`/opportunities/${opportunity.id}`)}
            className="text-left hover:underline decoration-2 underline-offset-4 focus-visible:outline-none"
          >
            {opportunity.title}
          </button>
        </h3>

        <p className="mt-1 text-sm font-semibold text-[#141414]/80">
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

      <div className="mt-4 pt-3.5 border-t border-[#141414]/15">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#141414]/75">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#547B70]" aria-hidden="true" />
              <span>{opportunity.location !== 'Not specified' ? opportunity.location : opportunity.country}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#FF6848]" aria-hidden="true" />
              <span>Due {formatShortDate(opportunity.deadline)}</span>
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#141414]/55 tabular-nums">
            Checked {formatShortDate(opportunity.lastCheckedAt)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate(`/opportunities/${opportunity.id}`)}
            className="min-h-[44px] inline-flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-xs font-semibold tracking-wide text-[#F2EBDD] transition-colors hover:bg-[#6548F5] whitespace-nowrap shrink-0"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {opportunity.applicationUrl ? (
            <a
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1 border border-[#141414]/30 px-3 py-2 text-xs font-semibold text-[#141414] hover:border-[#141414] hover:bg-[#D0FF24] transition-colors whitespace-nowrap shrink-0"
            >
              Official Link
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-[11px] font-mono text-[#141414]/55">
              {opportunity.isDemoData ? 'Demo sample · no external URL' : 'Source link inside'}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
