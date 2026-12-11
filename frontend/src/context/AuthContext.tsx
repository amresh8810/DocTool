import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import { ensureUserProfile } from '../utils/userProfile'
import { AuthContext } from './useAuth'

function mapAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string } | null)?.code || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or resetting your password.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters including letters and numbers.'
    case 'auth/too-many-requests':
      return 'Too many authentication attempts. Please wait a minute before trying again.'
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication service. Check your connection.'
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.'
    default:
      return fallback
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const recentFailuresRef = useRef<number[]>([])
  const resetCooldownRef = useRef<number>(0)

  const checkFailureCooldown = () => {
    const now = Date.now()
    recentFailuresRef.current = recentFailuresRef.current.filter((t) => now - t < 60_000)
    if (recentFailuresRef.current.length >= 5) {
      throw new Error('Too many failed attempts. Please wait 60 seconds before trying again.')
    }
  }

  const recordFailure = () => {
    recentFailuresRef.current.push(Date.now())
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setAuthReady(true)
      if (nextUser) {
        void ensureUserProfile(nextUser).catch(() => {
          setAuthError('Unable to sync account profile right now.')
        })
      }
    })
    return unsubscribe
  }, [])

  const signInWithGoogle = async (): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    setAuthNotice(null)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      await ensureUserProfile(cred.user)
      recentFailuresRef.current = []
      return cred.user
    } catch (err: unknown) {
      const code = (err as { code?: string } | null)?.code
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider)
          return null
        } catch (redirectErr) {
          setAuthError(mapAuthError(redirectErr, 'Google sign-in failed.'))
          return null
        }
      }
      setAuthError(mapAuthError(err, 'Google sign-in failed. Please try again.'))
      return null
    } finally {
      setIsSigningIn(false)
    }
  }

  const signInWithEmail = async (email: string, pass: string): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    setAuthNotice(null)
    try {
      checkFailureCooldown()
      const cred = await signInWithEmailAndPassword(auth, email, pass)
      recentFailuresRef.current = []
      if (!cred.user.emailVerified) {
        setAuthNotice('Please verify your email address via the link sent to your inbox to enable cloud workflow sync.')
      } else {
        await ensureUserProfile(cred.user)
      }
      return cred.user
    } catch (err) {
      recordFailure()
      const friendly =
        err instanceof Error && err.message.startsWith('Too many failed attempts')
          ? err.message
          : mapAuthError(err, 'Invalid email or password.')
      setAuthError(friendly)
      throw new Error(friendly)
    } finally {
      setIsSigningIn(false)
    }
  }

  const signUpWithEmail = async (email: string, pass: string): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    setAuthNotice(null)
    try {
      checkFailureCooldown()
      const cred = await createUserWithEmailAndPassword(auth, email, pass)
      recentFailuresRef.current = []
      await sendEmailVerification(cred.user).catch(() => {})
      setAuthNotice(
        'Account created! Check your inbox for a verification email before syncing saved workflows across devices.',
      )
      return cred.user
    } catch (err) {
      recordFailure()
      const friendly =
        err instanceof Error && err.message.startsWith('Too many failed attempts')
          ? err.message
          : mapAuthError(err, 'Failed to create account.')
      setAuthError(friendly)
      throw new Error(friendly)
    } finally {
      setIsSigningIn(false)
    }
  }

  const sendPasswordReset = async (email: string): Promise<void> => {
    setIsSigningIn(true)
    setAuthError(null)
    setAuthNotice(null)
    try {
      const now = Date.now()
      if (now - resetCooldownRef.current < 30_000) {
        throw new Error('Please wait 30 seconds before requesting another password reset email.')
      }
      await sendPasswordResetEmail(auth, email)
      resetCooldownRef.current = now
      setAuthNotice('If an account exists for that email, a password reset link has been sent.')
    } catch (err) {
      const friendly =
        err instanceof Error && err.message.startsWith('Please wait 30 seconds')
          ? err.message
          : mapAuthError(err, 'Unable to send password reset email.')
      setAuthError(friendly)
      throw new Error(friendly)
    } finally {
      setIsSigningIn(false)
    }
  }

  const logout = async () => {
    setAuthError(null)
    setAuthNotice(null)
    await signOut(auth)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        authNotice,
        clearAuthError: () => setAuthError(null),
        clearAuthNotice: () => setAuthNotice(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
