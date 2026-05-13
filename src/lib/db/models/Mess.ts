import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';

export interface IMess extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  invite_code: string;
  admin_id: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

const MessSchema = new Schema<IMess>(
  {
    name: { type: String, required: true },
    invite_code: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomBytes(8).toString('hex'),
      index: true,
    },
    admin_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export default mongoose.models.Mess || mongoose.model<IMess>('Mess', MessSchema);
