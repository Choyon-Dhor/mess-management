import mongoose, { Document, Schema } from 'mongoose';

export interface IMembership extends Document {
  _id: mongoose.Types.ObjectId;
  mess_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  role: 'admin' | 'member';
  is_active: boolean;
  joined_at: Date;
}

const MembershipSchema = new Schema<IMembership>(
  {
    mess_id: { type: Schema.Types.ObjectId, ref: 'Mess', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
    is_active: { type: Boolean, default: true },
    joined_at: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

MembershipSchema.index({ mess_id: 1, user_id: 1 }, { unique: true });

export default mongoose.models.Membership || mongoose.model<IMembership>('Membership', MembershipSchema);
