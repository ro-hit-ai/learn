import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { registerSchema } from '../controllers/authController.js';
import { AppError, notFound } from '../errors.js';

// Sets a new password for an existing account. Used by `npm run reset-password`.
// It is deliberately not an API route: only someone with access to this computer and database can run it.
export async function resetPassword(email, newPassword) {
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user) throw notFound('Account');
  const checked = registerSchema.shape.password.safeParse(newPassword);
  if (!checked.success) throw new AppError(400, 'VALIDATION_ERROR', checked.error.issues[0].message);
  user.passwordHash = await bcrypt.hash(checked.data, 12);
  await user.save();
  return user;
}
