import { createApiServer } from './server.ts';

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);

createApiServer({ corsOrigins }).listen(port, host, () => {
  console.log(`FitCheck API listening on http://${host}:${port}`);
});
