import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'

export interface AuthContextValue {
  user: User | null
  authReady: boolean
  isSigningIn: boolean
  authError: string | null
  authNotice: string | null
  clearAuthError: () => void
  clearAuthNotice: () => void
  signInWithGoogle: () => Promise<User | null>
  signInWithEmail: (email: string, pass: string) => Promise<User | null>
  signUpWithEmail: (email: string, pass: string) => Promise<User | null>
  sendPasswordReset: (email: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
