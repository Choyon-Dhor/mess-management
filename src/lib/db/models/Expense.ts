import mongoose, { Document, Schema } from 'mongoose';

export interface IExpense extends Document {
  _id: mongoose.Types.ObjectId;
  mess_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  amount: number;
  description: string;
  receipt_url?: string;
  receipt_public_id?: string;
  expense_date: Date;
  created_at: Date;
  updated_at: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    mess_id: { type: Schema.Types.ObjectId, ref: 'Mess', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, maxlength: 500 },
    receipt_url: { type: String },
    receipt_public_id: { type: String },
    expense_date: { type: Date, required: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

ExpenseSchema.index({ mess_id: 1, expense_date: 1 });

export default mongoose.models.Expense || mongoose.model<IExpense>('Expense', ExpenseSchema);
