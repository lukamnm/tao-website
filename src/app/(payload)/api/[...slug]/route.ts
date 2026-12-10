/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import config from '@payload-config'
import '@payloadcms/next/css'
import {
  REST_DELETE,
  REST_GET,
  REST_OPTIONS,
  REST_PATCH,
  REST_POST,
  REST_PUT,
} from '@payloadcms/next/routes'

export const GET = REST_GET(config)
export const POST = REST_POST(config)
export const DELETE = REST_DELETE(config)
export const PATCH = REST_PATCH(config)
export const PUT = REST_PUT(config)
export const OPTIONS = REST_OPTIONS(config)

/* Added by hand (keep when Payload regenerates this file): HEAD answers like GET without the body, so link
   previews (Facebook, Messenger...) can check og:image files under /api/media/file/... */
export async function HEAD(req: Request, ctx: { params: Promise<{ slug: string[] }> }) {
  const res = await GET(new Request(req.url, { method: 'GET', headers: req.headers }), ctx)
  return new Response(null, { status: res.status, headers: res.headers })
}
