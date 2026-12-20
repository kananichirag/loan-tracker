import "server-only";

import { isValidObjectId } from "mongoose";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { CUSTOMER_RULES, CUSTOM_FIELD_LIMITS, cleanValue, validateAll } from "@/lib/rules";
import { friendlyError, str, type ActionState } from "@/lib/validate";

export async function saveCustomer(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();

  // Same rules as the form (src/lib/rules.ts), so nothing can bypass them.
  const raw: Record<string, string> = {};
  for (const key of Object.keys(CUSTOMER_RULES)) raw[key] = str(fd, key);
  const fieldErrors = validateAll(CUSTOMER_RULES, raw);
  const val = (k: string) => cleanValue(CUSTOMER_RULES[k], raw[k]);

  const data = {
    name: val("name").replace(/\s+/g, " "),
    phone: val("phone"),
    altPhone: val("altPhone"),
    email: val("email"),
    address: val("address"),
    city: val("city"),
    pan: val("pan"),
    aadhaarLast4: val("aadhaarLast4"),
    occupation: val("occupation"),
    notes: val("notes"),
    customFields: [] as { label: string; value: string }[],
  };

  const labels = fd.getAll("cf_label").map((v) => String(v).trim());
  const values = fd.getAll("cf_value").map((v) => String(v).trim());
  const seen = new Set<string>();
  labels.forEach((label, i) => {
    const value = values[i] ?? "";
    if (!label && !value) return;
    if (!label) fieldErrors.customFields ??= `Give extra detail #${i + 1} a name`;
    else if (label.length > CUSTOM_FIELD_LIMITS.label) fieldErrors.customFields ??= `"${label.slice(0, 20)}…" name is too long`;
    else if (value.length > CUSTOM_FIELD_LIMITS.value) fieldErrors.customFields ??= `Value of "${label}" is too long (max ${CUSTOM_FIELD_LIMITS.value})`;
    else if (seen.has(label.toLowerCase())) fieldErrors.customFields ??= `"${label}" is added twice`;
    seen.add(label.toLowerCase());
    data.customFields.push({ label, value });
  });
  if (data.customFields.length > CUSTOM_FIELD_LIMITS.count) fieldErrors.customFields = `Up to ${CUSTOM_FIELD_LIMITS.count} extra details`;

  // The same mobile number on two customers is almost always a mistake.
  if (!fieldErrors.phone) {
    try {
      await connectDB();
      const dup = await Customer.findOne({ phone: data.phone, ...(id && isValidObjectId(id) ? { _id: { $ne: id } } : {}) })
        .select("name")
        .lean();
      if (dup) fieldErrors.phone = `${dup.name} already has this mobile number`;
    } catch (e) {
      console.error("saveCustomer duplicate check", e);
      return { error: friendlyError(e) };
    }
  }

  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };

  let savedId: string;
  try {
    await connectDB();
    if (id) {
      if (!isValidObjectId(id)) return { error: "Customer not found." };
      const updated = await Customer.findByIdAndUpdate(id, data, { runValidators: true });
      if (!updated) return { error: "This customer no longer exists." };
      savedId = id;
    } else {
      const created = await Customer.create(data);
      savedId = String(created._id);
    }
  } catch (e) {
    console.error("saveCustomer", e);
    return { error: friendlyError(e) };
  }

  return { ok: true, redirectTo: `/customers/${savedId}` };
}

export async function deleteCustomer(id: string): Promise<ActionState> {
  await requireAdmin();
  if (!isValidObjectId(id)) return { error: "Customer not found." };
  try {
    await connectDB();
    await Loan.deleteMany({ customer: id });
    await Customer.findByIdAndDelete(id);
  } catch (e) {
    console.error("deleteCustomer", e);
    return { error: friendlyError(e) };
  }
  return { ok: true, redirectTo: "/customers" };
}
