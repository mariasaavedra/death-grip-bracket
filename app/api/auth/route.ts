import { createSessionToken, pinMatches, sessionCookie } from '../../../lib/auth.ts';
import { errorResponse, getAdminPin, readBody } from '../../../lib/api.ts';
import { ApiError } from '../../../lib/tournament/types.ts';

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const adminPin = getAdminPin();
    if (!pinMatches(body.pin, adminPin)) throw new ApiError(401, 'Incorrect PIN');
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': sessionCookie(await createSessionToken(adminPin!)) } });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE() {
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': sessionCookie('', 0) } });
}
