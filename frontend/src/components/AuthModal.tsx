import { useState } from 'react'
import { useAuth } from '../context/useAuth'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'signin' | 'signup'
}

export function AuthModal({ isOpen, onClose, initialMode = 'signin' }: AuthModalProps) {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    isSigningIn,
    authError,
    authNotice,
    clearAuthError,
    clearAuthNotice,
  } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [localSuccess, setLocalSuccess] = useState<string | null>(null)

  if (!isOpen) return null

  const switchMode = (nextMode: 'signin' | 'signup' | 'reset') => {
    setMode(nextMode)
    setLocalError(null)
    setLocalSuccess(null)
    clearAuthError()
    clearAuthNotice()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setLocalSuccess(null)
    clearAuthError()
    clearAuthNotice()

    const cleanEmail = email.trim()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.')
      return
    }

    if (mode === 'reset') {
      try {
        await sendPasswordReset(cleanEmail)
        setLocalSuccess('If an account exists for that email, a password reset link has been sent.')
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Unable to send password reset email.')
      }
      return
    }

    const cleanPass = password.trim()
    if (!cleanPass) {
      setLocalError('Please enter your password.')
      return
    }

    try {
      if (mode === 'signup') {
        if (cleanPass.length < 8 || !/[a-zA-Z]/.test(cleanPass) || !/\d/.test(cleanPass)) {
          setLocalError('Password must be at least 8 characters and include both letters and numbers.')
          return
        }
        await signUpWithEmail(cleanEmail, cleanPass)
        setLocalSuccess('Account created! Please check your inbox to verify your email.')
      } else {
        await signInWithEmail(cleanEmail, cleanPass)
        onClose()
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed.')
    }
  }

  const handleGoogle = async () => {
    setLocalError(null)
    setLocalSuccess(null)
    clearAuthError()
    clearAuthNotice()
    const user = await signInWithGoogle()
    if (user) {
      onClose()
    }
  }

  return (
    <div className="auth-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-header">
          <h2>
            {mode === 'signup'
              ? 'Create DocuTools Account'
              : mode === 'reset'
                ? 'Reset Password'
                : 'Sign in to DocuTools'}
          </h2>
          <button type="button" className="auth-modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
              onClick={() => void handleGoogle()}
              disabled={isSigningIn}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.2v3.15C3.18 21.34 7.22 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.2C.43 8.15 0 9.89 0 12s.43 3.85 1.2 5.39l4.07-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.22 0 3.18 2.66 1.2 6.61l4.07 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="auth-divider">
              <span>or with email</span>
            </div>
          </>
        )}

        {(localError || authError) && (
          <div className="error-message" role="alert" style={{ marginBottom: 14 }}>
            {localError || authError}
          </div>
        )}

        {(localSuccess || authNotice) && (
          <div className="success-message" role="status" style={{ marginBottom: 14 }}>
            {localSuccess || authNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="tool-field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              className="page-range-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={isSigningIn}
            />
          </div>

          {mode !== 'reset' && (
            <div className="tool-field" style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="auth-password">
                  {mode === 'signup' ? 'Password (8+ chars, letters & numbers)' : 'Password'}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    className="auth-switch-link"
                    style={{ fontSize: 12 }}
                    onClick={() => switchMode('reset')}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                className="page-range-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                disabled={isSigningIn}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 18 }}
            disabled={isSigningIn}
          >
            {isSigningIn
              ? 'Processing...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                  ? 'Send Reset Link'
                  : 'Sign In'}
          </button>
        </form>

        <div className="auth-switch-row">
          {mode === 'signup' ? (
            <p>
              Already have an account?{' '}
              <button type="button" className="auth-switch-link" onClick={() => switchMode('signin')}>
                Sign in
              </button>
            </p>
          ) : mode === 'reset' ? (
            <p>
              Remembered your password?{' '}
              <button type="button" className="auth-switch-link" onClick={() => switchMode('signin')}>
                Back to sign in
              </button>
            </p>
          ) : (
            <p>
              Don't have an account?{' '}
              <button type="button" className="auth-switch-link" onClick={() => switchMode('signup')}>
                Create one
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
