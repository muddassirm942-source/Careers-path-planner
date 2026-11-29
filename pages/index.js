import Head from 'next/head'
import { useState, useRef, useEffect } from 'react'
import SplashScreen from '../components/SplashScreen'

// ─── Preset skills for quick selection (all start unselected) ────────────────
const DEFAULT_SKILLS = [
  'Python', 'SQL', 'Git', 'Data Analysis', 'Figma',
  'Excel', 'React', 'Public Speaking', 'Java', 'Machine Learning'
]

// ─── Industry interest options (all start unselected) ───────────────────────
const INTEREST_OPTIONS = [
  { label: 'Artificial Intelligence & Machine Learning', desc: 'LLMs, neural networks & autonomous agents' },
  { label: 'Product Design & UX', desc: 'Design systems, user testing & interaction' },
  { label: 'FinTech & Trading', desc: 'Payments, algorithmic markets & DeFi' },
  { label: 'Sustainability & CleanTech', desc: 'Renewables, carbon footprint & smart grid' },
  { label: 'Healthcare Innovation & BioTech', desc: 'Diagnostics, telehealth & genomics data', wide: true },
  { label: 'Cybersecurity & Cloud', desc: 'Threat mitigation, infrastructure & DevOps' },
]

// ─── Quick role suggestions (filling the input on tap) ─────────────────────
const ROLE_SUGGESTIONS = [
  'Associate Product Manager',
  'Data Scientist / ML Engineer',
  'Frontend Software Engineer',
  'UX Researcher',
  'Cloud / DevOps Engineer',
]

// ─── Validation helper ───────────────────────────────────────────────────────
function validateInputs({ education, skills, interests, targetCareer, hoursPerWeek }) {
  const errors = {}

  if (!education || !education.trim()) {
    errors.education = 'Please enter your current degree or year of study (e.g. B.Tech CSE, 2nd year).'
  } else if (education.trim().length > 500) {
    errors.education = 'Education must be 500 characters or fewer.'
  }

  if (!skills || !skills.trim()) {
    errors.skills = 'Please select or add at least one current skill.'
  } else if (skills.trim().length > 500) {
    errors.skills = 'Skills must be 500 characters or fewer.'
  }

  if (!interests || !interests.trim()) {
    errors.interests = 'Please select or describe at least one industry interest.'
  } else if (interests.trim().length > 500) {
    errors.interests = 'Interests must be 500 characters or fewer.'
  }

  if (!targetCareer || !targetCareer.trim()) {
    errors.targetCareer = 'Please enter your target career or role.'
  } else if (targetCareer.trim().length > 500) {
    errors.targetCareer = 'Target career must be 500 characters or fewer.'
  }

  const h = Number(hoursPerWeek)
  if (hoursPerWeek === '' || hoursPerWeek === undefined || hoursPerWeek === null) {
    errors.hoursPerWeek = 'Please enter available study/project hours per week (1 to 40).'
  } else if (isNaN(h) || h < 1 || h > 40) {
    errors.hoursPerWeek = 'Hours must be a number between 1 and 40.'
  }

  return errors
}

