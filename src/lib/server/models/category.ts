import { type Model, model, models, Schema, type Types } from "mongoose";

import { SLUG_PATTERN } from "./shared";

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, match: SLUG_PATTERN, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500 },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

CategorySchema.index({ isActive: 1, displayOrder: 1 });

export const CategoryModel =
  (models.Category as Model<ICategory> | undefined) ?? model<ICategory>("Category", CategorySchema);
