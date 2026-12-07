"use client";
/**
 * /seo — site-wide search-engine defaults (the whole-website SEO console, 2026-12-07).
 *
 * Writes the `seo` group of the global settings singleton via POST /admin/settings
 * (same settings:write gate as the Settings page — the API deep-merges, so only this
 * group is ever touched). Blank fields mean "use the approved storefront defaults":
 * the root layout falls back to its curated title/description, and when the keyword
 * list is empty no <meta name="keywords"> renders at all.
 *
 * What the storefront does with it (storefront root layout + src/lib PDP metadata):
 *   - metaTitle / metaDescription → the default <title> / meta description across the
 *     site; pages that define their own metadata still win over these defaults.
 *   - keywords                    → <meta name="keywords"> on every page; product
 *     pages merge these with the product's own keywords (SEO Meta Keywords field in
 *     the product editor), de-duplicated, first spelling wins, capped at 50.
 */
import { useEffect, useState } from "react";
import { ApiError, apiGet, apiPost, can } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, usePageTitle } from "@/lib/hooks";
import { formatDateTime } from "@/lib/format";
import { useToast } from "@/lib/toast";
import type { SettingsDoc } from "@/lib/types";
import { splitKeywords } from "@annaadhya/utils/seo";
import { PageHeader } from "@/components/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { TableSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { SerpPreview } from "@/components/products/form-fields";

interface FormState {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
}

function docToForm(doc: SettingsDoc): FormState {
  return {
    metaTitle: doc.seo?.metaTitle ?? "",
    metaDescription: doc.seo?.metaDescription ?? "",
    keywords: doc.seo?.keywords ?? "",
  };
}

