import mongoose, { Document, Schema } from 'mongoose';

export interface IComment {
  _id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  text: string;
  created_at: Date;
}

export interface IAnnouncement extends Document {
  _id: mongoose.Types.ObjectId;
  mess_id: mongoose.Types.ObjectId;
  author_id: mongoose.Types.ObjectId;
  title: string;
  body: string;
  comments: IComment[];
  created_at: Date;
  updated_at: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 1000 },
    created_at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const AnnouncementSchema = new Schema<IAnnouncement>(
  {
    mess_id: { type: Schema.Types.ObjectId, ref: 'Mess', required: true, index: true },
    author_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 5000 },
    comments: [CommentSchema],
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

AnnouncementSchema.index({ mess_id: 1, created_at: -1 });

export default mongoose.models.Announcement || mongoose.model<IAnnouncement>('Announcement', AnnouncementSchema);
