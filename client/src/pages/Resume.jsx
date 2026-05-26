import { useState, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../lib/axios'
import { Upload, FileText, Trash2, CheckCircle, Loader2, Eye, Download } from 'lucide-react'
import { formatBytes, formatDate } from '../lib/utils'

export default function ResumePage() {
  const [resumes, setResumes]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [uploading, setUploading] = useState(false)

  const fetchResumes = async () => {
    setLoading(true)
    try {
      const data = await api.get('/resume')
      setResumes(data.resumes || [])
    } catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchResumes() }, [])

  const onDrop = useCallback(async (files) => {
    if (!files.length) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('resume', files[0])
      const data = await api.post('/resume/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Resume uploaded successfully!')
      await fetchResumes()
    } catch (e) { toast.error(e.message) }
    finally { setUploading(false) }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  })

  const handleActivate = async (id) => {
    try {
      await api.put(`/resume/${id}/activate`)
      toast.success('Resume set as active')
      fetchResumes()
    } catch (e) { toast.error(e.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return
    try {
      await api.delete(`/resume/${id}`)
      toast.success('Resume deleted')
      fetchResumes()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <div className="space-y-5 animate-fade-in max-w-3xl w-full">
      {/* Upload zone */}
      <div className="glass-card p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Upload size={14} className="text-brand-400" /> Upload Resume
        </h2>
        <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
          <input {...getInputProps()} />
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={28} className="animate-spin text-brand-400" />
              <p className="text-sm text-slate-400">Uploading…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <FileText size={26} className="text-brand-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-white">
                  {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume, or '}
                  {!isDragActive && <span className="text-brand-400 cursor-pointer">browse files</span>}
                </p>
                <p className="text-xs text-slate-500 mt-1">PDF or DOCX — max 10 MB</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Resume list */}
      <div className="glass-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-white mb-4">Your Resumes</h2>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-slate-500" /></div>
        ) : resumes.length > 0 ? (
          <div className="space-y-3">
            <AnimatePresence>
              {resumes.map((r) => (
                <motion.div key={r._id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 p-4 rounded-xl transition-all"
                  style={{ background: r.isActive ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${r.isActive ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.06)'}` }}>

                  <div className="flex gap-3 flex-1 min-w-0 items-start">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: r.mimeType === 'application/pdf' ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)' }}>
                    <FileText size={18} className={r.mimeType === 'application/pdf' ? 'text-red-400' : 'text-blue-400'} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white truncate">{r.originalName}</p>
                      {r.isActive && (
                        <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <CheckCircle size={10} /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 break-words">
                      {r.mimeType === 'application/pdf' ? 'PDF' : 'DOCX'} · {formatBytes(r.fileSize)} · Uploaded {formatDate(r.uploadedAt)}
                    </p>
                  </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end pt-1 sm:pt-0 border-t border-white/5 sm:border-0 w-full sm:w-auto sm:pl-0">
                    <a href={r.url} target="_blank" rel="noreferrer"
                      className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors" title="Preview">
                      <Eye size={15} />
                    </a>
                    <a href={r.url} download
                      className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors" title="Download">
                      <Download size={15} />
                    </a>
                    {!r.isActive && (
                      <button type="button" onClick={() => handleActivate(r._id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-400 hover:bg-brand-500/10 transition-colors border border-brand-500/20">
                        Set Active
                      </button>
                    )}
                    <button type="button" onClick={() => handleDelete(r._id)}
                      className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-600">
            <FileText size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No resumes uploaded yet</p>
            <p className="text-xs mt-1">Upload a PDF or DOCX file above</p>
          </div>
        )}
      </div>
    </div>
  )
}
