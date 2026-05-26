import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Sparkles, Brain, Upload, CheckCircle, FileText, RefreshCw } from 'lucide-react'

import api from '../lib/axios'
import {
  analyzeResume,
  extractPDFText,
  saveAnalysisVersion,
  setJobDescription,
  setResumeText,
  setSelectedResumeId,
  clearAnalysis,
  setActiveTab,
} from '../features/aiResume/aiResumeSlice'

import AIAnalysisResult from './aiResume/AIAnalysisResult'
import VersionHistory from './aiResume/VersionHistory'
import AIProcessingLoader from './aiResume/AIProcessingLoader'

export default function AIResumeStudio() {
  const dispatch = useDispatch()
  const {
    jobDescription,
    resumeText,
    selectedResumeId,
    analysis,
    isAnalyzing,
    isExtracting,
    isSaving,
    error,
    activeTab,
  } = useSelector((s) => s.aiResume)

  const [resumeSourceTab, setResumeSourceTab] = useState('upload') // 'upload' | 'saved'
  const [resumes, setResumes] = useState([])
  const [loadingResumes, setLoadingResumes] = useState(false)
  const jdCount = jobDescription?.length || 0

  const canAnalyze = useMemo(() => jdCount >= 50 && (resumeText || '').trim().length > 0 && !isAnalyzing, [jdCount, resumeText, isAnalyzing])

  const fetchResumes = async () => {
    setLoadingResumes(true)
    try {
      const data = await api.get('/resume')
      setResumes(data.resumes || [])
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoadingResumes(false)
    }
  }

  useEffect(() => {
    if (resumeSourceTab === 'saved') fetchResumes()
  }, [resumeSourceTab])

  const handleUploadFile = async (file) => {
    if (!file) return
    if (file.type !== 'application/pdf') return toast.error('Please upload a PDF (max 5MB)')
    if (file.size > 5 * 1024 * 1024) return toast.error('Max file size is 5MB')

    const r = await dispatch(extractPDFText(file))
    if (extractPDFText.fulfilled.match(r)) {
      toast.success('Resume text extracted')
      dispatch(setSelectedResumeId(null))
    } else toast.error(r.payload || 'Extraction failed')
  }

  const handleSelectSavedResume = async (r) => {
    dispatch(setSelectedResumeId(r._id))
    dispatch(setResumeText(''))
    dispatch(clearAnalysis())

    if (r.mimeType !== 'application/pdf') {
      toast.error('Only PDF resumes can be analyzed right now. Please upload a PDF.')
      return
    }

    try {
      const resp = await fetch(r.url, { credentials: 'include' })
      const blob = await resp.blob()
      const file = new File([blob], r.originalName || 'resume.pdf', { type: 'application/pdf' })
      const ex = await dispatch(extractPDFText(file))
      if (extractPDFText.fulfilled.match(ex)) toast.success('Loaded resume text from saved PDF')
      else toast.error(ex.payload || 'Failed to load resume text')
    } catch (e) {
      toast.error(e.message || 'Failed to load resume file')
    }
  }

  const runAnalysis = async () => {
    dispatch(clearAnalysis())
    const r = await dispatch(analyzeResume({ jobDescription, resumeText, resumeId: selectedResumeId || undefined }))
    if (analyzeResume.fulfilled.match(r)) toast.success('Analysis ready')
    else toast.error(r.payload || 'Analysis failed')
  }

  const saveVersion = async (name) => {
    if (!analysis) return toast.error('No analysis to save')
    const payload = {
      name,
      jobDescription,
      companyName: '',
      matchScore: analysis.matchScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      suggestions: analysis.suggestions,
      summary: analysis.summary,
      resumeId: selectedResumeId || null,
    }
    const r = await dispatch(saveAnalysisVersion(payload))
    if (saveAnalysisVersion.fulfilled.match(r)) toast.success('Analysis saved!')
    else toast.error(r.payload || 'Save failed')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles size={18} className="text-brand-400" /> AI Resume Studio
          </h1>
          <p className="text-sm text-slate-500 mt-1">Match your resume to any job description with AI</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => dispatch(setActiveTab('upload'))}
            className={`px-3 py-2 rounded-xl text-xs border transition-colors ${
              activeTab === 'upload'
                ? 'text-white bg-white/5 border-white/15'
                : 'text-slate-400 bg-transparent border-white/10 hover:bg-white/5 hover:text-white'
            }`}
          >
            Analyze
          </button>
          <button
            type="button"
            onClick={() => dispatch(setActiveTab('saved'))}
            className={`px-3 py-2 rounded-xl text-xs border transition-colors ${
              activeTab === 'saved'
                ? 'text-white bg-white/5 border-white/15'
                : 'text-slate-400 bg-transparent border-white/10 hover:bg-white/5 hover:text-white'
            }`}
          >
            Saved
          </button>
        </div>
      </div>

      {activeTab === 'saved' ? (
        <VersionHistory />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Left panel */}
          <div className="lg:col-span-2 space-y-4">
            {/* Job description */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-white">Job Description</p>
                <p className="text-xs text-slate-500">{jdCount} characters</p>
              </div>
              <textarea
                value={jobDescription}
                onChange={(e) => dispatch(setJobDescription(e.target.value))}
                rows={7}
                placeholder="Paste the full job description here…"
                className="w-full resize-none bg-white/5 border border-white/10 rounded-xl px-3 py-3 text-sm text-white placeholder:text-slate-600 outline-none focus:border-brand-500/40"
              />
              <p className="text-xs text-slate-500 mt-2">Paste the full job description for best results</p>
            </div>

            {/* Resume source */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-white">Resume Source</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setResumeSourceTab('upload')}
                    className={`px-3 py-1.5 rounded-lg text-xs border ${
                      resumeSourceTab === 'upload'
                        ? 'text-white bg-white/5 border-white/15'
                        : 'text-slate-400 border-white/10 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Upload PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setResumeSourceTab('saved')}
                    className={`px-3 py-1.5 rounded-lg text-xs border ${
                      resumeSourceTab === 'saved'
                        ? 'text-white bg-white/5 border-white/15'
                        : 'text-slate-400 border-white/10 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Use Saved Resume
                  </button>
                </div>
              </div>

              {resumeSourceTab === 'upload' ? (
                <div className="space-y-3">
                  <label
                    className="block rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      onChange={(e) => handleUploadFile(e.target.files?.[0])}
                    />
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                        style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <Upload size={20} className="text-brand-400" />
                      </div>
                      <p className="text-sm font-medium text-white">Drag & drop your PDF, or click to browse</p>
                      <p className="text-xs text-slate-500">PDF only · max 5MB</p>
                    </div>
                  </label>

                  {isExtracting ? (
                    <div className="glass-card p-4 animate-pulse">
                      <p className="text-xs text-slate-500">Extracting text…</p>
                      <div className="mt-2 h-3 bg-white/5 rounded" />
                      <div className="mt-2 h-3 bg-white/5 rounded w-4/5" />
                    </div>
                  ) : resumeText ? (
                    <div className="rounded-xl p-4 border border-emerald-500/20 bg-emerald-500/10">
                      <p className="text-xs text-emerald-300 flex items-center gap-2 font-medium">
                        <CheckCircle size={14} /> Resume text extracted ({resumeText.length} chars)
                      </p>
                      <div className="mt-3 text-xs text-slate-200/80 bg-black/20 border border-white/10 rounded-lg p-3">
                        {resumeText.slice(0, 200)}{resumeText.length > 200 ? '…' : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">Upload a PDF to extract resume text.</div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">{resumes.length} resumes found</p>
                    <button type="button" onClick={fetchResumes} className="btn-secondary text-xs py-2 px-3" aria-label="Refresh resumes">
                      <RefreshCw size={13} />
                    </button>
                  </div>
                  {loadingResumes ? (
                    <div className="space-y-2">
                      <div className="glass-card p-4 animate-pulse h-[72px]" />
                      <div className="glass-card p-4 animate-pulse h-[72px]" />
                    </div>
                  ) : resumes.length ? (
                    <div className="space-y-2">
                      {resumes.map((r) => {
                        const selected = selectedResumeId === r._id
                        return (
                          <button
                            key={r._id}
                            type="button"
                            onClick={() => handleSelectSavedResume(r)}
                            className="w-full text-left rounded-xl p-4 border transition-colors"
                            style={{
                              background: selected ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.02)',
                              border: selected ? '1px solid rgba(99,102,241,0.25)' : '1px solid rgba(255,255,255,0.06)',
                            }}
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.15)' }}>
                                <FileText size={18} className="text-red-400" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-white truncate">{r.originalName}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{r.mimeType === 'application/pdf' ? 'PDF' : 'DOCX'}</p>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No resumes uploaded yet. Upload one on the Resume page.</p>
                  )}
                </div>
              )}
            </div>

            {/* Analyze button */}
            <button
              type="button"
              onClick={runAnalysis}
              disabled={!canAnalyze}
              className={`w-full btn-primary text-sm py-3 inline-flex items-center justify-center gap-2 ${!canAnalyze ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <Sparkles size={15} /> {isAnalyzing ? 'Analyzing…' : 'Analyze with AI'}
            </button>

            {error ? (
              <div className="glass-card p-4 border border-red-500/20 bg-red-500/10">
                <p className="text-sm text-red-300">Error: {error}</p>
                <button type="button" onClick={runAnalysis} className="btn-secondary text-xs py-2 px-3 mt-3">
                  Retry
                </button>
              </div>
            ) : null}
          </div>

          {/* Right panel */}
          <div className="lg:col-span-3 space-y-4">
            {!analysis && !isAnalyzing ? (
              <div className="glass-card p-10 text-center">
                <Brain size={34} className="mx-auto mb-4 text-brand-400" />
                <p className="text-white font-semibold">Your analysis will appear here</p>
                <p className="text-sm text-slate-500 mt-1">Fill in the job description and upload your resume to get started</p>
              </div>
            ) : null}

            {isAnalyzing ? (
              <AIProcessingLoader
                jobDescriptionLength={jobDescription?.length || 0}
                resumeTextLength={resumeText?.length || 0}
              />
            ) : null}

            {analysis ? (
              <AIAnalysisResult
                analysis={analysis}
                originalResumeText={resumeText}
                jobDescription={jobDescription}
                onSave={saveVersion}
                isSaving={isSaving}
              />
            ) : null}
          </div>
        </div>
      )}
    </motion.div>
  )
}

