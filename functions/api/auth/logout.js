import { json } from "../../../server/http.js";
import { destroySession, clearCookieHeader } from "../../../server/auth.js";

export async function onRequestPost({ request, env }) {
  await destroySession(request, env);
  return json({ ok: true }, 200, { "Set-Cookie": clearCookieHeader() });
}
