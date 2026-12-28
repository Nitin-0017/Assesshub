import type { LeadStatus } from '../../types'

const STATUS_STYLES: Record<LeadStatus, { bg: string; text: string; dot: string }> = {
  New: {
    bg: 'bg-[#EEF2FF]',
    text: 'text-[#4353C6]',
    dot: 'bg-[#5268F5]',
  },
  Reviewed: {
    bg: 'bg-[#F3F1FE]',
    text: 'text-[#5B3FD4]',
    dot: 'bg-[#6545E8]',
  },
  'Outreach Ready': {
    bg: 'bg-[#ECFDF5]',
    text: 'text-[#0E7A55]',
    dot: 'bg-[#10B981]',
  },
  Contacted: {
    bg: 'bg-[#FFFBEB]',
    text: 'text-[#A36207]',
    dot: 'bg-[#F59E0B]',
  },
  Archived: {
    bg: 'bg-[#F3F4F8]',
    text: 'text-[#62667B]',
    dot: 'bg-[#9497AD]',
  },
}

export function StatusBadge({ status }: { status: LeadStatus }) {
  const cfg = STATUS_STYLES[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {status}
    </span>
  )
}