export default function CareerPathPlanner() {
  // ── Splash screen state ───────────────────────────────────────
  const [showSplash, setShowSplash] = useState(true);

  // ── Views: 'form' | 'loading' | 'results' | 'error' ───────────────
  const [view, setView] = useState('form')

  // ── Form State (All start strictly empty as required) ─────────────────────
  const [education, setEducation]               = useState('')
  const [selectedSkills, setSelectedSkills]     = useState([])
  const [customSkills, setCustomSkills]         = useState([])
  const [customSkillInput, setCustomSkillInput] = useState('')
  const [selectedInterests, setSelectedInterests] = useState([])
  const [interestsFreeText, setInterestsFreeText] = useState('')
  const [targetCareer, setTargetCareer]         = useState('')
  const [hoursPerWeek, setHoursPerWeek]         = useState('')
  const [fieldErrors, setFieldErrors]           = useState({})
  const [formAlert, setFormAlert]               = useState('')

  // ── Results & Error State ─────────────────────────────────────────────────
  const [planResult, setPlanResult]             = useState(null)
  const [errorMessage, setErrorMessage]         = useState('')

  const formTopRef = useRef(null)
  const abortControllerRef = useRef(null)

  // ── Combined strings for backend ──────────────────────────────────────────
  const combinedSkills = [...selectedSkills, ...customSkills].join(', ')
  const combinedInterests = [
    ...selectedInterests,
    ...(interestsFreeText.trim() ? [interestsFreeText.trim()] : [])
  ].join(', ')

  // ── Skill Toggle ──────────────────────────────────────────────────────────
  function togglePresetSkill(skill) {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    )
    if (fieldErrors.skills) {
      setFieldErrors(prev => ({ ...prev, skills: undefined }))
      setFormAlert('')
    }
  }

  // ── Custom Skill Add ──────────────────────────────────────────────────────
  function addCustomSkill() {
    const trimmed = customSkillInput.trim()
    if (!trimmed) return
    if (!customSkills.includes(trimmed) && !selectedSkills.includes(trimmed)) {
      setCustomSkills(prev => [...prev, trimmed])
    }
    setCustomSkillInput('')
    if (fieldErrors.skills) {
      setFieldErrors(prev => ({ ...prev, skills: undefined }))
      setFormAlert('')
    }
  }

  // ── Custom Skill Remove ───────────────────────────────────────────────────
  function removeCustomSkill(skillToRemove) {
    setCustomSkills(prev => prev.filter(s => s !== skillToRemove))
  }

  // ── Interest Toggle ───────────────────────────────────────────────────────
  function toggleInterest(label) {
    setSelectedInterests(prev =>
      prev.includes(label) ? prev.filter(i => i !== label) : [...prev, label]
    )
    if (fieldErrors.interests) {
      setFieldErrors(prev => ({ ...prev, interests: undefined }))
      setFormAlert('')
    }
  }

  // ── Role Select ───────────────────────────────────────────────────────────
  function selectSuggestedRole(role) {
    setTargetCareer(role)
    if (fieldErrors.targetCareer) {
      setFieldErrors(prev => ({ ...prev, targetCareer: undefined }))
      setFormAlert('')
    }
  }

  // ── Cancel Generation Handler ─────────────────────────────────────────────
  function handleCancelGeneration() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setView('form')
    setFormAlert('Plan generation was cancelled. Your entered information is preserved below.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Form Submit ───────────────────────────────────────────────────────────
  async function handleFormSubmit(e) {
    e.preventDefault()

    const errors = validateInputs({
      education,
      skills: combinedSkills,
      interests: combinedInterests,
      targetCareer,
      hoursPerWeek,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setFormAlert('Please complete the highlighted fields below so we can create your personalised plan.')
      formTopRef.current?.scrollIntoView({ behavior: 'smooth' })
      return
    }

    setFieldErrors({})
    setFormAlert('')
    setView('loading')
    window.scrollTo({ top: 0, behavior: 'smooth' })

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          education: education.trim(),
          skills: combinedSkills,
          interests: combinedInterests,
          targetCareer: targetCareer.trim(),
          hoursPerWeek: Number(hoursPerWeek),
        }),
      })

      const data = await response.json()
      abortControllerRef.current = null

      if (!response.ok) {
        setErrorMessage(data.error || 'Unable to build your plan right now. Please try again.')
        setView('error')
        return
      }

      setPlanResult(data)
      setView('results')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (err.name === 'AbortError') {
        // User deliberately clicked Cancel; do not show error view
        return
      }
      setErrorMessage('Could not connect to the career planner service. Please check your internet connection.')
      setView('error')
    }
  }

  // ── Start Over ────────────────────────────────────────────────────────────
  function handleStartOver() {
    setView('form')
    setPlanResult(null)
    setErrorMessage('')
    setFieldErrors({})
    setFormAlert('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <Head>
        <title>Career Path Planner — AI-Powered Roadmaps for Students</title>
        <meta name="description" content="Personalized career roadmaps, skill gap analysis, and week-by-week actions tailored to your college journey." />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-physical-texture text-[#0f172a] antialiased selection:bg-[#3525cd] selection:text-white">
        
        {/* ── Intro Splash Animation ── */}
        {showSplash && (
          <SplashScreen onStart={() => setShowSplash(false)} />
        )}

        {/* ── View Router ── */}
        {view === 'form' && (
          <IntakeFormView
            formTopRef={formTopRef}
            formAlert={formAlert}
            education={education} setEducation={setEducation}
            selectedSkills={selectedSkills}
            customSkills={customSkills}
            customSkillInput={customSkillInput} setCustomSkillInput={setCustomSkillInput}
            togglePresetSkill={togglePresetSkill}
            addCustomSkill={addCustomSkill}
            removeCustomSkill={removeCustomSkill}
            selectedInterests={selectedInterests}
            toggleInterest={toggleInterest}
            interestsFreeText={interestsFreeText} setInterestsFreeText={setInterestsFreeText}
            targetCareer={targetCareer} setTargetCareer={setTargetCareer}
            hoursPerWeek={hoursPerWeek} setHoursPerWeek={setHoursPerWeek}
            fieldErrors={fieldErrors} setFieldErrors={setFieldErrors}
            selectSuggestedRole={selectSuggestedRole}
            onSubmit={handleFormSubmit}
          />
        )}

        {view === 'loading' && (
          <SkeletonShimmerView
            targetCareer={targetCareer}
            hoursPerWeek={hoursPerWeek}
            onCancel={handleCancelGeneration}
          />
        )}

        {view === 'results' && planResult && (
          <ResultsView
            result={planResult}
            targetCareer={targetCareer}
            hoursPerWeek={hoursPerWeek}
            onStartOver={handleStartOver}
          />
        )}

        {view === 'error' && (
          <ErrorFeedbackView
            message={errorMessage}
            onRetry={handleStartOver}
          />
        )}
      </div>
    </>
  )
}

// ════════════════════════════════════════════════════════════════════════════
//  1. FORM INTAKE VIEW (Clean, High Contrast, Tactile Texture)
// ════════════════════════════════════════════════════════════════════════════
function IntakeFormView({
  formTopRef,
  formAlert,
  education, setEducation,
  selectedSkills,
  customSkills,
  customSkillInput, setCustomSkillInput,
  togglePresetSkill,
  addCustomSkill,
  removeCustomSkill,
  selectedInterests,
  toggleInterest,
  interestsFreeText, setInterestsFreeText,
  targetCareer, setTargetCareer,
  hoursPerWeek, setHoursPerWeek,
  fieldErrors, setFieldErrors,
  selectSuggestedRole,
  onSubmit,
}) {
  const allSkillsChosen = [...selectedSkills, ...customSkills].length > 0
  const hasSkillError = fieldErrors.skills && !allSkillsChosen

  const allInterestsChosen = selectedInterests.length > 0 || interestsFreeText.trim().length > 0
  const hasInterestError = fieldErrors.interests && !allInterestsChosen

  return (
    <>
      {/* Top Navbar with Subtle Indigo-to-Teal Accent */}
      <header className="w-full bg-white/90 backdrop-blur-md sticky top-0 z-40 border-b border-[#e2e8f0]/80 shadow-xs">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-md shadow-indigo-500/20 flex-shrink-0">
              <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[#0f172a] block leading-none" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Career Path Planner
              </span>
              <span className="text-[11px] text-[#475569] font-medium block mt-0.5">
                For College Students
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006b5f] bg-[#6df5e1]/20 border border-[#006b5f]/20 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#006b5f] animate-pulse"></span>
              AI Intake Ready
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col items-center" ref={formTopRef}>
        
        {/* Progress Tracker Pill */}
        <div className="w-full max-w-xl mb-6">
          <div className="bg-white border border-[#cbd5e1] rounded-full px-4 py-2.5 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3525cd] animate-pulse flex-shrink-0" />
              <span className="text-xs font-bold text-[#0f172a] truncate" style={{ fontFamily: 'Inter' }}>
                Step 1: Your Academic Baseline & Ambition
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[11px] font-semibold text-[#475569]">~2 min</span>
              <div className="w-16 bg-[#e2e8f0] h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-[#2100bf] to-[#006b5f] h-full rounded-full" style={{ width: '40%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Hero Section Header */}
        <div className="text-center max-w-2xl mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] mb-2.5 tracking-tight leading-tight" style={{ fontFamily: 'Epilogue, Plus Jakarta Sans' }}>
            Chart your path from college to career 🚀
          </h1>
          <p className="text-sm sm:text-base text-[#334155] leading-relaxed" style={{ fontFamily: 'Inter' }}>
            Fill in your background below. Our AI analyzes industry standards to identify your strengths, highlight skill gaps, and build a tailored weekly roadmap.
          </p>
        </div>

        {/* Friendly Submission Error Notice if Empty */}
        {formAlert && (
          <div className="w-full mb-6 p-4 rounded-2xl bg-red-50 border border-red-300 flex items-start gap-3 shadow-xs animate-card-enter">
            <span className="material-symbols-outlined text-red-600 text-xl flex-shrink-0 mt-0.5">info</span>
            <div className="flex-1 text-sm text-red-800 font-medium">
              {formAlert}
            </div>
          </div>
        )}

        {/* Form Card (Pristine White with tactile shadow) */}
        <div className="w-full bg-white rounded-3xl border border-[#cbd5e1]/80 shadow-xl shadow-indigo-950/5 p-6 sm:p-10">
          <form className="space-y-9" onSubmit={onSubmit} noValidate>

            {/* ── 1. Education ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#e2e8f0]">
                <span className="w-7 h-7 rounded-lg bg-[#e2dfff] flex items-center justify-center text-[#2100bf] font-bold">
                  <span className="material-symbols-outlined text-sm">school</span>
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                  1. Academic Background
                </h2>
              </div>
              <label className="block text-xs sm:text-sm font-semibold text-[#1e293b]" htmlFor="education-field">
                Degree, Major &amp; Current Year
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b] text-lg pointer-events-none">history_edu</span>
                <input
                  id="education-field"
                  type="text"
                  value={education}
                  onChange={e => {
                    setEducation(e.target.value)
                    if (fieldErrors.education) setFieldErrors(p => ({ ...p, education: undefined }))
                  }}
                  placeholder="e.g. B.Tech CSE, 2nd year"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border ${
                    fieldErrors.education ? 'border-red-500 bg-red-50/50 field-error' : 'border-[#cbd5e1] bg-[#f8fafc]'
                  } text-[#0f172a] text-sm placeholder:text-[#94a3b8] focus:border-[#3525cd] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20 outline-none transition-all font-medium`}
                />
              </div>
              {fieldErrors.education && (
                <p className="text-xs text-red-700 font-semibold flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-sm text-red-600">error</span>
                  {fieldErrors.education}
                </p>
              )}
            </div>

            {/* ── 2. Current Skills ── */}
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#e2e8f0]">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#e2dfff] flex items-center justify-center text-[#2100bf] font-bold">
                    <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                    2. Current Skills
                  </h2>
                </div>
                <span className="text-xs text-[#475569] font-medium">Tap to select or add custom</span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                Choose any technical or soft skills you have practiced, or type custom ones below.
              </p>

              {/* Preset Skill Badges */}
              <div className="flex flex-wrap gap-2 pt-1">
                {DEFAULT_SKILLS.map(skill => {
                  const active = selectedSkills.includes(skill)
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => togglePresetSkill(skill)}
                      className={`option-chip px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                        active
                          ? 'border-[#2100bf] bg-[#2100bf] text-white shadow-xs'
                          : 'border-[#cbd5e1] bg-[#f8fafc] text-[#1e293b] hover:bg-[#eef2ff] hover:border-[#3b2fd9]'
                      }`}
                    >
                      <span className="pointer-events-none">{skill}</span>
                      <span className="material-symbols-outlined text-xs pointer-events-none">{active ? 'check' : 'add'}</span>
                    </button>
                  )
                })}
                {/* Custom User Added Skills */}
                {customSkills.map(skill => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => removeCustomSkill(skill)}
                    className="option-chip px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border border-[#006b5f] bg-[#006b5f] hover:bg-red-600 hover:border-red-600 text-white shadow-xs cursor-pointer transition-all group"
                    title="Tap to remove skill"
                  >
                    <span className="pointer-events-none">{skill}</span>
                    <span className="material-symbols-outlined text-xs group-hover:scale-110 transition-transform pointer-events-none">close</span>
                  </button>
                ))}
              </div>

              {/* Custom Skill Input */}
              <div className="relative pt-1">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b] text-lg pointer-events-none">add_circle</span>
                <input
                  type="text"
                  value={customSkillInput}
                  onChange={e => setCustomSkillInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomSkill()
                    }
                  }}
                  placeholder="e.g. React, C++, Tableau, Communication..."
                  className="w-full pl-10 pr-20 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-[#0f172a] text-sm placeholder:text-[#94a3b8] focus:border-[#3525cd] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20 outline-none transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#e0e7ff] hover:bg-[#c7d2fe] text-[#2100bf] text-xs font-bold rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>

              {hasSkillError && (
                <p className="text-xs text-red-700 font-semibold flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-sm text-red-600">error</span>
                  {fieldErrors.skills}
                </p>
              )}
            </div>

            {/* ── 3. Interests ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#e2e8f0]">
                <span className="w-7 h-7 rounded-lg bg-[#e2dfff] flex items-center justify-center text-[#2100bf] font-bold">
                  <span className="material-symbols-outlined text-sm">interests</span>
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                  3. Industries &amp; Interests
                </h2>
              </div>
              <p className="text-xs text-[#475569]">Select domains that excite you or describe them in your own words.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {INTEREST_OPTIONS.map(opt => {
                  const checked = selectedInterests.includes(opt.label)
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => toggleInterest(opt.label)}
                      className={`relative flex items-center p-3.5 rounded-xl cursor-pointer select-none text-left transition-all ${
                        opt.wide ? 'sm:col-span-2' : ''
                      } ${
                        checked
                          ? 'border-2 border-[#2100bf] bg-[#eef2ff] shadow-xs ring-1 ring-[#2100bf]/20'
                          : 'border border-[#cbd5e1] bg-[#f8fafc] hover:border-[#94a3b8] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center mr-3 flex-shrink-0 transition-colors pointer-events-none ${
                        checked ? 'bg-[#2100bf] text-white shadow-xs' : 'border-2 border-[#94a3b8] bg-white'
                      }`}>
                        {checked && (
                          <span className="material-symbols-outlined text-[14px] font-bold leading-none pointer-events-none">check</span>
                        )}
                      </div>
                      <div className="flex flex-col pointer-events-none">
                        <span className="text-xs sm:text-sm font-bold text-[#0f172a]">{opt.label}</span>
                        <span className="text-[11px] text-[#475569]">{opt.desc}</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Free-text Interest Field */}
              <div className="relative pt-1">
                <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-[#64748b] text-lg pointer-events-none">edit_note</span>
                <textarea
                  rows={2}
                  value={interestsFreeText}
                  onChange={e => {
                    setInterestsFreeText(e.target.value)
                    if (fieldErrors.interests) setFieldErrors(p => ({ ...p, interests: undefined }))
                  }}
                  placeholder="e.g. I am passionate about building clean user experiences and autonomous AI agents..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-[#0f172a] text-sm placeholder:text-[#94a3b8] focus:border-[#3525cd] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20 outline-none transition-all resize-none font-medium"
                />
              </div>

              {hasInterestError && (
                <p className="text-xs text-red-700 font-semibold flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-sm text-red-600">error</span>
                  {fieldErrors.interests}
                </p>
              )}
            </div>

            {/* ── 4. Target Career Role ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#e2e8f0]">
                <span className="w-7 h-7 rounded-lg bg-[#e2dfff] flex items-center justify-center text-[#2100bf] font-bold">
                  <span className="material-symbols-outlined text-sm">flag</span>
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                  4. Target Career
                </h2>
              </div>
              <label className="block text-xs sm:text-sm font-semibold text-[#1e293b]" htmlFor="career-input">
                What role are you targeting right now?
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b] text-lg pointer-events-none">search</span>
                <input
                  id="career-input"
                  type="text"
                  value={targetCareer}
                  onChange={e => {
                    setTargetCareer(e.target.value)
                    if (fieldErrors.targetCareer) setFieldErrors(p => ({ ...p, targetCareer: undefined }))
                  }}
                  placeholder="e.g. Associate Product Manager, Data Scientist..."
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border ${
                    fieldErrors.targetCareer ? 'border-red-500 bg-red-50/50 field-error' : 'border-[#cbd5e1] bg-[#f8fafc]'
                  } text-[#0f172a] text-sm placeholder:text-[#94a3b8] focus:border-[#3525cd] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20 outline-none transition-all font-semibold`}
                />
              </div>

              {/* Quick Suggestion Pills */}
              <div className="flex flex-wrap gap-2 pt-1 items-center">
                <span className="text-xs text-[#475569] font-medium">Quick suggestions:</span>
                {ROLE_SUGGESTIONS.map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => selectSuggestedRole(role)}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-colors font-medium ${
                      targetCareer === role
                        ? 'bg-[#2100bf] text-white border-transparent'
                        : 'bg-[#f1f5f9] border-[#cbd5e1] text-[#334155] hover:bg-[#e2e8f0]'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>

              {fieldErrors.targetCareer && (
                <p className="text-xs text-red-700 font-semibold flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-sm text-red-600">error</span>
                  {fieldErrors.targetCareer}
                </p>
              )}
            </div>

            {/* ── 5. Hours Per Week ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#e2e8f0]">
                <span className="w-7 h-7 rounded-lg bg-[#e2dfff] flex items-center justify-center text-[#2100bf] font-bold">
                  <span className="material-symbols-outlined text-sm">schedule</span>
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                  5. Available Weekly Dedication
                </h2>
              </div>
              <p className="text-xs text-[#475569]">
                Hours you can dedicate each week toward projects and preparation outside classes (between 1 and 40).
              </p>

              {/* Preset Commitment Tiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {[
                  { label: '5-10 hrs/week', sub: 'Light & Steady', val: '8' },
                  { label: '10-15 hrs/week', sub: 'Recommended ⭐', val: '12', rec: true },
                  { label: '15-20 hrs/week', sub: 'Intensive Fast-Track', val: '18' },
                ].map(item => {
                  const selected = hoursPerWeek === item.val
                  return (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => {
                        setHoursPerWeek(item.val)
                        if (fieldErrors.hoursPerWeek) setFieldErrors(p => ({ ...p, hoursPerWeek: undefined }))
                      }}
                      className={`flex flex-col items-center justify-center text-center p-3.5 rounded-2xl cursor-pointer transition-all ${
                        selected
                          ? 'border-2 border-[#2100bf] bg-[#eef2ff] shadow-xs ring-1 ring-[#2100bf]/20'
                          : 'border border-[#cbd5e1] bg-[#f8fafc] hover:border-[#94a3b8] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mb-1.5 transition-colors ${
                        selected ? 'border-[#2100bf] bg-[#2100bf]' : 'border-[#94a3b8] bg-white'
                      }`}>
                        {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-[#0f172a]">{item.label}</span>
                      <span className={`text-[11px] font-semibold mt-0.5 ${item.rec ? 'text-[#2100bf]' : 'text-[#64748b]'}`}>
                        {item.sub}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Manual numeric input */}
              <div className="flex items-center gap-3 pt-2">
                <span className="text-xs font-semibold text-[#334155]">Or enter exact hours:</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={hoursPerWeek}
                  onChange={e => {
                    setHoursPerWeek(e.target.value)
                    if (fieldErrors.hoursPerWeek) setFieldErrors(p => ({ ...p, hoursPerWeek: undefined }))
                  }}
                  placeholder="e.g. 10"
                  className={`w-24 px-3 py-2 rounded-xl border ${
                    fieldErrors.hoursPerWeek ? 'border-red-500 bg-red-50/50 field-error' : 'border-[#cbd5e1] bg-[#f8fafc]'
                  } text-[#0f172a] text-sm font-bold text-center placeholder:text-[#94a3b8] focus:border-[#3525cd] focus:bg-white outline-none`}
                />
                <span className="text-xs font-semibold text-[#475569]">hrs / week (1 – 40)</span>
              </div>

              {fieldErrors.hoursPerWeek && (
                <p className="text-xs text-red-700 font-semibold flex items-center gap-1.5 mt-1">
                  <span className="material-symbols-outlined text-sm text-red-600">error</span>
                  {fieldErrors.hoursPerWeek}
                </p>
              )}
            </div>

            {/* ── Submit Button with Indigo-to-Violet Gradient and Soft Shadow ── */}
            <div className="pt-4 flex flex-col items-center gap-4">
              <button
                type="submit"
                className="w-full sm:w-auto sm:min-w-[340px] px-8 py-4 rounded-xl bg-gradient-to-r from-[#3730a3] via-[#4338ca] to-[#7c3aed] hover:from-[#312e81] hover:via-[#3730a3] hover:to-[#6d28d9] text-white font-bold text-base sm:text-lg shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all flex items-center justify-center gap-3 group cursor-pointer"
                style={{ fontFamily: 'Plus Jakarta Sans' }}
              >
                <span>Get my plan</span>
                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </button>

              {/* Trust & Privacy Guarantee Badges */}
              <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-4 py-2 px-4 rounded-full bg-[#f1f5f9] text-[#334155] text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-[#006b5f]">
                  <span className="material-symbols-outlined text-sm">lock</span>
                  100% Free &amp; Private
                </span>
                <span className="text-[#cbd5e1] hidden sm:inline">•</span>
                <span className="flex items-center gap-1.5 text-[#b45309]">
                  <span className="material-symbols-outlined text-sm">bolt</span>
                  Instant Gemini AI Generation
                </span>
                <span className="text-[#cbd5e1] hidden sm:inline">•</span>
                <span className="flex items-center gap-1.5 text-[#2100bf]">
                  <span className="material-symbols-outlined text-sm">verified</span>
                  Zero generic roadmap templates
                </span>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-xs text-[#64748b] font-medium">
          <p>© 2026 Career Path Planner. Designed for college students.</p>
        </footer>
      </main>
    </>
  )
}

// ════════════════════════════════════════════════════════════════════════════
//  2. SKELETON SHIMMER VIEW (Triggered immediately after tapping Plan)
// ════════════════════════════════════════════════════════════════════════════
function SkeletonShimmerView({ targetCareer, hoursPerWeek, onCancel }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="min-h-screen flex justify-center pb-28">
      <main className="w-full max-w-[420px] sm:max-w-[480px] min-h-screen flex flex-col relative">

        {/* Top Header with Indigo-to-Teal Gradient */}
        <header className="w-full bg-gradient-to-b from-[#2100bf] via-[#3b2fd9] to-[#006b5f] text-white pt-4 pb-6 px-4 rounded-b-2xl shadow-md">
          <nav className="flex items-center justify-between h-11 w-full mb-3">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-white/70 text-lg">hourglass_top</span>
            </div>
            <h1 className="font-bold text-base tracking-tight text-center text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Career Path Planner
            </h1>
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <span className="spinner" />
            </div>
          </nav>

          {/* Active Plan Baseline Shimmer */}
          <div className="bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/20 shadow-xs">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/15">
              <span className="text-[11px] uppercase tracking-wider text-white/90 font-bold">
                Synthesizing Plan
              </span>
              <span className="text-[11px] text-[#71f8e4] bg-[#006b5f]/60 px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#71f8e4] animate-ping"></span>
                Processing ({seconds}s)
              </span>
            </div>
            <dl className="space-y-2">
              <div className="flex items-center justify-between">
                <dt className="text-xs text-white/80 font-medium">Target Career</dt>
                <dd className="text-xs text-white font-bold">{targetCareer || 'Target Role'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-white/80 font-medium">Weekly Commitment</dt>
                <dd className="text-xs text-white font-semibold">{hoursPerWeek ? `${hoursPerWeek} hrs/week` : 'Flexible'}</dd>
              </div>
            </dl>
          </div>
        </header>

        {/* Friendly Progressive Loading Banner & Timing Alert */}
        <div className="px-4 mt-3 mb-2 space-y-2">
          <div className="bg-white rounded-xl p-3 border border-[#cbd5e1] shadow-xs flex items-center gap-3">
            <span className="spinner border-t-[#2100bf] border-[#e2e8f0]" style={{ width: '18px', height: '18px' }} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#0f172a] truncate">Analyzing your skills and background...</p>
              <p className="text-[11px] text-[#475569]">Generating custom roadmap with Gemini AI ({seconds}s)</p>
            </div>
          </div>

          {/* Calibrating Notice if Taking Extra Time */}
          {seconds >= 4 && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 shadow-xs animate-card-enter">
              <span className="material-symbols-outlined text-amber-700 text-sm flex-shrink-0">timer</span>
              <span className="text-[11px] text-amber-950 font-medium">Calibrating your customized weekly roadmap with Gemini AI...</span>
            </div>
          )}
        </div>

        {/* 3 Shimmer Cards with Unique Gradient Top Borders */}
        <div className="px-4 space-y-4 flex-1">

          {/* SKELETON CARD 1: "Where you stand" */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#2100bf] before:via-[#4b43e7] before:to-[#006b5f]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Where you stand
              </h2>
              <div className="h-5 w-16 rounded-full skeleton-shimmer"></div>
            </div>

            {/* Score Match Skeleton */}
            <div className="border border-[#e2e8f0] rounded-xl p-3.5 bg-[#f8fafc] flex items-center justify-between mb-3.5">
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 rounded-md skeleton-shimmer"></div>
                <div className="h-3 w-24 rounded-md skeleton-shimmer"></div>
              </div>
              <div className="h-9 w-16 rounded-lg skeleton-shimmer"></div>
            </div>

            {/* Strengths Pills Skeleton */}
            <div className="mb-3.5 space-y-2">
              <div className="h-3 w-28 rounded-md skeleton-shimmer"></div>
              <div className="flex flex-wrap gap-2">
                <div className="h-6 w-24 rounded-full skeleton-shimmer"></div>
                <div className="h-6 w-28 rounded-full skeleton-shimmer"></div>
                <div className="h-6 w-20 rounded-full skeleton-shimmer"></div>
              </div>
            </div>

            {/* Summary Text Skeleton */}
            <div className="space-y-2 pt-3 border-t border-[#f1f5f9]">
              <div className="h-3 w-full rounded-md skeleton-shimmer"></div>
              <div className="h-3 w-4/5 rounded-md skeleton-shimmer"></div>
            </div>
          </section>

          {/* SKELETON CARD 2: "Skill gaps" */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#4b43e7] before:via-[#7c3aed] before:to-[#b45309]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Skill gaps
              </h2>
              <div className="h-4 w-24 rounded-md skeleton-shimmer"></div>
            </div>
            <div className="space-y-2.5">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-36 rounded-md skeleton-shimmer"></div>
                    <div className="h-4 w-12 rounded-full skeleton-shimmer"></div>
                  </div>
                  <div className="h-3 w-full rounded-md skeleton-shimmer"></div>
                </div>
              ))}
            </div>
          </section>

          {/* SKELETON CARD 3: "Your weekly roadmap" */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#006b5f] before:via-[#0d9488] before:to-[#2100bf]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Your weekly roadmap
              </h2>
              <div className="h-5 w-16 rounded-full skeleton-shimmer"></div>
            </div>
            <div className="p-3.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-3 mb-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-40 rounded-md skeleton-shimmer"></div>
                <div className="h-3 w-12 rounded-md skeleton-shimmer"></div>
              </div>
              <div className="space-y-2">
                <div className="h-10 rounded-lg bg-white border border-[#e2e8f0] skeleton-shimmer"></div>
                <div className="h-10 rounded-lg bg-white border border-[#e2e8f0] skeleton-shimmer"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-10 rounded-lg bg-[#f8fafc] border border-[#f1f5f9] skeleton-shimmer"></div>
              <div className="h-10 rounded-lg bg-[#f8fafc] border border-[#f1f5f9] skeleton-shimmer"></div>
            </div>
          </section>
        </div>

        {/* ── Fixed Bottom Highlighted Cancel Action Bar ── */}
        <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none pb-4 px-4">
          <div className="w-full max-w-[420px] sm:max-w-[480px] pointer-events-auto">
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-xl shadow-red-600/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer ring-4 ring-red-400/25 hover:ring-red-400/40"
              style={{ fontFamily: 'Plus Jakarta Sans' }}
            >
              <span className="material-symbols-outlined text-[19px] leading-none">cancel</span>
              <span>Cancel generation {seconds > 0 ? `(${seconds}s)` : ''}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
//  3. RESULTS VIEW (Three distinct white cards with unique gradient top borders)
// ════════════════════════════════════════════════════════════════════════════
function ResultsView({ result, targetCareer, hoursPerWeek, onStartOver }) {
  const { whereYouStand, skillGaps, weeklyRoadmap } = result

  return (
    <div className="min-h-screen flex justify-center pb-28">
      <main className="w-full max-w-[420px] sm:max-w-[480px] min-h-screen flex flex-col relative">

        {/* Top App Bar & Header with Indigo-to-Teal Gradient */}
        <header className="w-full bg-gradient-to-b from-[#2100bf] via-[#3b2fd9] to-[#006b5f] text-white pt-4 pb-6 px-4 rounded-b-2xl shadow-md">
          <nav className="flex items-center justify-between h-11 w-full mb-4">
            <button
              type="button"
              onClick={onStartOver}
              aria-label="Go back and edit"
              className="p-2 -ml-2 rounded-full text-white/90 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px] leading-none">arrow_back</span>
            </button>
            <h1 className="font-bold text-base tracking-tight text-center text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Career Path Planner
            </h1>
            <button
              type="button"
              aria-label="Share plan"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: `${targetCareer} Plan`, text: 'Check out my personalized career roadmap!' })
                } else {
                  alert('Career plan link copied to clipboard!')
                }
              }}
              className="p-2 -mr-2 rounded-full text-white/90 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] leading-none">share</span>
            </button>
          </nav>

          {/* Plan Overview Banner */}
          <div className="bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/20 shadow-xs animate-card-enter delay-overview">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/15">
              <span className="text-[11px] uppercase tracking-wider text-white/90 font-bold" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Plan Overview
              </span>
              <span className="text-[11px] text-[#71f8e4] bg-[#006b5f]/60 px-2.5 py-0.5 rounded-full font-bold">
                Active Baseline
              </span>
            </div>
            <dl className="space-y-2">
              <div className="flex items-center justify-between">
                <dt className="text-xs text-white/80 font-medium">Target Career</dt>
                <dd className="text-xs sm:text-sm text-white font-bold tracking-tight truncate ml-2 max-w-[65%] text-right">{targetCareer}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-white/80 font-medium">Weekly Commitment</dt>
                <dd className="text-xs sm:text-sm text-white font-semibold">{hoursPerWeek} hrs/week</dd>
              </div>
            </dl>
          </div>
        </header>

        {/* Main Content Stream: Strictly Three Cards */}
        <div className="px-4 mt-3 space-y-4 flex-1">

          {/* ── CARD 1: "Where you stand" ── */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#2100bf] before:via-[#4b43e7] before:to-[#006b5f] animate-card-enter delay-card-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Epilogue, Plus Jakarta Sans' }}>
                Where you stand
              </h2>
              <span className="text-[11px] text-[#006b5f] bg-[#6df5e1]/25 border border-[#006b5f]/20 font-bold px-2 py-0.5 rounded-full">
                Calculated
              </span>
            </div>

            {/* Match Score Stat */}
            {whereYouStand?.matchScore && (
              <div className="border border-[#cbd5e1]/70 rounded-xl p-3.5 bg-[#f8fafc] flex items-center justify-between mb-3.5">
                <div className="flex flex-col">
                  <span className="text-xs text-[#334155] font-semibold" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                    Target Career Match Score
                  </span>
                  <span className="text-[11px] text-[#64748b]">
                    AI benchmark for your target role
                  </span>
                </div>
                <div className="animate-score-enter">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#2100bf]" style={{ fontFamily: 'Epilogue' }}>
                    {whereYouStand.matchScore}
                  </span>
                </div>
              </div>
            )}

            {/* Core Identified Strengths */}
            {Array.isArray(whereYouStand?.strengths) && whereYouStand.strengths.length > 0 && (
              <div className="mb-3.5">
                <p className="text-xs text-[#334155] mb-2 font-bold" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                  Core Identified Strengths
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {whereYouStand.strengths.map((str, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-xs text-[#006b5f] bg-[#6df5e1]/25 border border-[#4fdbc8]/60 px-2.5 py-1 rounded-full font-bold"
                    >
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      {str}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 2-Sentence Clear Summary */}
            {whereYouStand?.summary && (
              <p className="text-xs text-[#1e293b] leading-relaxed border-t border-[#f1f5f9] pt-3 font-medium">
                {whereYouStand.summary}
              </p>
            )}
          </section>

          {/* ── CARD 2: "Skill gaps" ── */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#4b43e7] before:via-[#7c3aed] before:to-[#b45309] animate-card-enter delay-card-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Epilogue, Plus Jakarta Sans' }}>
                Skill gaps
              </h2>
              <span className="text-xs text-[#475569] font-semibold">
                {skillGaps?.length || 0} prioritized focus areas
              </span>
            </div>

            <div className="space-y-3">
              {Array.isArray(skillGaps) && skillGaps.map((gap, i) => {
                const isHigh = gap.priority?.toLowerCase() === 'high'
                const whyText = gap.whyItMatters || gap.reason
                return (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl border border-amber-200/90 bg-amber-50/60 flex flex-col gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs sm:text-sm font-bold text-[#0f172a]" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                        {gap.skill}
                      </h3>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-extrabold border ${
                        isHigh
                          ? 'text-[#523200] bg-[#ffddb8] border-[#ffb95f]'
                          : 'text-[#653e00] bg-[#ffddb8]/80 border-[#ffb95f]/70'
                      }`}>
                        {gap.priority || 'High'} Priority
                      </span>
                    </div>

                    {whyText && (
                      <p className="text-xs text-[#1e293b] leading-relaxed">
                        <span className="font-bold text-[#92400e]">Why employers look for this: </span>
                        <span>{whyText}</span>
                      </p>
                    )}

                    {gap.howToClose && (
                      <div className="p-2 rounded-lg bg-white/90 border border-emerald-200/80 text-xs text-[#065f46] flex items-start gap-1.5 shadow-xs">
                        <span className="material-symbols-outlined text-[15px] text-[#059669] flex-shrink-0 mt-0.5">lightbulb</span>
                        <div className="leading-snug">
                          <span className="font-bold text-[#047857]">How to bridge this gap: </span>
                          <span className="text-[#0f172a] font-medium">{gap.howToClose}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* ── CARD 3: "Your weekly roadmap" ── */}
          <section className="relative bg-white rounded-xl p-4 shadow-[0_4px_16px_rgba(30,27,58,0.06)] border border-[#e2e8f0] overflow-hidden before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-gradient-to-r before:from-[#006b5f] before:via-[#0d9488] before:to-[#2100bf] animate-card-enter delay-card-3">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-lg font-bold text-[#0f172a]" style={{ fontFamily: 'Epilogue, Plus Jakarta Sans' }}>
                Your weekly roadmap
              </h2>
              <span className="text-xs text-[#2100bf] font-extrabold bg-[#e2dfff] px-2 py-0.5 rounded-full">
                {weeklyRoadmap?.length || 0} Weeks
              </span>
            </div>

            {/* Week 1: Full breakdown with actionable tasks */}
            {weeklyRoadmap && weeklyRoadmap.length > 0 && (
              <div className="border border-[#3b2fd9]/30 rounded-xl p-3.5 bg-[#f8fafc] mb-3.5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs sm:text-sm font-extrabold text-[#2100bf] flex items-center gap-1.5" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                    <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                    Week 1: {weeklyRoadmap[0].theme}
                  </span>
                  <span className="text-xs text-[#475569] font-bold">{hoursPerWeek} hrs</span>
                </div>

                <div className="space-y-2">
                  {(weeklyRoadmap[0].tasks || []).map((task, ti) => (
                    <label
                      key={ti}
                      className="flex items-start gap-2.5 p-2 rounded-lg bg-white border border-[#cbd5e1]/70 cursor-pointer transition-all duration-200 hover:border-[#3525cd]/40"
                    >
                      <input
                        type="checkbox"
                        className="task-checkbox mt-0.5 rounded text-[#2100bf] focus:ring-[#2100bf] border-[#cbd5e1]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="task-title text-xs font-bold text-[#0f172a]">
                            {task.title}
                          </span>
                          {task.hours && (
                            <span className="text-[11px] text-[#475569] font-bold ml-1 flex-shrink-0">{task.hours} hrs</span>
                          )}
                        </div>
                        {task.focus && (
                          <p className="text-[11px] text-[#475569] font-medium">Focus: {task.focus}</p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                {/* Concrete action for this week */}
                {weeklyRoadmap[0].thisWeekAction && (
                  <div className="mt-3.5 p-3 rounded-xl bg-gradient-to-r from-[#2100bf]/10 via-[#3b2fd9]/10 to-[#006b5f]/10 border border-[#2100bf]/25 shadow-xs">
                    <div className="flex items-center gap-1.5 text-xs text-[#2100bf] font-extrabold mb-1">
                      <span className="material-symbols-outlined text-[17px]">flag</span>
                      <span>What to do next (Start today!):</span>
                    </div>
                    <p className="text-xs text-[#0f172a] font-semibold leading-relaxed pl-6">
                      {weeklyRoadmap[0].thisWeekAction}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Subsequent Weeks Accordion */}
            {weeklyRoadmap && weeklyRoadmap.length > 1 && (
              <div className="space-y-2 border-t border-[#f1f5f9] pt-3">
                {weeklyRoadmap.slice(1).map((week, idx) => (
                  <details key={idx} className="group rounded-lg bg-[#f8fafc] border border-[#cbd5e1]/50 overflow-hidden">
                    <summary className="p-3 flex items-center justify-between cursor-pointer list-none select-none hover:bg-[#f1f5f9] transition-colors">
                      <h3 className="text-xs sm:text-sm font-semibold text-[#0f172a] text-left">
                        Week {idx + 2}: {week.theme}
                      </h3>
                      <span className="material-symbols-outlined text-[18px] text-[#64748b] group-open:rotate-180 transition-transform">
                        expand_more
                      </span>
                    </summary>
                    <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-[#f1f5f9]">
                      {(week.tasks || []).map((t, ti) => (
                        <div key={ti} className="p-2 rounded-lg bg-white border border-[#e2e8f0] flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1e293b]">{t.title}</span>
                          {t.hours && <span className="text-[11px] text-[#64748b] font-bold">{t.hours} hrs</span>}
                        </div>
                      ))}
                      {week.thisWeekAction && (
                        <div className="p-2.5 rounded-lg bg-[#006b5f]/10 border border-[#006b5f]/20 mt-1">
                          <p className="text-xs text-[#006b5f] font-bold flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[15px]">flag</span>
                            <span>What to do next:</span>
                          </p>
                          <p className="text-xs text-[#0f172a] font-medium pl-5 mt-0.5 leading-snug">
                            {week.thisWeekAction}
                          </p>
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Fixed Bottom Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
          <div className="w-full max-w-[420px] sm:max-w-[480px] bg-white border-t border-[#e2e8f0] px-4 py-3 pb-6 flex items-center gap-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pointer-events-auto">
            <button
              type="button"
              onClick={onStartOver}
              className="flex-1 py-2.5 px-3 rounded-lg border border-[#cbd5e1] text-[#0f172a] text-xs sm:text-sm font-bold hover:bg-[#f8fafc] active:bg-[#e2e8f0] active:scale-[0.98] transition-all text-center cursor-pointer"
            >
              Start over
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-[1.5] py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#2100bf] via-[#3b2fd9] to-[#006b5f] text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95 hover:shadow-lg active:scale-[0.97] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Download plan
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
//  4. FRIENDLY ERROR VIEW
// ════════════════════════════════════════════════════════════════════════════
function ErrorFeedbackView({ message, onRetry }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-3xl border border-[#cbd5e1] shadow-xl p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
          <span className="material-symbols-outlined text-red-600 text-3xl">error_outline</span>
        </div>
        <h2 className="text-xl font-bold text-[#0f172a] mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
          Unable to generate plan
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed mb-6 font-medium">
          {message || 'We could not reach the career planner service. Please check your network and try again.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2100bf] to-[#3b2fd9] text-white font-bold text-sm shadow-md hover:opacity-95 transition-all cursor-pointer"
          style={{ fontFamily: 'Plus Jakarta Sans' }}
        >
          Try again
        </button>
      </div>
    </div>
  )
}
