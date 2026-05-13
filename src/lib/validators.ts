import { z } from 'zod';

export const CreateMessSchema = z.object({
  name: z.string().min(2).max(100).trim(),
});

export const JoinMessSchema = z.object({
  invite_code: z.string().length(16),
});

export const ToggleMealSchema = z.object({
  mealType: z.enum(['breakfast', 'lunch', 'dinner']),
  value: z.boolean(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const AdminToggleMealSchema = ToggleMealSchema.extend({
  userId: z.string().min(1),
});

export const CreateExpenseSchema = z.object({
  amount: z.number().positive().max(1_000_000),
  description: z.string().min(1).max(500).trim(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receipt_url: z.string().url().optional(),
  receipt_public_id: z.string().optional(),
});

export const UpdateExpenseSchema = z.object({
  expense_id: z.string().min(1),
  amount: z.number().positive().max(1_000_000),
  description: z.string().min(1).max(500).trim(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receipt_url: z.string().url().optional(),
  receipt_public_id: z.string().optional(),
});

export const CreateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200).trim(),
  body: z.string().min(1).max(5000).trim(),
});

export const AddCommentSchema = z.object({
  text: z.string().min(1).max(1000).trim(),
});

export const MonthQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2099),
});

export const TransferAdminSchema = z.object({
  new_admin_id: z.string().min(1),
});
