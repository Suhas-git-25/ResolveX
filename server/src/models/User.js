import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
}, { timestamps: true, toJSON: { transform: (_doc, value) => { delete value.passwordHash; delete value.__v; return value; } } });

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);
