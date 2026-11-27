import { AlertTriangle, CheckCircle2, Clock, HelpCircle, ShieldAlert } from 'lucide-react';
import { ExpiryStatus, VerificationStatus } from '../types/motiva';

/**
 * Explicit reliability stamp — never conveys state by colour alone,
 * and avoids candy pill clutter by using sharp editorial stamp framing.
 */
export function ReliabilityStamp({
  status,
  isDemoData,
  expiryStatus,
}: {
  status: VerificationStatus;
  isDemoData?: boolean;
  expiryStatus?: ExpiryStatus;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'VERIFIED' && (
        <span className="inline-flex items-center gap-1.5 border border-[#547B70] bg-[#547B70]/12 px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#141414]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#547B70]" aria-hidden="true" />
          Verified
        </span>
      )}
      {status === 'VERIFIABLE' && (
        <span className="inline-flex items-center gap-1.5 border border-[#FF6848] bg-[#FF6848]/14 px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#141414]">
          <AlertTriangle className="w-3.5 h-3.5 text-[#FF6848]" aria-hidden="true" />
          Verifiable · Caution
        </span>
      )}
      {status === 'UNVERIFIED' && (
        <span className="inline-flex items-center gap-1.5 border border-[#141414] bg-[#141414] px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#F2EBDD]">
          <HelpCircle className="w-3.5 h-3.5 text-[#FF6848]" aria-hidden="true" />
          Unverified · Internal
        </span>
      )}
      {expiryStatus === 'closing_soon' && (
        <span className="inline-flex items-center gap-1 border border-[#FF6848] bg-[#FF6848] px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#141414]">
          <Clock className="w-3 h-3" aria-hidden="true" />
          Closing Soon
        </span>
      )}
      {expiryStatus === 'expired' && (
        <span className="inline-flex items-center gap-1 border border-[#141414]/40 bg-[#141414]/10 px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#141414]/80">
          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
          Expired
        </span>
      )}
      {isDemoData && (
        <span className="inline-flex items-center border border-[#6548F5] bg-[#6548F5]/12 px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#6548F5]">
          DEMO DATA
        </span>
      )}
    </div>
  );
}
