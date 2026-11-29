import { useState, useEffect } from 'react'

const FRAMES = [
  '/splash/ezgif-frame-001.png',
  '/splash/ezgif-frame-002.png',
  '/splash/ezgif-frame-003.png',
  '/splash/ezgif-frame-004.png',
  '/splash/ezgif-frame-005.png',
  '/splash/ezgif-frame-006.png',
  '/splash/ezgif-frame-007.png',
  '/splash/ezgif-frame-008.png',
  '/splash/ezgif-frame-009.png',
  '/splash/ezgif-frame-010.png',
  '/splash/ezgif-frame-011.png',
  '/splash/ezgif-frame-012.png',
  '/splash/ezgif-frame-013.png',
  '/splash/ezgif-frame-014.png',
  '/splash/ezgif-frame-015.png',
  '/splash/ezgif-frame-016.png',
  '/splash/ezgif-frame-017.png',
  '/splash/ezgif-frame-018.png',
  '/splash/ezgif-frame-019.png',
  '/splash/ezgif-frame-020.png',
]

export default function SplashScreen({ onStart }) {
  const [frameIndex, setFrameIndex] = useState(0)
  const [animDone, setAnimDone] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)

  useEffect(() => {
    // 1. Instant preload of all frames into browser cache for zero flicker
    FRAMES.forEach(src => {
      const img = new Image()
      img.src = src
    })

    // 2. Play frames smoothly at 130ms per frame (~2.6s total)
    const interval = setInterval(() => {
      setFrameIndex(prev => {
        if (prev < FRAMES.length - 1) {
          return prev + 1
        }
        return prev
      })
    }, 130)

    const timer = setTimeout(() => {
      setAnimDone(true)
    }, 2650)

    return () => {
      clearInterval(interval)
      clearTimeout(timer)
    }
  }, [])

  const handleStartClick = () => {
    setIsTransitioning(true)
    setTimeout(() => {
      onStart()
    }, 650)
  }

  return (
    <div
      style={{ backgroundColor: '#F0F1F4' }}
      className={`fixed inset-0 z-[100] w-screen h-screen overflow-hidden flex flex-col items-center justify-center transition-all duration-700 ease-out ${
        isTransitioning ? 'opacity-0 scale-105 filter blur-xs pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* ── Ambient Soft Background Glow Behind Animation ── */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <div className="w-[600px] h-[600px] rounded-full bg-blue-500/8 blur-[140px] animate-pulse" />
        <div className="w-[500px] h-[500px] rounded-full bg-teal-500/8 blur-[120px] animate-pulse" style={{ animationDelay: '1.2s' }} />
      </div>

      {/* ── Seamless Full-Screen Animation Display with Smooth Cross-Dissolve ── */}
      <div className="relative w-full h-full flex items-center justify-center">
        {FRAMES.map((src, i) => (
          <img
            key={src}
            src={src}
            alt="Intro animation"
            className={`absolute inset-0 w-full h-full object-contain object-center select-none pointer-events-none transition-opacity duration-120 ease-linear ${
              i === frameIndex ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}

        {/* ── Start Button positioned clearly BELOW the water reflection effect ── */}
        {animDone && !isTransitioning && (
          <div className="absolute bottom-[9%] sm:bottom-[10%] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center animate-fadeSlideUp">
            <button
              type="button"
              onClick={handleStartClick}
              className="btn-awesome-glow group relative px-10 py-3 rounded-full bg-gradient-to-r from-[#2100bf] via-[#3525cd] to-[#006b5f] text-white font-extrabold text-sm sm:text-base shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer flex items-center gap-2.5 border border-white/40 backdrop-blur-sm"
              style={{ fontFamily: 'Plus Jakarta Sans' }}
            >
              <span>Start</span>
              <span className="material-symbols-outlined text-lg group-hover:translate-x-1.5 transition-transform duration-200">
                arrow_forward
              </span>
            </button>
            <span className="text-[11px] text-slate-500 font-medium mt-2 tracking-wide drop-shadow-xs">
              Tap to chart your career path
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
