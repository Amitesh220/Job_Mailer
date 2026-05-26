import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Brain, Sparkles, Cpu, ScanText, Wand2, FileDown, Quote } from 'lucide-react'

const STAGES = [
  { key: 'parse', label: 'Parsing Resume', icon: ScanText },
  { key: 'jd', label: 'Analyzing Job Description', icon: Brain },
  { key: 'ats', label: 'Matching ATS Keywords', icon: Cpu },
  { key: 'opt', label: 'Optimizing Resume', icon: Wand2 },
  { key: 'latex', label: 'Updating LaTeX', icon: Sparkles },
  { key: 'pdf', label: 'Generating PDF', icon: FileDown },
]

const TIPS = [
  'ATS tip: mirror the job title and top 6–10 keywords naturally across summary, skills, and experience.',
  'Impact tip: lead bullets with action verbs and quantify results (%, $, time saved, scale).',
  'Clarity tip: one bullet = one outcome. Keep it scannable; remove filler adjectives.',
  'Relevance tip: move the most role-aligned achievements to the top of each experience section.',
  'Precision tip: prefer specific tools/stack names over generic terms (e.g., “PostgreSQL” over “SQL”).',
]

const FEED_POOL = [
  'Building skill graph from resume entities…',
  'Extracting responsibilities and must-haves from job description…',
  'Detecting missing ATS keywords and synonyms…',
  'Scoring experience relevance and seniority alignment…',
  'Rewriting bullets with quantified outcomes and stronger verbs…',
  'Normalizing formatting for ATS parsers…',
  'Reducing ambiguity and tightening language…',
  'Validating consistency (titles, dates, tech stack)…',
  'Generating structured resume JSON…',
  'Finalizing output for export…',
]

function useInterval(callback, delay) {
  const saved = useRef(callback)
  useEffect(() => { saved.current = callback }, [callback])
  useEffect(() => {
    if (delay == null) return
    const id = setInterval(() => saved.current(), delay)
    return () => clearInterval(id)
  }, [delay])
}

