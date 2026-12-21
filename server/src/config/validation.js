export function validatePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

export function validateMongoUri(value) {
  if (!value) throw new Error('MONGODB_URI is required');

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error('MONGODB_URI must be a valid MongoDB connection URL');
  }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !parsed.hostname) {
    throw new Error('MONGODB_URI must use mongodb:// or mongodb+srv:// and include a host');
  }

  const afterScheme = value.slice(value.indexOf('://') + 3);
  const authority = afterScheme.split(/[/?#]/, 1)[0];
  if ((authority.match(/@/g) ?? []).length > 1) {
    throw new Error('MONGODB_URI has an unencoded "@" in the credentials; percent-encode "@" as "%40"');
  }
  if (/[<>]/.test(authority)) {
    throw new Error('MONGODB_URI contains "<" or ">"; remove placeholder angle brackets or percent-encode them');
  }

  return value;
}

export function validateClientOrigin(value, nodeEnv = 'development') {
  const raw = value?.trim();
  if (!raw) {
    if (nodeEnv === 'production') {
      throw new Error('CLIENT_ORIGIN is required in production');
    }
    return 'http://localhost:5173';
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('CLIENT_ORIGIN must be a valid http:// or https:// URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
    throw new Error('CLIENT_ORIGIN must use http:// or https://');
  }
  if (parsed.username || parsed.password) {
    throw new Error('CLIENT_ORIGIN must not include credentials');
  }
  return parsed.origin;
}
