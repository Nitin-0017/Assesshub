import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function ToastContainer() {
  const { toasts, dismissToast } = useApp()

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed right-5 bottom-5 z-50 flex flex-col gap-2.5 max-w-[360px]"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'warning'
                ? AlertTriangle
                : Info
          const iconColor =
            toast.tone === 'success'
              ? 'text-emerald-600'
              : toast.tone === 'warning'
                ? 'text-amber-600'
                : 'text-[#6545E8]'

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#E9E8F2] bg-white px-4 py-3 shadow-[0_12px_32px_-8px_rgba(16,17,38,0.16)]"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-[#17182B]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-[12px] text-[#74768C]">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-md p-0.5 text-[#989AB0] transition-colors hover:bg-[#F7F7FC] hover:text-[#17182B]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
