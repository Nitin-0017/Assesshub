import { motion } from 'motion/react'
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutGrid,
  Mail,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { Logo } from '../ui/Logo'
import { useApp } from '../../context/AppContext'

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutGrid },
  { path: '/agent', label: 'Agent', icon: Bot },
  { path: '/discovery', label: 'Discovery', icon: Compass },
  { path: '/leads', label: 'Leads', icon: Users },
  { path: '/decision-makers', label: 'Contacts', icon: UserCheck },
  { path: '/outreach', label: 'Outreach', icon: Mail },
  { path: '/evaluation', label: 'Evaluation', icon: BarChart3 },
]

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation()
  const { leads } = useApp()
  const leadsCount = leads.length

  const renderContent = (isMobile = false) => {
    const isNarrow = collapsed && !isMobile

    return (
      <div className="flex h-full flex-col bg-gradient-to-b from-[#101126] via-[#12122A] to-[#17152F] text-[#C7C9E0] border-r border-[#232140]">
        {/* Brand row */}
        <div
          className={`flex h-16 shrink-0 items-center ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Logo collapsed={isNarrow} />
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-[#8E91B5] transition-colors hover:bg-white/8 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          ) : (
            !isNarrow && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden h-7 w-7 items-center justify-center rounded-lg border border-white/8 text-[#8E91B5] transition-colors hover:bg-white/8 hover:text-white lg:flex"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation section */}
        <nav
          aria-label="Main navigation"
          className={`mt-2 flex-1 space-y-1 ${isNarrow ? 'px-2.5' : 'px-3'}`}
        >
          {!isNarrow && (
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.08em] text-[#6B6E94] uppercase">
              Workspace
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => isMobile && onCloseMobile()}
                title={isNarrow ? item.label : undefined}
                className={`group relative flex items-center rounded-[10px] text-[13.5px] font-medium transition-colors ${
                  isNarrow ? 'h-10 w-10 mx-auto justify-center' : 'gap-3 px-3 py-2.5'
                } ${isActive ? 'text-white' : 'text-[#A6A9CB] hover:text-white'}`}
              >
                {isActive && (
                  <motion.span
                    layoutId={isMobile ? 'activeNavMobile' : 'activeNavDesktop'}
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] shadow-[0_6px_18px_-6px_rgba(101,69,232,0.85)] ring-1 ring-white/15"
                  />
                )}
                {!isActive && (
                  <span className="absolute inset-0 rounded-[10px] bg-white/0 transition-colors group-hover:bg-white/[0.06]" />
                )}

                <Icon
                  className={`relative z-10 h-[18px] w-[18px] shrink-0 transition-transform duration-200 ${
                    isActive ? 'text-white' : 'text-[#8D90B3] group-hover:text-white'
                  }`}
                  strokeWidth={isActive ? 2 : 1.75}
                />

                {!isNarrow && (
                  <>
                    <span className="relative z-10 flex-1 truncate">{item.label}</span>
                    {item.path === '/leads' && leadsCount > 0 && (
                      <span
                        className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-[#6545E8]/25 text-[#C9BCFF]'
                        }`}
                      >
                        {leadsCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Expand button when collapsed */}
        {isNarrow && !isMobile && (
          <div className="mb-2 flex justify-center px-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#8E91B5] transition-colors hover:bg-white/8 hover:text-white"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Bottom workspace card */}
        <div className={`shrink-0 border-t border-white/[0.07] ${isNarrow ? 'p-2.5' : 'p-3.5'}`}>
          {!isNarrow && (
            <div className="mb-2.5 flex items-center gap-2 rounded-lg bg-white/[0.04] px-2.5 py-1.5 ring-1 ring-white/[0.06]">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <span className="text-[11px] font-medium text-[#B8BBE0]">
                Phase 2 · API &amp; DB
              </span>
            </div>
          )}

          <div
            className={`flex items-center ${isNarrow ? 'justify-center' : 'gap-2.5 px-1'}`}
            title={isNarrow ? 'AssessHub Team · Sales Workspace' : undefined}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6545E8]/40 to-[#5268F5]/40 text-[12px] font-semibold text-white ring-1 ring-white/15">
              AH
            </div>
            {!isNarrow && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[12.5px] font-medium text-white">
                  AssessHub Team
                </div>
                <div className="truncate text-[11px] text-[#8386AA]">Sales Workspace</div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 244 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="hidden h-screen shrink-0 lg:sticky lg:top-0 lg:block"
      >
        {renderContent(false)}
      </motion.aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#101126]/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 h-full w-[256px] max-w-[82vw]"
          >
            {renderContent(true)}
          </motion.aside>
        </div>
      )}
    </>
  )
}
