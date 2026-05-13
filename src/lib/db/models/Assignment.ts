import mongoose, { Document, Schema } from 'mongoose';

export interface IAssignment extends Document {
  _id: mongoose.Types.ObjectId;
  mess_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  year: number;
  month: number;
  start_date: Date;
  end_date: Date;
}

const AssignmentSchema = new Schema<IAssignment>(
  {
    mess_id: { type: Schema.Types.ObjectId, ref: 'Mess', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    year: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
  },
  { timestamps: false }
);

AssignmentSchema.index({ mess_id: 1, year: 1, month: 1 });
AssignmentSchema.index({ mess_id: 1, user_id: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.models.Assignment || mongoose.model<IAssignment>('Assignment', AssignmentSchema);
