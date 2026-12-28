import { AlertCircle, Flame, Minus, Sparkles } from 'lucide-react'
import type { IntentLevel } from '../../types'

const INTENT_STYLES: Record<
  IntentLevel,
  { bg: string; text: string; border: string; icon: typeof Flame; label: string }
> = {
  Hot: {
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#C9302C]',
    border: 'border-[#FAD2D2]',
    icon: Flame,
    label: 'Hot',
  },
  Warm: {
    bg: 'bg-[#FFFBEB]',
    text: 'text-[#B96D08]',
    border: 'border-[#F8E2A3]',
    icon: Sparkles,
    label: 'Warm',
  },
  Low: {
    bg: 'bg-[#F3F4F8]',
    text: 'text-[#565A6E]',
    border: 'border-[#E2E4EC]',
    icon: Minus,
    label: 'Low',
  },
  'Needs Review': {
    bg: 'bg-[#F4F1FF]',
    text: 'text-[#5B3FD4]',
    border: 'border-[#DDD5FB]',
    icon: AlertCircle,
    label: 'Needs Review',
  },
}

export function IntentBadge({
  intent,
  compact = false,
}: {
  intent: IntentLevel
  compact?: boolean
}) {
  const cfg = INTENT_STYLES[intent]
  const Icon = cfg.icon

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap transition-colors ${cfg.bg} ${cfg.text} ${cfg.border} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'
      }`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} strokeWidth={2} />
      <span>{cfg.label}</span>
    </span>
  )
}
