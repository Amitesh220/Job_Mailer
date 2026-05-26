const { GoogleGenerativeAI } = require('@google/generative-ai')
const Groq = require('groq-sdk')

const stripJsonFences = (s) => {
  if (!s || typeof s !== 'string') return ''
  return s
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
}

const normalizeArrayStrings = (v) => (Array.isArray(v) ? v.filter(Boolean).map((x) => String(x).trim()).filter(Boolean) : [])

const normalizeResumeData = (raw) => {
  const obj = raw && typeof raw === 'object' ? raw : {}
  const contact = obj.contact && typeof obj.contact === 'object' ? obj.contact : {}

  const experience = Array.isArray(obj.experience)
    ? obj.experience
        .filter((x) => x && typeof x === 'object')
        .map((x) => ({
          title: String(x.title ?? '').trim(),
          company: String(x.company ?? '').trim(),
          duration: String(x.duration ?? '').trim(),
          bullets: normalizeArrayStrings(x.bullets),
        }))
        .filter((x) => x.title || x.company || x.duration || x.bullets.length)
    : []

  const education = Array.isArray(obj.education)
    ? obj.education
        .filter((x) => x && typeof x === 'object')
        .map((x) => ({
          degree: String(x.degree ?? '').trim(),
          institution: String(x.institution ?? '').trim(),
          year: String(x.year ?? '').trim(),
        }))
        .filter((x) => x.degree || x.institution || x.year)
    : []

  const projects = Array.isArray(obj.projects)
    ? obj.projects
        .filter((x) => x && typeof x === 'object')
        .map((x) => ({
          name: String(x.name ?? '').trim(),
          description: String(x.description ?? '').trim(),
          tech: String(x.tech ?? '').trim(),
        }))
        .filter((x) => x.name || x.description || x.tech)
    : []

  return {
    name: String(obj.name ?? '').trim(),
    contact: {
      email: String(contact.email ?? '').trim(),
      phone: String(contact.phone ?? '').trim(),
      linkedin: String(contact.linkedin ?? '').trim(),
      github: String(contact.github ?? '').trim(),
    },
    summary: String(obj.summary ?? '').trim(),
    experience,
    skills: normalizeArrayStrings(obj.skills),
    education,
    projects,
    certifications: normalizeArrayStrings(obj.certifications),
  }
}

const buildPrompt = (originalResumeText, jobDescription, suggestions) => {
  const suggestionsText = Array.isArray(suggestions)
    ? suggestions
        .filter((s) => s && typeof s === 'object')
        .slice(0, 50)
        .map((s, i) => `#${i + 1}\n- original: ${String(s.original || '').trim()}\n- rewritten: ${String(s.rewritten || '').trim()}\n- reason: ${String(s.reason || '').trim()}`)
        .join('\n\n')
    : ''

  return [
    'You are an expert ATS resume writer.',
    'Rewrite the FULL resume based on the provided original resume text, job description, and rewrite suggestions.',
    'Apply ALL suggestions where relevant and naturally incorporate missing keywords from the job description without keyword stuffing.',
    'Use ATS-safe formatting: single column, no tables, no columns, no graphics, no icons, no fancy characters. Plain text structure only.',
    'Use strong action verbs and quantify impact when supported by the original resume context. Do not invent companies, titles, or achievements.',
    '',
    'Return ONLY valid JSON (no markdown, no code fences, no extra keys) in this exact shape:',
    '{',
    '  "name": "",',
    '  "contact": { "email": "", "phone": "", "linkedin": "", "github": "" },',
    '  "summary": "",',
    '  "experience": [',
    '    { "title": "", "company": "", "duration": "", "bullets": ["", ""] }',
    '  ],',
    '  "skills": [""],',
    '  "education": [{ "degree": "", "institution": "", "year": "" }],',
    '  "projects": [{ "name": "", "description": "", "tech": "" }],',
    '  "certifications": [""]',
    '}',
    '',
    'JOB DESCRIPTION:',
    jobDescription,
    '',
    'ORIGINAL RESUME TEXT:',
    originalResumeText,
    '',
    'REWRITE SUGGESTIONS (apply them):',
    suggestionsText || '(none)',
  ].join('\n')
}

async function generateWithGemini(originalResumeText, jobDescription, suggestions) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured')

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
    },
  })

  const prompt = buildPrompt(originalResumeText, jobDescription, suggestions)
  const result = await model.generateContent(prompt)
  const text = result?.response?.text?.() || ''
  const cleaned = stripJsonFences(text)
  const parsed = JSON.parse(cleaned)
  return normalizeResumeData(parsed)
}

async function generateWithGroq(originalResumeText, jobDescription, suggestions) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY not configured')

  const groq = new Groq({ apiKey })
  const prompt = buildPrompt(originalResumeText, jobDescription, suggestions)

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0.3,
    max_tokens: 3000,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'Return ONLY valid JSON. No markdown. No code fences.' },
      { role: 'user', content: prompt },
    ],
  })

  const text = completion?.choices?.[0]?.message?.content || ''
  const cleaned = stripJsonFences(text)
  const parsed = JSON.parse(cleaned)
  return normalizeResumeData(parsed)
}

async function generateATSResume(originalResumeText, jobDescription, suggestions) {
  try {
    return await generateWithGemini(originalResumeText, jobDescription, suggestions)
  } catch (e) {
    console.warn('[AI] Gemini resume generation failed, falling back to Groq:', e?.message || e)
  }

  try {
    return await generateWithGroq(originalResumeText, jobDescription, suggestions)
  } catch (e) {
    console.warn('[AI] Groq resume generation failed:', e?.message || e)
  }

  throw new Error('AI service unavailable. Please try again.')
}

module.exports = { generateATSResume }

