require('dotenv').config();

const need = (name) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}. Copy .env.example to .env and set it.`);
  return v;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL, // checked in platform/node.js; on Cloudflare the connection comes from Hyperdrive
  dbSsl: process.env.DB_SSL === 'true',
  jwtSecret: need('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map((s) => s.trim()),
  seedPassword: process.env.SEED_PASSWORD || 'ChangeMe123!',
};

if (env.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
module.exports = env;
module.exports.need = need;