export default function SeoPage() {
  usePageTitle("SEO");
  const { principal } = useAuth();
  const toast = useToast();
  const canWrite = can(principal, "settings:write");

  const { data, loading, error, reload } = useApiQuery<SettingsDoc>(() => apiGet("/admin/settings"));
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    if (data) {
      setForm(docToForm(data));
      setUpdatedAt(data.updatedAt);
    }
  }, [data]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  const rawKeywords = form?.keywords ?? "";
  // What the storefront renders (capped at 50) plus the uncapped count, so the
  // preview can warn when the list overflows the cap.
  const keywords = splitKeywords(rawKeywords);
  const enteredCount = splitKeywords(rawKeywords, Number.POSITIVE_INFINITY).length;
  const overflowCount = enteredCount - keywords.length;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setFormError(null);
    setSaving(true);
    try {
      // Only the seo group is sent — the API deep-merges the settings singleton,
      // so every other group (store / shipping / payments / homepage…) is untouched.
      const saved = await apiPost<SettingsDoc>("/admin/settings", {
        seo: {
          metaTitle: form.metaTitle.trim(),
          metaDescription: form.metaDescription.trim(),
          keywords: form.keywords.trim(),
        },
      });
      setForm(docToForm(saved));
      setUpdatedAt(saved.updatedAt);
      toast.success(
        "SEO settings saved",
        "The storefront picks these up within seconds (instant revalidation); without revalidation configured it takes up to ~2 minutes.",
      );
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setSaving(false);
    }
  }

  if (loading || (data && !form)) {
    return (
      <Card>
        <TableSkeleton rows={6} cols={2} />
      </Card>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <ErrorState message={error?.message ?? "SEO settings not available"} status={error?.status} onRetry={reload} />
      </Card>
    );
  }
  if (!form) return null;

  return (
    <div>
      <PageHeader
        title="SEO"
        description="Site-wide search-engine defaults: the default listing preview and the master keyword list for the whole website."
        actions={
          updatedAt ? <span className="text-xs text-ink/45">Last updated {formatDateTime(updatedAt)}</span> : undefined
        }
      />

      <form onSubmit={save} className="space-y-6" noValidate>
        {formError ? (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {formError}
          </p>
        ) : null}

        <Card>
          <CardHeader
            title="Default search listing"
            subtitle="Shown on pages that don't define their own meta title/description — the home page, the shop grid and most static pages"
          />
          <CardBody className="space-y-4">
            <SerpPreview
              url="annaadhya.com"
              title={form.metaTitle.trim() || "Annaadhya Products — Honey, Dry Fruits & Kesar (approved default)"}
              description={
                form.metaDescription.trim() ||
                "Blank uses the approved storefront description: premium-quality honey, dry fruits and kesar at reasonable prices."
              }
            />
            <Field
              label="Default meta title"
              hint={`${form.metaTitle.length} / 60 characters — blank keeps the approved default title`}
              className="md:col-span-2"
            >
              <Input
                value={form.metaTitle}
                onChange={(e) => update("metaTitle", e.target.value)}
                maxLength={180}
                placeholder="Annaadhya Products — Honey, Dry Fruits & Kesar"
                disabled={!canWrite}
              />
            </Field>
            <Field
              label="Default meta description"
              hint={`${form.metaDescription.length} / 160 characters — blank keeps the approved default description`}
              className="md:col-span-2"
            >
              <Textarea
                value={form.metaDescription}
                onChange={(e) => update("metaDescription", e.target.value)}
                rows={2}
                maxLength={320}
                placeholder="Premium-quality honey, dry fruits and kesar at reasonable prices. Packed for Indian homes with every claim verified before publication."
                disabled={!canWrite}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Site keywords"
            subtitle="The master keyword list for the whole website — rendered as the keywords meta tag on every page"
          />
          <CardBody className="space-y-4">
            <Field
              label="Keywords"
              hint="Comma-separated, in order of importance. Duplicates are removed automatically; the storefront caps the list at 50 — the numbered preview keeps count for you."
              className="md:col-span-2"
            >
              <Textarea
                value={form.keywords}
                onChange={(e) => update("keywords", e.target.value)}
                rows={4}
                maxLength={3000}
                placeholder="raw honey, wild forest honey, kesar saffron, mamra almonds, dry fruits, gift jars, natural sweetener, Meerut honey brand"
                disabled={!canWrite}
              />
            </Field>
            {keywords.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/45">
                  Live preview — {enteredCount} keyword{enteredCount === 1 ? "" : "s"} entered
                  {overflowCount > 0 ? `, first ${keywords.length} rendered` : ""} — numbered in the order the
                  storefront sends them
                </p>
                <ol className="grid gap-1.5 sm:grid-cols-2">
                  {keywords.map((k, i) => (
                    <li
                      key={k.toLowerCase()}
                      className="flex items-center gap-2 rounded-md bg-surface-soft px-2.5 py-1.5 ring-1 ring-ink/10"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 text-[10px] font-bold text-ink/60"
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 truncate text-xs font-medium text-ink/80">{k}</span>
                    </li>
                  ))}
                </ol>
                {overflowCount > 0 ? (
                  <p className="mt-2 text-xs text-ink/45">
                    The list is capped at 50 — the last {overflowCount} keyword{overflowCount === 1 ? " is" : "s are"}{" "}
                    dropped when rendering. Keep the most important ones first.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-ink/45">
                No keywords yet — the storefront renders no keywords meta tag until this list is filled in.
              </p>
            )}
            <p className="text-xs text-ink/45">
              Product pages combine these with each product&apos;s own keywords (the SEO Meta Keywords field in the
              product editor) — product keywords come first, duplicates removed.
            </p>
          </CardBody>
        </Card>

        {canWrite ? (
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              Save SEO settings
            </Button>
          </div>
        ) : (
          <Card className="p-4 text-sm text-ink/70 sm:p-6">
            You have <strong>settings:read</strong> only — fields are read-only. Ask an owner for{" "}
            <strong>settings:write</strong> to make changes.
          </Card>
        )}
      </form>
    </div>
  );
}
