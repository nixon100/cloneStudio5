import { createApiApp } from './app';

const PORT = Number(process.env.PORT) || 3000;
const app = createApiApp();

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'nixon-studio-backend' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Nixon Studio Backend listening on port ${PORT}`);
});
