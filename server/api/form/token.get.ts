import { createFormToken } from '~~/server/utils/forms/formGuard'

// Anti-spam token of the forms (server/utils/forms/formGuard.ts), asked for
// by the browser when a form appears.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { token: createFormToken() }
})
