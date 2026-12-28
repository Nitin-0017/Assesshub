const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  new: {
    bg: 'bg-[#EEF2FF]',
    text: 'text-[#4353C6]',
    dot: 'bg-[#5268F5]',
  },
  reviewed: {
    bg: 'bg-[#F3F1FE]',
    text: 'text-[#5B3FD4]',
    dot: 'bg-[#6545E8]',
  },
  'outreach ready': {
    bg: 'bg-[#ECFDF5]',
    text: 'text-[#0E7A55]',
    dot: 'bg-[#10B981]',
  },
  contacted: {
    bg: 'bg-[#FFFBEB]',
    text: 'text-[#A36207]',
    dot: 'bg-[#F59E0B]',
  },
  archived: {
    bg: 'bg-[#F3F4F8]',
    text: 'text-[#62667B]',
    dot: 'bg-[#9497AD]',
  },
}

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_STYLES[status.trim().toLowerCase()] ?? STATUS_STYLES.new
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {status}
    </span>
  )
}
