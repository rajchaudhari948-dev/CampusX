import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { env } from '@/integrations/env'
import { getSupabaseClient } from '@/integrations/supabase'
import { authService } from '@/services'
import type {
  AuthState,
  RegisterStudentInput,
  SignInCredentials,
  UpdateProfileInput,
} from '@/types'
import { AuthContext, type AuthContextValue } from './contextInstances'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: env.isSupabaseConfigured,
    isConfigured: env.isSupabaseConfigured,
    error: null,
  })
  const authTransitionRef = useRef(false)

  const refreshProfile = useCallback(async () => {
    if (!env.isSupabaseConfigured) {
      setState({
        user: null,
        isLoading: false,
        isConfigured: false,
        error: null,
      })
      return
    }

    try {
      const profile = await authService.getCurrentProfile()
      setState({
        user: profile,
        isLoading: false,
        isConfigured: true,
        error: null,
      })
    } catch (err) {
      setState({
        user: null,
        isLoading: false,
        isConfigured: true,
        error: err instanceof Error ? err.message : 'Failed to load profile',
      })
    }
  }, [])

  useEffect(() => {
    let active = true

    async function syncInitialSession() {
      if (!env.isSupabaseConfigured) return
      try {
        const profile = await authService.getCurrentProfile()
        if (active) {
          setState({
            user: profile,
            isLoading: false,
            isConfigured: true,
            error: null,
          })
        }
      } catch (err) {
        if (active) {
          setState({
            user: null,
            isLoading: false,
            isConfigured: true,
            error: err instanceof Error ? err.message : 'Failed to load profile',
          })
        }
      }
    }

    void syncInitialSession()

    const supabase = getSupabaseClient()
    if (!supabase) {
      return () => {
        active = false
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setState({
          user: null,
          isLoading: false,
          isConfigured: env.isSupabaseConfigured,
          error: null,
        })
        return
      }
      if (!authTransitionRef.current) {
        void refreshProfile()
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [refreshProfile])

  const signInStudent = useCallback(async (credentials: SignInCredentials) => {
    authTransitionRef.current = true
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    try {
      const profile = await authService.signInStudent(credentials)
      setState({
        user: profile,
        isLoading: false,
        isConfigured: env.isSupabaseConfigured,
        error: null,
      })
      return profile
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed'
      setState({
        user: null,
        isLoading: false,
        isConfigured: env.isSupabaseConfigured,
        error: message,
      })
      throw err
    } finally {
      authTransitionRef.current = false
    }
  }, [])

  const signInAdmin = useCallback(async (credentials: SignInCredentials) => {
    authTransitionRef.current = true
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    try {
      const profile = await authService.signInAdmin(credentials)
      setState({
        user: profile,
        isLoading: false,
        isConfigured: env.isSupabaseConfigured,
        error: null,
      })
      return profile
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Admin authentication failed'
      setState({
        user: null,
        isLoading: false,
        isConfigured: env.isSupabaseConfigured,
        error: message,
      })
      throw err
    } finally {
      authTransitionRef.current = false
    }
  }, [])

  const registerStudent = useCallback(
    async (input: RegisterStudentInput) => {
      authTransitionRef.current = true
      setState((prev) => ({ ...prev, isLoading: true, error: null }))
      try {
        const result = await authService.registerStudent(input)
        if (!result.requiresEmailVerification) {
          await refreshProfile()
        } else {
          setState((prev) => ({ ...prev, isLoading: false }))
        }
        return result
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed'
        setState((prev) => ({ ...prev, isLoading: false, error: message }))
        throw err
      } finally {
        authTransitionRef.current = false
      }
    },
    [refreshProfile],
  )

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!state.user) {
        throw new Error('You must be signed in to update your profile.')
      }
      const updated = await authService.updateCurrentProfile(state.user.id, input)
      setState((prev) => ({
        ...prev,
        user: updated,
        error: null,
      }))
      return updated
    },
    [state.user],
  )

  const requestPasswordReset = useCallback(async (email: string) => {
    await authService.requestPasswordReset(email)
  }, [])

  const updatePassword = useCallback(async (newPassword: string) => {
    await authService.updatePassword(newPassword)
  }, [])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setState({
      user: null,
      isLoading: false,
      isConfigured: env.isSupabaseConfigured,
      error: null,
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signInStudent,
      signInAdmin,
      registerStudent,
      updateProfile,
      requestPasswordReset,
      updatePassword,
      signOut,
      refreshProfile,
    }),
    [
      state,
      signInStudent,
      signInAdmin,
      registerStudent,
      updateProfile,
      requestPasswordReset,
      updatePassword,
      signOut,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
