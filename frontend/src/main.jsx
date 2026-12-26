import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, Outlet, Route, RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router';
import '@fontsource-variable/hanken-grotesk';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { PageLoading } from './components/States.jsx';
import { GuestOnly, RequireLogin } from './components/RouteGuards.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { PopupProvider } from './context/PopupContext.jsx';
import Landing from './pages/Landing.jsx';
import { lazyPage } from './utils/lazyPage.js';

// The landing page comes along at once, because first-time visitors start
// there. The others are downloaded when they are opened.
const account = () => import('./pages/account.js');
const member = () => import('./pages/member.js');
const admin = () => import('./pages/admin/Admin.jsx');
const info = () => import('./pages/info.jsx');
const notFound = () => import('./pages/NotFound.jsx');

// createBrowserRouter is needed for useBlocker (the "unsaved changes" warning).
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<PopupProvider><Outlet /></PopupProvider>} errorElement={<ErrorBoundary />} hydrateFallbackElement={<PageLoading />}>
      <Route path="/" element={<Landing />} />
      <Route path="/about" lazy={lazyPage(info, 'About')} />
      <Route path="/privacy" lazy={lazyPage(info, 'Privacy')} />
      <Route path="/contact" lazy={lazyPage(info, 'Contact')} />
      <Route element={<GuestOnly />}>
        <Route path="/login" lazy={lazyPage(account, 'Login')} />
        <Route path="/register" lazy={lazyPage(account, 'Register')} />
        <Route path="/forgot-password" lazy={lazyPage(account, 'ForgotPassword')} />
      </Route>
      {/* Opened from an email, so it works logged in or logged out. */}
      <Route path="/reset-password" lazy={lazyPage(account, 'ResetPassword')} />
      {/* Old emails had a link to this page. The code is asked for on the dashboard. */}
      <Route path="/verify-email" element={<Navigate to="/dashboard" replace />} />
      <Route element={<RequireLogin />}>
        <Route lazy={lazyPage(member, 'AppLayout')}>
          <Route path="/dashboard" lazy={lazyPage(member, 'Dashboard')} />
          <Route path="/matches" lazy={lazyPage(member, 'Matches')} />
          <Route path="/swaps" lazy={lazyPage(member, 'Swaps')} />
          <Route path="/classes" lazy={lazyPage(member, 'Classes')} />
          <Route path="/chats" lazy={lazyPage(member, 'Chats')} />
          <Route path="/chats/:id" lazy={lazyPage(member, 'Chat')} />
          <Route path="/ripple" lazy={lazyPage(member, 'Ripple')} />
          <Route path="/profile" lazy={lazyPage(member, 'Profile')} />
        </Route>
      </Route>
      {/* A separate site with its own login. Members never see a link to it. */}
      <Route path="/admin/login" lazy={lazyPage(admin, 'AdminLogin')} />
      <Route path="/admin" lazy={lazyPage(admin, 'AdminLayout')}>
        <Route index lazy={lazyPage(admin, 'Overview')} />
        <Route path="reports" lazy={lazyPage(admin, 'Reports')} />
        <Route path="members" lazy={lazyPage(admin, 'Members')} />
        <Route path="skills" lazy={lazyPage(admin, 'Skills')} />
      </Route>
      <Route path="*" lazy={lazyPage(notFound)} />
    </Route>,
  ),
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
);
