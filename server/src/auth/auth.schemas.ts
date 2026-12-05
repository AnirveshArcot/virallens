import { z } from 'zod'

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.email('Invalid email').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72), // bcrypt reads 72 bytes at most
})

export const loginSchema = z.object({
  email: z.email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})
