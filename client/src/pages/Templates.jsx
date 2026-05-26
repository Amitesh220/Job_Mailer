import { useState } from 'react'
import { motion } from 'framer-motion'
import { useDispatch } from 'react-redux'
import { createCampaign } from '../features/campaigns/campaignSlice'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { Mail, Sparkles, Eye, Save, Loader2, Info } from 'lucide-react'

const DEFAULT_SUBJECT = 'Application for Software Engineer Role at {{companyName}}'
const DEFAULT_BODY = `Hi {{hrName}},

I hope you're doing well! I came across {{companyName}} and was genuinely impressed by your work. I'm reaching out to express my interest in exploring software engineering opportunities at your organization.

I'm a passionate developer with hands-on experience in full-stack development, and I believe my skills align well with what {{companyName}} is building.

I've attached my resume for your review. I'd love the opportunity to connect and discuss how I can contribute to your team.

Thank you for your time and consideration!

Best regards,
[Your Name]`

const VARIABLES = [
  { key: '{{hrName}}', desc: "HR's name" },
  { key: '{{companyName}}', desc: 'Company name' },
  { key: '{{jobTitle}}', desc: 'Job title (if available)' },
  { key: '{{location}}', desc: 'Company location' },
]

export default function Templates() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState(DEFAULT_SUBJECT)
  const [body, setBody] = useState(DEFAULT_BODY)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)

  const insertVar = (v) => {
    const ta = document.getElementById('email-body')
    if (ta) {
      const start = ta.selectionStart, end = ta.selectionEnd
      const newBody = body.slice(0, start) + v + body.slice(end)
      setBody(newBody)
      setTimeout(() => { ta.focus(); ta.setSelectionRange(start + v.length, start + v.length) }, 0)
    } else {
      setBody(b => b + v)
    }
  }

  const renderPreview = (text) => text
    .replace(/\{\{hrName\}\}/g, 'Sarah Johnson')
    .replace(/\{\{companyName\}\}/g, 'TechCorp Inc.')
    .replace(/\{\{jobTitle\}\}/g, 'Software Engineer')
    .replace(/\{\{location\}\}/g, 'San Francisco')

  const handleSave = async () => {
    if (!name.trim()) return toast.error('Please enter a campaign name')
    if (!subject.trim()) return toast.error('Email subject is required')
    if (!body.trim()) return toast.error('Email body is required')
    setSaving(true)
    try {
      const result = await dispatch(createCampaign({ name, template: { subject, body } }))
      if (createCampaign.fulfilled.match(result)) {
        toast.success('Campaign created! Add recruiters to get started.')
        navigate('/campaigns')
      } else {
        toast.error(result.payload || 'Failed to create campaign')
      }
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        {/* Editor */}
        <div className="lg:col-span-2 space-y-4">
          {/* Campaign name */}
          <div className="glass-card p-4 sm:p-5">
            <label className="block text-xs font-medium text-slate-400 mb-2">Campaign Name</label>
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Frontend Developer Applications — May 2025"
              className="input-field" />
          </div>

          {/* Email editor */}
          <div className="glass-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Mail size={14} className="text-brand-400 shrink-0" /> Email Template
              </h2>
              <button type="button" onClick={() => setPreview(p => !p)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${preview ? 'text-brand-400 bg-brand-500/10' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                <Eye size={13} /> {preview ? 'Edit' : 'Preview'}
              </button>
            </div>

            {preview ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                <div className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p className="text-xs text-slate-500 mb-1">Subject</p>
                  <p className="text-sm font-medium text-white">{renderPreview(subject)}</p>
                </div>
                <div className="p-4 rounded-xl min-h-64" style={{ background: '#fff', color: '#1e293b' }}>
                  <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">{renderPreview(body)}</pre>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1"><Info size={11} /> Preview with sample data: Sarah Johnson at TechCorp Inc.</p>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Subject Line</label>
                  <input value={subject} onChange={e => setSubject(e.target.value)}
                    placeholder="Subject…" className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Body</label>
                  <textarea id="email-body" value={body} onChange={e => setBody(e.target.value)}
                    rows={16} placeholder="Write your email…"
                    className="input-field resize-none font-mono text-xs leading-relaxed" />
                </div>
              </motion.div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-stretch sm:items-center justify-end gap-3">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary w-full sm:w-auto justify-center">
              {saving ? <><Loader2 size={15} className="animate-spin" /> Creating…</> : <><Save size={15} /> Create Campaign</>}
            </button>
          </div>
        </div>

        {/* Variables panel */}
        <div className="space-y-4">
          <div className="glass-card p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Sparkles size={14} className="text-amber-400" /> Dynamic Variables
            </h3>
            <p className="text-xs text-slate-500 mb-4">Click a variable to insert it at cursor position</p>
            <div className="space-y-2">
              {VARIABLES.map(({ key, desc }) => (
                <button type="button" key={key} onClick={() => insertVar(key)}
                  className="w-full flex flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:justify-between p-2.5 rounded-xl text-left transition-all hover:border-brand-500/30"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <code className="text-xs text-brand-400 font-mono break-all">{key}</code>
                  <span className="text-xs text-slate-500 sm:text-right">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Tips</h3>
            <ul className="space-y-2 text-xs text-slate-400">
              {[
                'Use {{hrName}} to personalize the greeting',
                'Keep subject lines under 60 characters',
                'Mention {{companyName}} for relevance',
                'Your resume will be auto-attached',
                'Gmail sends ~100 emails/day safely',
              ].map((t, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-brand-500 mt-0.5">•</span> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
