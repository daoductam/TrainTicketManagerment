function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeJson(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

function pemToArrayBuffer(pem) {
  const base64 = pem.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/g, '');
  return decodeBase64Url(base64.replace(/\+/g, '-').replace(/\//g, '_')).buffer;
}

export async function verifyQrToken(token, config, now = Date.now()) {
  if (!token || !config?.publicKeyPem || !globalThis.crypto?.subtle) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const header = decodeJson(parts[0]);
    const payload = decodeJson(parts[1]);
    if (header.alg !== 'RS256' || (config.keyId && header.kid !== config.keyId)) return false;
    if (config.issuer && payload.iss !== config.issuer) return false;
    if (config.audience && payload.aud !== config.audience) return false;
    const nowSeconds = Math.floor(now / 1000);
    if (payload.exp && nowSeconds >= payload.exp) return false;
    if (payload.nbf && nowSeconds < payload.nbf) return false;
    const key = await globalThis.crypto.subtle.importKey(
      'spki', pemToArrayBuffer(config.publicKeyPem),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
    );
    return globalThis.crypto.subtle.verify(
      { name: 'RSASSA-PKCS1-v1_5' }, key,
      decodeBase64Url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
  } catch {
    return false;
  }
}

export function localDateTimeString(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
