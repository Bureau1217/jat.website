import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export interface FormEmail {
  to: string
  replyTo: string | null
  subject: string
  text: string
  attachments: { filename: string, content: Buffer }[]
}

/**
 * Sends the e-mail of a response through Resend (REST API, no package).
 * Without an API key, in development (`nuxt dev`), the e-mail is written to
 * `.data/forms-outbox/` (git-ignored) so a form can be tested locally.
 * Returns false when nothing can send (production without key).
 * Throws when Resend refuses the e-mail.
 */
export async function sendFormEmail(email: FormEmail): Promise<boolean> {
  const { resendApiKey, from } = useRuntimeConfig().forms

  if (!resendApiKey || !from) {
    if (!import.meta.dev) return false
    await writeToOutbox(email)
    return true
  }

  await $fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendApiKey}` },
    body: {
      from,
      to: [email.to],
      reply_to: email.replyTo ?? undefined,
      subject: email.subject,
      text: email.text,
      attachments: email.attachments.map(file => ({ filename: file.filename, content: file.content.toString('base64') }))
    }
  })

  return true
}

/** Local test: one folder per e-mail with its text and its attachments. */
async function writeToOutbox(email: FormEmail): Promise<void> {
  const folder = join(process.cwd(), '.data', 'forms-outbox', new Date().toISOString().replace(/[:.]/g, '-'))
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'email.txt'), `To: ${email.to}\nReply-To: ${email.replyTo ?? ''}\nSubject: ${email.subject}\n\n${email.text}\n`)
  for (const file of email.attachments) {
    // Attachment names come from visitors: keep the file name only.
    await writeFile(join(folder, file.filename.replace(/[^\w.\-]+/g, '_')), file.content)
  }
  console.info(`[forms] E-mail written to ${folder}`)
}
