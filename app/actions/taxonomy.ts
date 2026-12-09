"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/validation";
import { categoryInputSchema, tagInputSchema, fieldErrors } from "@/lib/validation";
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  updateCategory,
  updateTag,
} from "@/lib/posts/mutations";
import { NotFoundError, TaxonomyConflictError } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicContentAfterAction } from "@/lib/revalidate";

function mapTaxonomyError(error: unknown): FormState {
  if (error instanceof TaxonomyConflictError) {
    return {
      ok: false,
      message: error.message,
      fieldErrors: { name: "That name or slug is already in use." },
    };
  }
  if (error instanceof NotFoundError) {
    return { ok: false, message: error.message };
  }
  console.error("Taxonomy operation failed", error);
  return { ok: false, message: "The change could not be saved. Please try again." };
}

function refreshTaxonomyViews(): void {
  revalidatePath("/admin/taxonomy");
  revalidatePath("/admin");
  revalidatePublicContentAfterAction();
}

export async function createCategoryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = categoryInputSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    await createCategory(parsed.data);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Category created." };
}

export async function updateCategoryAction(
  id: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = categoryInputSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    await updateCategory(id, parsed.data);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Category updated." };
}

export async function createTagAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = tagInputSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    await createTag(parsed.data);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Tag created." };
}

export async function updateTagAction(
  id: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = tagInputSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  try {
    await updateTag(id, parsed.data);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Tag updated." };
}

export async function deleteCategoryAction(id: string): Promise<FormState> {
  await requireAdmin();
  try {
    await deleteCategory(id);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Category deleted. Attached posts were kept." };
}

export async function deleteTagAction(id: string): Promise<FormState> {
  await requireAdmin();
  try {
    await deleteTag(id);
  } catch (error) {
    return mapTaxonomyError(error);
  }
  refreshTaxonomyViews();
  return { ok: true, message: "Tag deleted. Attached posts were kept." };
}

export async function updateCategoryFormAction(
  previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, message: "Category not found." };
  return updateCategoryAction(id, previous, formData);
}

export async function updateTagFormAction(
  previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, message: "Tag not found." };
  return updateTagAction(id, previous, formData);
}
