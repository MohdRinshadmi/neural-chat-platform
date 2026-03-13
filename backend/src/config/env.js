import 'dotenv/config';
const required = (key) => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

const optional = (key, defaultValue) => process.env[key] ?? defaultValue;

const int = (key, defaultValue) => parseInt(process.env[key] ?? String(defaultValue), 10);
const env = Object.freeze({
  NODE_ENV: optional('NODE_ENV', 'development'),
  PORT: int('PORT', 5000),

  MONGO_URI: required('MONGO_URI'),

  JWT_ACCESS_SECRET: required('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET'),
  JWT_ACCESS_EXPIRES_IN: optional('JWT_ACCESS_EXPIRES_IN', '15m'),
  JWT_REFRESH_EXPIRES_IN: optional('JWT_REFRESH_EXPIRES_IN', '7d'),

  CLIENT_URL: optional('CLIENT_URL', 'http://localhost:5173'),

  RATE_LIMIT_WINDOW_MS: int('RATE_LIMIT_WINDOW_MS', 900_000),
  RATE_LIMIT_MAX: int('RATE_LIMIT_MAX', 100),

  get isProd() { return this.NODE_ENV === 'production'; },
  get isDev() { return this.NODE_ENV === 'development'; },
});

export default env;
