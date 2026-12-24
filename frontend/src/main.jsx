import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Route, RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router';
import '@fontsource-variable/figtree';
import '@fontsource-variable/outfit';
import './index.css';
import AppLayout from './components/AppLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { AdminOnly, GuestOnly, RequireLogin } from './components/RouteGuards.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Admin from './pages/admin/Admin.jsx';
import Chat from './pages/Chat.jsx';
import Chats from './pages/Chats.jsx';
import Classes from './pages/Classes.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Matches from './pages/Matches.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Ripple from './pages/Ripple.jsx';
import Swaps from './pages/Swaps.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';

// createBrowserRouter is needed for useBlocker (the "unsaved changes" warning).
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route errorElement={<ErrorBoundary />}>
      <Route path="/" element={<Landing />} />
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      {/* Opened from emails, so they work logged in or logged out. */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route element={<RequireLogin />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/swaps" element={<Swaps />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/chats" element={<Chats />} />
          <Route path="/chats/:id" element={<Chat />} />
          <Route path="/ripple" element={<Ripple />} />
          <Route path="/profile" element={<Profile />} />
          <Route element={<AdminOnly />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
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
