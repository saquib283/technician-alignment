import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'fallback-secret-for-development';
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || JWT_SECRET + '-refresh';

// Access token: short-lived (1 hour)
export function signJwt(payload: any, expiresIn: string = '1h') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresIn as any });
}

export function verifyJwt(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Refresh token: long-lived (30 days)
export function signRefreshToken(payload: { id: string; role: string }) {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '30d' });
}

export function verifyRefreshToken(token: string) {
  try {
    return jwt.verify(token, REFRESH_SECRET);
  } catch (error) {
    return null;
  }
}
