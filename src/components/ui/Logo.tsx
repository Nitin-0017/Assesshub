export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6545E8] to-[#5268F5] shadow-[0_6px_18px_-6px_rgba(101,69,232,0.75)] ring-1 ring-white/15">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3.2L4.2 19.8H8.1L12 11.2L15.9 19.8H19.8L12 3.2Z"
            fill="white"
          />
          <path
            d="M9.6 15.8H14.4L13.1 13.1H10.9L9.6 15.8Z"
            fill="white"
            fillOpacity="0.55"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
            AssessHub
          </div>
          <div className="truncate text-[11px] font-medium tracking-[0.02em] text-[#9A9DC2]">
            Intelligence
          </div>
        </div>
      )}
    </div>
  )
}
