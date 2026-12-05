import { Schema, model } from 'mongoose'

const refreshTokenSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true }, // sha256; the raw token is never stored
  familyId: { type: String, required: true, index: true }, // one family per login
  usedAt: { type: Date, default: null }, // set when the token is rotated
  expiresAt: { type: Date, required: true, expires: 0 }, // TTL index: MongoDB deletes expired rows
})

export const RefreshToken = model('RefreshToken', refreshTokenSchema)
