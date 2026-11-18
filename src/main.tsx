import { Component, lazy, StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/inter';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/500.css';
import '@fontsource/hind-siliguri/600.css';
import '@fontsource/hind-siliguri/700.css';
import './index.css';
import App from './App';

const AdminPage = lazy(() => import('./components/AdminPage'));
const VerifyPage = lazy(() => import('./components/VerifyPage'));
const isVerifyRoute = new URLSearchParams(location.search).has('verify');
const isAdminRoute = new URLSearchParams(location.search).has('admin');

registerSW({ immediate: true });

/** A render error shows a way out instead of a blank screen; the draft survives in localStorage, so a reload recovers it. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-6 text-center text-sm text-slate-600">
        <div className="space-y-3">
          <p className="text-base font-semibold text-slate-800">Something went wrong.</p>
          <p>Your current prescription is kept. Reload to continue.</p>
          <button className="btn-primary" onClick={() => location.reload()}>Reload</button>
          <p className="font-mono text-xs text-slate-400">{this.state.error.message}</p>
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isVerifyRoute ? <Suspense fallback={null}><VerifyPage /></Suspense> : isAdminRoute ? <Suspense fallback={null}><AdminPage /></Suspense> : <App />}
    </ErrorBoundary>
  </StrictMode>,
);
