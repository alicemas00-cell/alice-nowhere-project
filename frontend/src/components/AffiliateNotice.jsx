import { BadgePercent } from "lucide-react";
import { useAffiliateNotice } from "@/lib/countries";

export const AffiliateNotice = ({ className = "" }) => {
  const notice = useAffiliateNotice();
  if (!notice) return null;
  return (
    <p className={`flex items-start gap-2 rounded-xl border border-brand-pink/30 bg-brand-pink-soft/40 px-4 py-3 text-sm text-brand-blue-deep/80 ${className}`} data-testid="affiliate-notice">
      <BadgePercent className="mt-0.5 size-4 shrink-0 text-brand-pink" /> {notice}
    </p>
  );
};
