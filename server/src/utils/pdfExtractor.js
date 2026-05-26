const pdfParse = require('pdf-parse')

const cleanText = (text) => {
  if (!text) return ''
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

async function extractTextFromPDF(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error('Invalid PDF buffer')
  }
  const data = await pdfParse(buffer)
  return cleanText(data?.text || '')
}

module.exports = { extractTextFromPDF }

