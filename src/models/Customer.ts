import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CustomFieldSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    value: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    altPhone: { type: String, default: "", trim: true, maxlength: 20 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 120 },
    address: { type: String, default: "", trim: true, maxlength: 500 },
    city: { type: String, default: "", trim: true, maxlength: 80 },
    pan: { type: String, default: "", trim: true, uppercase: true, maxlength: 10 },
    aadhaarLast4: { type: String, default: "", trim: true, maxlength: 4 },
    occupation: { type: String, default: "", trim: true, maxlength: 120 },
    notes: { type: String, default: "", trim: true, maxlength: 2000 },
    customFields: { type: [CustomFieldSchema], default: [] },
  },
  { timestamps: true },
);

CustomerSchema.index({ name: 1 });
CustomerSchema.index({ phone: 1 });

export type CustomerDoc = InferSchemaType<typeof CustomerSchema> & { _id: mongoose.Types.ObjectId };

export const Customer: Model<CustomerDoc> =
  (mongoose.models.Customer as Model<CustomerDoc>) ||
  mongoose.model<CustomerDoc>("Customer", CustomerSchema);
