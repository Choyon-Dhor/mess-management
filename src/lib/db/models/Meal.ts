import mongoose, { Document, Schema } from 'mongoose';

export interface IMeal extends Document {
  _id: mongoose.Types.ObjectId;
  mess_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  date: Date;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  created_at: Date;
  updated_at: Date;
}

const MealSchema = new Schema<IMeal>(
  {
    mess_id: { type: Schema.Types.ObjectId, ref: 'Mess', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    breakfast: { type: Boolean, default: false },
    lunch: { type: Boolean, default: false },
    dinner: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

// Compound unique index — prevents duplicate meal records
MealSchema.index({ mess_id: 1, user_id: 1, date: 1 }, { unique: true });
// Query index for date-range fetches
MealSchema.index({ mess_id: 1, date: 1 });

export default mongoose.models.Meal || mongoose.model<IMeal>('Meal', MealSchema);
