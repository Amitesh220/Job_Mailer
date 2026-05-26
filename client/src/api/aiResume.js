import api from '../lib/axios'

export function analyzeResume(data) {
  return api.post('/ai-resume/analyze', data)
}

export function extractPDFText(file) {
  const fd = new FormData()
  fd.append('resume', file)
  return api.post('/ai-resume/extract-text', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
}

export function saveVersion(data) {
  return api.post('/ai-resume/save-version', data)
}

export function fetchVersions() {
  return api.get('/ai-resume/versions')
}

export function deleteVersion(id) {
  return api.delete(`/ai-resume/versions/${id}`)
}

export function generateResumePDF(data) {
  return api.post('/ai-resume/generate-pdf', data, { responseType: 'blob' })
}

