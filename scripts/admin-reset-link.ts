// Prints a one-time "set a new password" link for an admin account, for when the site cannot send the reset email
// (no email service configured yet). Run it through scripts/admin-reset-link.sh, which connects to the server database.
// The link opens the admin's own reset page; it works once and expires after 1 hour.
// Without EMAIL it only lists the accounts, so you can see which address to use.
import { getPayload } from 'payload'
import config from '../src/payload.config'

const email = (process.env.EMAIL || '').trim().toLowerCase()
const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://taoinsurance.ge'
const payload = await getPayload({ config })
const users = (await payload.find({ collection: 'users', limit: 100, depth: 0, overrideAccess: true })).docs as { email: string; role?: string }[]

if (!email || !users.some((u) => u.email.toLowerCase() === email)) {
  if (email) console.log(`\nNo account with the email ${email}.`)
  console.log('\nAccounts on the site:')
  for (const u of users) console.log(`  ${u.email}${u.role ? '  (' + u.role + ')' : ''}`)
  console.log('\nRun again with the right email.\n')
  process.exit(email ? 1 : 0)
}

const token = await payload.forgotPassword({ collection: 'users', data: { email }, disableEmail: true, overrideAccess: true })
console.log('\nOpen this link in your browser and set a new password (works once, for 1 hour):\n')
console.log(`  ${site}/admin/reset/${token}\n`)
process.exit(0)