function rand(seed) {
  // Deterministic-ish RNG from seed
  let t = seed + 0x6d2b79f5
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export default function AIProcessingLoader({ jobDescriptionLength = 0, resumeTextLength = 0 }) {
  const start = useMemo(() => Date.now(), [])
  const [now, setNow] = useState(Date.now())
  const [feed, setFeed] = useState(() => [])
  const [tipIdx, setTipIdx] = useState(0)
  const [stream, setStream] = useState('')
  const [score, setScore] = useState(18)

  const particles = useMemo(() => {
    const count = 26
    return Array.from({ length: count }).map((_, i) => {
      const x = rand(i * 11 + 2) * 100
      const y = rand(i * 11 + 9) * 100
      const s = 0.6 + rand(i * 13 + 7) * 1.6
      const d = 2.8 + rand(i * 17 + 1) * 3.4
      const o = 0.18 + rand(i * 19 + 5) * 0.22
      return { i, x, y, s, d, o }
    })
  }, [])

  const stageIdx = useMemo(() => {
    const elapsed = Math.max(0, now - start)
    // 6 stages, ~10s cinematic loop; keep moving even if slower/faster
    const t = (elapsed % 12000) / 12000
    return Math.min(STAGES.length - 1, Math.floor(t * STAGES.length))
  }, [now, start])

  const activeStage = STAGES[stageIdx]

  const streamTemplate = useMemo(() => {
    const jd = Math.max(0, jobDescriptionLength)
    const rt = Math.max(0, resumeTextLength)
    const hints = [
      `Resume tokens: ~${Math.max(220, Math.floor(rt / 3))}`,
      `JD tokens: ~${Math.max(180, Math.floor(jd / 3))}`,
      'Vectorizing skills and responsibilities…',
      'Computing keyword coverage and seniority fit…',
      'Generating rewrite candidates…',
      'Selecting best bullet variants for ATS…',
      'Summarizing alignment and missing skills…',
      'Preparing structured output…',
    ]
    return [
      'SYSTEM: JobMailer AI Resume Studio',
      'STATUS: ANALYSIS PIPELINE ONLINE',
      '',
      ...hints.map((h) => `• ${h}`),
      '',
      'OUTPUT STREAM:',
      '— matchScore: [calculating]',
      '— matchedSkills: [extracting]',
      '— missingSkills: [extracting]',
      '— suggestions: [rewriting bullets]',
      '— summary: [composing]',
      '',
      '…',
    ].join('\n')
  }, [jobDescriptionLength, resumeTextLength])

  useInterval(() => setNow(Date.now()), 120)

  useInterval(() => {
    setTipIdx((i) => (i + 1) % TIPS.length)
  }, 3200)

  useInterval(() => {
    setFeed((prev) => {
      const next = [...prev]
      const pick = FEED_POOL[Math.floor(Math.random() * FEED_POOL.length)]
      const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      next.unshift({ id: `${Date.now()}-${Math.random()}`, ts, text: pick })
      return next.slice(0, 7)
    })
  }, 700)

  useInterval(() => {
    setStream((s) => {
      if (s.length >= streamTemplate.length) return s
      const step = 3 + Math.floor(Math.random() * 6)
      return streamTemplate.slice(0, Math.min(streamTemplate.length, s.length + step))
    })
  }, 80)

  useInterval(() => {
    setScore((v) => {
      const target = 86
      const bump = 1 + Math.floor(Math.random() * 3)
      return Math.min(target, v + bump)
    })
  }, 420)

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      {/* Holographic background */}
      <div className="absolute inset-0">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-40"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.55) 0%, rgba(99,102,241,0) 70%)' }}
        />
        <div className="absolute -bottom-28 -right-24 w-80 h-80 rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.55) 0%, rgba(168,85,247,0) 70%)' }}
        />
        <div className="absolute inset-0 opacity-[0.10]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* Particles */}
      <div className="absolute inset-0">
        {particles.map((p) => (
          <motion.div
            key={p.i}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${6 * p.s}px`,
              height: `${6 * p.s}px`,
              opacity: p.o,
              background: 'linear-gradient(135deg, rgba(99,102,241,1), rgba(168,85,247,1))',
              filter: 'blur(0.2px)',
            }}
            animate={{
              y: [0, -14, 0],
              x: [0, 10, 0],
              opacity: [p.o, p.o + 0.16, p.o],
            }}
            transition={{ duration: p.d, repeat: Infinity, ease: 'easeInOut', delay: (p.i % 6) * 0.2 }}
          />
        ))}
      </div>

      <div className="relative p-5 sm:p-6">
        {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-2xl grid place-items-center border border-white/10 bg-white/5">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                >
                  <Sparkles size={16} className="text-brand-400" />
                </motion.div>
              </div>
              <div className="min-w-0">
                <p className="text-white font-semibold text-sm">AI Analysis in Progress</p>
                <p className="text-xs text-slate-500 mt-0.5">Neural pipeline active · inference + optimization</p>
              </div>
            </div>
          </div>

          {/* Score uplift */}
          <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">ATS Score Uplift</p>
            <div className="flex items-end gap-2 mt-1">
              <motion.p
                key={score}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold tabular-nums"
                style={{
                  background: 'linear-gradient(90deg, #6366f1, #a855f7, #22c55e)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {score}%
              </motion.p>
              <p className="text-xs text-slate-500 pb-1">optimizing…</p>
            </div>
            <div className="mt-2 flex gap-1.5">
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="h-1.5 w-3 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.06)' }}
                  animate={{
                    backgroundColor:
                      i < Math.floor((score / 100) * 12)
                        ? ['rgba(99,102,241,0.45)', 'rgba(168,85,247,0.55)', 'rgba(34,197,94,0.45)']
                        : 'rgba(255,255,255,0.06)',
                  }}
                  transition={{ duration: 1.2, repeat: i < Math.floor((score / 100) * 12) ? Infinity : 0, ease: 'easeInOut', delay: i * 0.03 }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Stage + Tip */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-5">
          {/* Stages */}
          <div className="lg:col-span-1">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">Processing Stages</p>
            <div className="space-y-2">
              {STAGES.map((s, idx) => {
                const Icon = s.icon
                const active = idx === stageIdx
                const done = idx < stageIdx
                return (
                  <div
                    key={s.key}
                    className={`relative overflow-hidden rounded-xl border px-3 py-2.5 ${
                      active
                        ? 'border-brand-500/30 bg-brand-500/10'
                        : done
                          ? 'border-emerald-500/20 bg-emerald-500/10'
                          : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    {active ? (
                      <motion.div
                        className="absolute inset-0 opacity-40"
                        style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0), rgba(99,102,241,0.25), rgba(168,85,247,0))' }}
                        animate={{ x: ['-40%', '40%'] }}
                        transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    ) : null}
                    <div className="relative flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg grid place-items-center border border-white/10 bg-black/10">
                        <Icon size={14} className={active ? 'text-brand-300' : done ? 'text-emerald-300' : 'text-slate-400'} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${active ? 'text-white' : done ? 'text-emerald-200' : 'text-slate-300'}`}>
                          {s.label}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {active ? 'running…' : done ? 'complete' : 'queued'}
                        </p>
                      </div>
                      {active ? (
                        <motion.div
                          className="ml-auto w-2.5 h-2.5 rounded-full"
                          animate={{ opacity: [0.25, 1, 0.25], scale: [0.9, 1.25, 0.9] }}
                          transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
                          style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7)' }}
                        />
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Stream */}
          <div className="lg:col-span-1">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">Live Output Stream</p>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <pre className="text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap font-mono">
                {stream}
                <motion.span
                  className="inline-block w-2"
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                >
                  ▍
                </motion.span>
              </pre>
            </div>
          </div>

          {/* Activity feed + tip */}
          <div className="lg:col-span-1 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">AI Activity Feed</p>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
                <div className="px-3 py-2 border-b border-white/10 bg-black/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu size={14} className="text-brand-400" />
                    <p className="text-xs text-white font-semibold">Inference logs</p>
                  </div>
                  <motion.div
                    className="w-2.5 h-2.5 rounded-full"
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ background: 'rgba(34,197,94,0.9)' }}
                    title="online"
                  />
                </div>
                <div className="p-3 space-y-2">
                  <AnimatePresence initial={false}>
                    {feed.map((f) => (
                      <motion.div
                        key={f.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-[11px] text-slate-300 flex gap-2"
                      >
                        <span className="text-slate-600 tabular-nums shrink-0">{f.ts}</span>
                        <span className="min-w-0">{f.text}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/10 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Quote size={14} className="text-brand-400" />
                <p className="text-xs font-semibold text-white">AI tip</p>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={tipIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="text-xs text-slate-300 leading-relaxed"
                >
                  {TIPS[tipIdx]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Pulse rings */}
        <div className="absolute -bottom-14 left-1/2 -translate-x-1/2 pointer-events-none">
          <motion.div
            className="w-72 h-72 rounded-full border border-brand-500/20"
            animate={{ scale: [0.9, 1.15], opacity: [0.15, 0] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.div
            className="absolute inset-0 w-72 h-72 rounded-full border border-purple-500/20"
            animate={{ scale: [0.82, 1.05], opacity: [0.18, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 0.35 }}
          />
        </div>
      </div>
    </div>
  )
}

