import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env, isProduction } from './config/env.js';
import { explore } from './controllers/exploreController.js';
import { createExploreLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/error.js';
import { sendsRealMail } from './services/mailer.js';
import { usesGoogleMeet } from './services/videoLinks.js';
import { createAdminRoutes } from './routes/adminRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createChatRoutes } from './routes/chatRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import rippleRoutes from './routes/rippleRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import { createSwapRoutes } from './routes/swapRoutes.js';
import teacherRoutes from './routes/teacherRoutes.js';
import userRoutes from './routes/userRoutes.js';

// In production one server sends both the API and the built React app. Same
// address means the login cookie just works, with no CORS setup.
function serveWebsite(app) {
  const dist = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
  // File names in /assets change with their content, so cache them for long.
  app.use('/assets', express.static(`${dist}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist, { index: false }));
  // Every other page is handled by React Router.
  app.get('/{*path}', (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: dist });
  });
}

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  // API answers are per-user, so browsers and proxies must not cache them.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // To check TRUST_PROXY after deploying: `ip` must be the caller's own address.
  // `proxies` is how many addresses the proxies in front reported.
  app.get('/api/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      ok: dbReady,
      email: sendsRealMail,
      video: usesGoogleMeet ? 'google' : env.JITSI_HOST,
      ip: req.ip,
      proxies: (req.get('x-forwarded-for') ?? '').split(',').filter(Boolean).length,
    });
  });

  app.get('/api/explore', createExploreLimiter(), explore);
  app.use('/api/auth', createAuthRoutes());
  app.use('/api/profile', profileRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/teachers', teacherRoutes);
  app.use('/api/swaps', createSwapRoutes());
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/chats', createChatRoutes());
  app.use('/api/ripple', rippleRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/admin', createAdminRoutes());
  app.use('/api', notFound);

  if (isProduction) serveWebsite(app);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
