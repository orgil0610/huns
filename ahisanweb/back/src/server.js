const env = require('./config/env');
const app = require('./app');
const { pool } = require('./config/db');

const server = app.listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`));
const stop = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGINT', stop); process.on('SIGTERM', stop);
