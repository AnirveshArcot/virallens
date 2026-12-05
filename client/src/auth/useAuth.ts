import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as authApi from '../api/auth.ts'
import { queryKeys } from '../queryKeys.ts'

/** The current user and the actions that change who is logged in. */
export function useAuth() {
  const queryClient = useQueryClient()
  const { data: user, isLoading } = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: authApi.getCurrentUser,
    staleTime: Infinity, // only login, signup and logout change it
  })

  return {
    user: user ?? null,
    isLoading,

    async login(fields: authApi.LoginFields) {
      queryClient.setQueryData(queryKeys.currentUser, await authApi.login(fields))
    },

    async signup(fields: authApi.SignupFields) {
      queryClient.setQueryData(queryKeys.currentUser, await authApi.signup(fields))
    },

    async logout() {
      await authApi.logout()
      // Setting the user to null sends the app to /login; then drop everything
      // else that was cached, so the next user never sees this user's data.
      queryClient.setQueryData(queryKeys.currentUser, null)
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.currentUser[0] })
    },
  }
}
