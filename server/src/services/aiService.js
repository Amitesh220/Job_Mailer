const { GoogleGenerativeAI } = require('@google/generative-ai')
const Groq = require('groq-sdk')

const stripJsonFences = (s) => {
  if (!s || typeof s !== 'string') return ''
  return s
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
}

const normalizeAnalysis = (raw) => {
  const obj = raw && typeof raw === 'object' ? raw : {}
  const matchScore = Number(obj.matchScore)
  return {
    matchScore: Number.isFinite(matchScore) ? Math.max(0, Math.min(100, Math.round(matchScore))) : 0,
    matchedSkills: Array.isArray(obj.matchedSkills) ? obj.matchedSkills.filter(Boolean).map(String) : [],
    missingSkills: Array.isArray(obj.missingSkills) ? obj.missingSkills.filter(Boolean).map(String) : [],
    suggestions: Array.isArray(obj.suggestions)
      ? obj.suggestions
          .filter((x) => x && typeof x === 'object')
          .map((x) => ({
            original: String(x.original ?? '').trim(),
            rewritten: String(x.rewritten ?? '').trim(),
            reason: String(x.reason ?? '').trim(),
          }))
          .filter((x) => x.original && x.rewritten && x.reason)
      : [],
    summary: typeof obj.summary === 'string' ? obj.summary.trim() : '',
  }
}

const buildPrompt = (jobDescription, resumeText) => {
  return [
    'You are an expert ATS resume reviewer and recruiter.',
    'Analyze the candidate resume against the job description and return ONLY valid JSON (no markdown, no code fences, no extra keys).',
    'Focus on ATS keywords, tools/technologies, role responsibilities, required qualifications, and use strong action verbs and quantified achievements.',
    '',
    'Return JSON EXACTLY in this shape:',
    '{',
    '  "matchScore": number (0-100),',
    '  "matchedSkills": string[],',
    '  "missingSkills": string[],',
    '  "suggestions": [{"original": string, "rewritten": string, "reason": string}],',
    '  "summary": string',
    '}',
    '',
    'Guidelines:',
    '- matchScore should reflect overall fit for the role (skills + experience).',
    '- matchedSkills/missingSkills should be short phrases, deduplicated, and reflect the JD.',
    '- suggestions should rewrite resume bullets to better match JD using measurable outcomes; keep truthful and consistent with the resume context.',
    '',
    'JOB DESCRIPTION:',
    jobDescription,
    '',
    'RESUME:',
    resumeText,
  ].join('\n')
}

async function analyzeWithGemini(jobDescription, resumeText) {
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

  const prompt = buildPrompt(jobDescription, resumeText)
  const result = await model.generateContent(prompt)
  const text = result?.response?.text?.() || ''
  const cleaned = stripJsonFences(text)
  const parsed = JSON.parse(cleaned)
  return normalizeAnalysis(parsed)
}

async function analyzeWithGroq(jobDescription, resumeText) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY not configured')

  const groq = new Groq({ apiKey })
  const prompt = buildPrompt(jobDescription, resumeText)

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
  return normalizeAnalysis(parsed)
}

async function analyzeResumeWithJD(jobDescription, resumeText) {
  try {
    return await analyzeWithGemini(jobDescription, resumeText)
  } catch (e) {
    console.warn('[AI] Gemini failed, falling back to Groq:', e?.message || e)
  }

  try {
    return await analyzeWithGroq(jobDescription, resumeText)
  } catch (e) {
    console.warn('[AI] Groq failed:', e?.message || e)
  }

  throw new Error('AI service unavailable. Please try again.')
}

module.exports = { analyzeResumeWithJD }

