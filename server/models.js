import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const userSchema = new Schema({ name: { type: String, required: true }, username: { type: String, required: true, unique: true, lowercase: true }, email: { type: String, required: true, unique: true, lowercase: true }, passwordHash: { type: String, required: true }, avatarUrl: String, interests: { type: [String], default: [] } }, { timestamps: true });
const eventSchema = new Schema({ organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true }, title: { type: String, required: true }, description: { type: String, required: true }, eventDate: { type: String, required: true }, startTime: { type: String, required: true }, endTime: { type: String, required: true }, category: { type: String, required: true }, venue: { type: String, required: true }, locationLabel: { type: String, required: true }, latitude: { type: Number, required: true }, longitude: { type: Number, required: true }, capacity: { type: Number, required: true, min: 1 }, registeredCount: { type: Number, default: 0 }, coverImage: String, checkinCode: { type: String, required: true } }, { timestamps: true });
const registrationSchema = new Schema({ event: { type: Schema.Types.ObjectId, ref: 'Event', required: true }, user: { type: Schema.Types.ObjectId, ref: 'User', required: true }, status: { type: String, enum: ['registered', 'waitlisted'], required: true }, checkedInAt: Date }, { timestamps: true });
registrationSchema.index({ event: 1, user: 1 }, { unique: true });
registrationSchema.index({ event: 1, status: 1, createdAt: 1 });
const messageSchema = new Schema({ event: { type: Schema.Types.ObjectId, ref: 'Event', required: true }, user: { type: Schema.Types.ObjectId, ref: 'User', required: true }, body: { type: String, required: true, maxlength: 800 } }, { timestamps: true });
messageSchema.index({ event: 1, createdAt: 1 });
export const User = model('User', userSchema);
export const Event = model('Event', eventSchema);
export const Registration = model('Registration', registrationSchema);
export const Message = model('Message', messageSchema);
