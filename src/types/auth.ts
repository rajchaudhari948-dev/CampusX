export type UserRole = 'student' | 'admin'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  role: UserRole
  department?: string
  yearOfStudy?: string
  studentId?: string
  createdAt: string
}

export interface RegisterStudentInput {
  fullName: string
  email: string
  password: string
  department: string
  yearOfStudy: string
  studentId: string
}

export interface UpdateProfileInput {
  fullName: string
  department: string
  yearOfStudy: string
  studentId: string
}

export interface SignInCredentials {
  email: string
  password: string
  rememberSession?: boolean
}

export interface AuthState {
  user: UserProfile | null
  isLoading: boolean
  isConfigured: boolean
  error: string | null
}
