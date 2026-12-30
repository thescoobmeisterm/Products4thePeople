import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();
const equal = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const hashToken = (value: string) => digest(value).toString("hex");
const lifetime = 8 * 60 * 60 * 1000;
const windowMs = 15 * 60 * 1000;
const maxAttempts = 8;

export function createAdminAuth(now = () => Date.now()) {
  const sessions = new Map<string, {email:string; expires:number}>();
  const attempts = new Map<string, {count:number; until:number}>();
  function clean() {
    const t=now();
    for (const [key, val] of sessions) if(val.expires <= t) sessions.delete(key);
    for (const [key, val] of attempts) if(val.until <= t) attempts.delete(key);
  }
  return {
    login(email: unknown, password: unknown, configuredEmail: string, configuredPassword: string, remoteKey: string) {
      clean();
      // No default or leaked browser build credentials are accepted.
      if (!configuredEmail || configuredPassword.length < 12) return { status:"unavailable" as const };
      const key = hashToken(remoteKey || "unknown");
      const existing = attempts.get(key);
      if ((existing && existing.count >= maxAttempts) || (!existing && attempts.size >= 10000)) return {status:"limited" as const};
      if (typeof email !== "string" || typeof password !== "string" || email.length>320 || password.length>1024 || !equal(email.trim().toLowerCase(),configuredEmail.trim().toLowerCase()) || !equal(password,configuredPassword)) {
        attempts.set(key,{count:(existing?.count||0)+1,until:existing?.until || now()+windowMs});
        return { status:"denied" as const };
      }
      attempts.delete(key);
      // Bound memory and expire sessions; process restart intentionally signs everyone out.
      if(sessions.size >= 2000) return {status:"limited" as const};
      const token = randomBytes(32).toString("base64url");
      const session = {email:configuredEmail.trim().toLowerCase(),expires:now()+lifetime};
      sessions.set(hashToken(token),session);
      return {status:"ok" as const,token,email:session.email,maxAge:lifetime};
    },
    verify(token: string|undefined, configuredEmail: string) {
      if(!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
      clean();
      const session=sessions.get(hashToken(token));
      if(!session || session.email!==configuredEmail.trim().toLowerCase()) return null;
      return session;
    },
    logout(token: string|undefined) { if(token) sessions.delete(hashToken(token)); },
    revokeAll() { sessions.clear(); },
  };
}
export function readCookie(header: string|undefined, name:string) {
  for(const part of (header || "").split(";")) {
    const trim=part.trim();
    if(trim.startsWith(name+"=")) return trim.slice(name.length+1);
  }
  return undefined;
}
export function originAllowed(origin: string|undefined, allowed: ReadonlySet<string>) {
  return typeof origin==="string" && allowed.has(origin);
}
export function trackingToken(orderId:string, secret:string) {
  if(typeof secret !== "string" || secret.length < 32) return null;
  return createHmac("sha256",secret).update("p4tp-track-v1:"+orderId).digest("base64url");
}
export function verifyTrackingToken(orderId:string, token:unknown, secret:string) {
  const expected=trackingToken(orderId,secret);
  return typeof token==="string" && expected !== null && /^[A-Za-z0-9_-]{43}$/.test(token) && equal(token,expected);
}
/** No names, addresses, email, item details, payment session or account profile. */
export function publicTrackingView(order: Record<string,any>) {
  return {id:order.id,status:order.status,createdAt:order.createdAt,carrier:order.carrier,
    trackingNumber:order.trackingNumber,trackingUrl: typeof order.trackingUrl==="string" && order.trackingUrl.startsWith("https://") ? order.trackingUrl : undefined,
    estimatedDelivery:order.estimatedDelivery,shippedAt:order.shippedAt,deliveredAt:order.deliveredAt};
}
