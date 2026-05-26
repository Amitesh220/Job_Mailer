const PDFDocument = require('pdfkit')

const safe = (v) => (v == null ? '' : String(v)).trim()

const contactLine = (contact) => {
  const c = contact && typeof contact === 'object' ? contact : {}
  const parts = [safe(c.email), safe(c.phone), safe(c.linkedin), safe(c.github)].filter(Boolean)
  return parts.join(' | ')
}

const addSectionHeading = (doc, title) => {
  doc.moveDown(0.8)
  doc.font('Helvetica-Bold').fontSize(12).text(String(title || '').toUpperCase(), { underline: true })
  doc.moveDown(0.4)
}

const addBullets = (doc, bullets) => {
  const list = Array.isArray(bullets) ? bullets : []
  list.forEach((b) => {
    const t = safe(b)
    if (!t) return
    doc.font('Helvetica').fontSize(10).text(`• ${t}`, { indent: 12, continued: false })
  })
}

function generateResumePDF(resumeData) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 50, right: 50 },
        info: { Title: 'ATS Resume' },
      })

      const chunks = []
      doc.on('data', (d) => chunks.push(d))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      const data = resumeData && typeof resumeData === 'object' ? resumeData : {}

      // Name + contact
      doc.font('Helvetica-Bold').fontSize(20).text(safe(data.name) || 'Resume', { align: 'center' })
      const contact = contactLine(data.contact)
      if (contact) {
        doc.moveDown(0.3)
        doc.font('Helvetica').fontSize(10).text(contact, { align: 'center' })
      }

      // Summary
      if (safe(data.summary)) {
        addSectionHeading(doc, 'Summary')
        doc.font('Helvetica').fontSize(10).text(safe(data.summary))
      }

      // Experience
      const experience = Array.isArray(data.experience) ? data.experience : []
      if (experience.length) {
        addSectionHeading(doc, 'Experience')
        experience.forEach((e, idx) => {
          const title = safe(e.title)
          const company = safe(e.company)
          const duration = safe(e.duration)

          const headerLeft = [title, company].filter(Boolean).join(' — ')
          const headerRight = duration

          doc.font('Helvetica-Bold').fontSize(10)
          if (headerLeft && headerRight) {
            const y = doc.y
            doc.text(headerLeft, { continued: true })
            doc.font('Helvetica').text(headerRight, { align: 'right' })
            doc.y = Math.max(doc.y, y)
          } else {
            doc.text(headerLeft || company || title || '')
            if (headerRight) doc.font('Helvetica').fontSize(10).text(headerRight)
          }

          addBullets(doc, e.bullets)
          if (idx !== experience.length - 1) doc.moveDown(0.6)
        })
      }

      // Skills
      const skills = Array.isArray(data.skills) ? data.skills : []
      if (skills.length) {
        addSectionHeading(doc, 'Skills')
        doc.font('Helvetica').fontSize(10).text(skills.filter(Boolean).map(safe).filter(Boolean).join(', '))
      }

      // Projects
      const projects = Array.isArray(data.projects) ? data.projects : []
      if (projects.length) {
        addSectionHeading(doc, 'Projects')
        projects.forEach((p, idx) => {
          const name = safe(p.name)
          const tech = safe(p.tech)
          const desc = safe(p.description)

          doc.font('Helvetica-Bold').fontSize(10).text(name || 'Project')
          if (tech) doc.font('Helvetica').fontSize(10).text(`Tech: ${tech}`)
          if (desc) doc.font('Helvetica').fontSize(10).text(desc)
          if (idx !== projects.length - 1) doc.moveDown(0.6)
        })
      }

      // Education
      const education = Array.isArray(data.education) ? data.education : []
      if (education.length) {
        addSectionHeading(doc, 'Education')
        education.forEach((ed, idx) => {
          const degree = safe(ed.degree)
          const inst = safe(ed.institution)
          const year = safe(ed.year)

          const left = [degree, inst].filter(Boolean).join(' — ')
          doc.font('Helvetica').fontSize(10).text(left || '')
          if (year) doc.text(year)
          if (idx !== education.length - 1) doc.moveDown(0.4)
        })
      }

      // Certifications
      const certs = Array.isArray(data.certifications) ? data.certifications : []
      if (certs.length) {
        addSectionHeading(doc, 'Certifications')
        certs.filter(Boolean).map(safe).filter(Boolean).forEach((c) => doc.font('Helvetica').fontSize(10).text(`• ${c}`, { indent: 12 }))
      }

      doc.end()
    } catch (e) {
      reject(e)
    }
  })
}

module.exports = { generateResumePDF }

