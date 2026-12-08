import { createContext } from 'react'
import type {
  AuthState,
  RegisterStudentInput,
  SignInCredentials,
  UpdateProfileInput,
  UserProfile,
} from '@/types'

export interface AuthContextValue extends AuthState {
  signInStudent: (credentials: SignInCredentials) => Promise<UserProfile>
  signInAdmin: (credentials: SignInCredentials) => Promise<UserProfile>
  registerStudent: (
    input: RegisterStudentInput,
  ) => Promise<{ requiresEmailVerification: boolean }>
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export interface MotionContextValue {
  reducedMotion: boolean
  isMobile: boolean
  isCoarsePointer: boolean
  scrollToTop: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
export const MotionContext = createContext<MotionContextValue | null>(null)
