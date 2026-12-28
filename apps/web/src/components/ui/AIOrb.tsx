import { motion } from 'motion/react'

interface AIOrbProps {
  active?: boolean
  size?: 'sm' | 'lg'
}

/**
 * Lightweight CSS + SVG AI Research Orb inspired by the reference glowing sphere.
 * Avoids heavy WebGL overhead while delivering layered depth, subtle orbital rings,
 * and smooth pulsing glow that honors prefers-reduced-motion.
 */
export function AIOrb({ active = false, size = 'lg' }: AIOrbProps) {
  const dim = size === 'lg' ? 148 : 96

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: dim + 56, height: dim + 56 }}
      aria-hidden="true"
    >
      {/* Ambient halo */}
      <motion.div
        animate={{
          scale: active ? [1, 1.12, 1] : [1, 1.04, 1],
          opacity: active ? [0.45, 0.72, 0.45] : [0.28, 0.38, 0.28],
        }}
        transition={{
          duration: active ? 2.4 : 4.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.65)_0%,rgba(82,104,245,0.32)_45%,transparent_72%)] blur-2xl"
      />

      {/* Outer orbital ring */}
      <svg
        viewBox="0 0 220 220"
        className="orbit-ring-slow absolute inset-0 h-full w-full opacity-60"
        fill="none"
      >
        <ellipse
          cx="110"
          cy="110"
          rx="98"
          ry="42"
          transform="rotate(-24 110 110)"
          stroke="url(#orbitGradA)"
          strokeWidth="1.2"
          strokeDasharray={active ? '8 6' : '4 8'}
        />
        <circle cx="26" cy="148" r="3" fill="#C4B5FD" />
        <defs>
          <linearGradient id="orbitGradA" x1="0" y1="0" x2="220" y2="220">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#E879F9" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>

      {/* Secondary tilted orbital ring */}
      <svg
        viewBox="0 0 220 220"
        className="orbit-ring-reverse absolute inset-0 h-full w-full opacity-50"
        fill="none"
      >
        <ellipse
          cx="110"
          cy="110"
          rx="92"
          ry="34"
          transform="rotate(32 110 110)"
          stroke="url(#orbitGradB)"
          strokeWidth="1"
        />
        <circle cx="191" cy="158" r="2.5" fill="#93C5FD" />
        <defs>
          <linearGradient id="orbitGradB" x1="0" y1="220" x2="220" y2="0">
            <stop offset="0%" stopColor="#5268F5" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F472B6" stopOpacity="0.4" />
          </linearGradient>
        </defs>
      </svg>

      {/* Core glass sphere */}
      <motion.div
        animate={{ scale: active ? [1, 1.035, 1] : 1 }}
        transition={{ duration: 1.8, repeat: active ? Infinity : 0, ease: 'easeInOut' }}
        className="relative overflow-hidden rounded-full shadow-[0_0_48px_rgba(124,92,255,0.55),inset_0_-14px_28px_rgba(16,17,38,0.55),inset_0_10px_24px_rgba(255,255,255,0.38)] ring-1 ring-white/30"
        style={{
          width: dim,
          height: dim,
          background:
            'radial-gradient(circle at 32% 28%, #A78BFA 0%, #6545E8 32%, #312E81 68%, #101126 100%)',
        }}
      >
        {/* Swirling violet-magenta plasma layer */}
        <div
          className="orb-swirl absolute -inset-6 rounded-full opacity-90 mix-blend-screen blur-md"
          style={{
            background:
              'conic-gradient(from 120deg at 50% 50%, #F472B6 0deg, #6545E8 110deg, #5268F5 215deg, #EC4899 305deg, #F472B6 360deg)',
          }}
        />
        {/* Deep internal contrast */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 65% 75%, rgba(16,17,38,0.72) 0%, transparent 56%)',
          }}
        />
        {/* Specular lens highlight */}
        <div className="absolute top-[14%] left-[22%] h-[22%] w-[34%] -rotate-[22deg] rounded-full bg-white/55 blur-[3px]" />
        <div className="absolute top-[11%] left-[44%] h-[9%] w-[12%] rounded-full bg-white/85 blur-[1px]" />
        {/* Rim crescent */}
        <div className="absolute right-[10%] bottom-[16%] h-[36%] w-[26%] rotate-[24deg] rounded-full bg-[#C4B5FD]/25 blur-[4px]" />
      </motion.div>
    </div>
  )
}
