import { useEffect, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import { ensureUserProfile } from '../utils/userProfile'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setAuthReady(true)
      if (nextUser) {
        void ensureUserProfile(nextUser).catch((err) => {
          setAuthError(err instanceof Error ? err.message : 'Unable to sync account profile.')
        })
      }
    })
    return unsubscribe
  }, [])

  const signInWithGoogle = async (): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      await ensureUserProfile(cred.user)
      return cred.user
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed. Please try again.'
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg)
      }
      return null
    } finally {
      setIsSigningIn(false)
    }
  }

  const signInWithEmail = async (email: string, pass: string): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass)
      await ensureUserProfile(cred.user)
      return cred.user
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password.'
      setAuthError(msg)
      throw err
    } finally {
      setIsSigningIn(false)
    }
  }

  const signUpWithEmail = async (email: string, pass: string): Promise<User | null> => {
    setIsSigningIn(true)
    setAuthError(null)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass)
      await ensureUserProfile(cred.user)
      return cred.user
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create account.'
      setAuthError(msg)
      throw err
    } finally {
      setIsSigningIn(false)
    }
  }

  const logout = async () => {
    setAuthError(null)
    await signOut(auth)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
