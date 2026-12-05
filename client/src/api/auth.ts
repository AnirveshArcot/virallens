import { ApiError, api } from './http.ts'
import type { User } from './types.ts'

export type SignupFields = { name: string; email: string; password: string }
export type LoginFields = { email: string; password: string }

/** The logged-in user, or null when nobody is logged in. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    return (await api.get<User>('/auth/me')).data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const signup = async (fields: SignupFields) => (await api.post<User>('/auth/signup', fields)).data

export const login = async (fields: LoginFields) => (await api.post<User>('/auth/login', fields)).data

export const logout = async () => {
  await api.post('/auth/logout')
}
