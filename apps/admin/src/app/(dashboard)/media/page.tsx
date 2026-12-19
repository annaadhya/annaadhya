"use client";
/**
 * /media — the Media Library.
 *
 * Every image uploaded through the admin (products, covers, CMS pages, blog
 * articles) is listed here with file info, searchable, re-usable and deletable.
 * The API backfills entries for files uploaded before the library existed, so
 * the first load shows the full history.
 *
 * Endpoints: GET /admin/media?search= · PATCH /admin/media/:id (alt) ·
 * DELETE /admin/media/:id (refused while any content still references the file).
 */
import { useEffect, useRef, useState } from "react";
import { ApiError, apiDelete, apiGet, apiPatch, can, uploadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, usePageTitle } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type { MediaItemDoc } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";

function humanBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export default function MediaLibraryPage() {
  usePageTitle("Media");
  const { principal, mode } = useAuth();
  const toast = useToast();
  const canUpload = Boolean(principal && can(principal, "media:write")) && mode?.mediaConfigured === true;

  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error, reload } = useApiQuery<MediaItemDoc[]>(
    () => apiGet<MediaItemDoc[]>(`/admin/media${searchDebounced.trim() ? `?search=${encodeURIComponent(searchDebounced.trim())}` : ""}`),
    [searchDebounced],
  );

  const items = data ?? [];

  /* --------------------------------- upload --------------------------------- */
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState<{ name: string; percent: number } | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files).slice(0, 10)) {
      try {
        setUploading({ name: file.name, percent: 0 });
        await uploadFile<MediaItemDoc>("/admin/media/upload", file, "annaadhya/media", (percent) =>
          setUploading({ name: file.name, percent }),
        );
        toast.success("Uploaded", file.name);
      } catch (err) {
        toast.error("Upload failed", err instanceof ApiError ? err.message : `${file.name} could not be uploaded.`);
      } finally {
        setUploading(null);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
    reload();
  }

  /* ---------------------------- alt text + delete ---------------------------- */
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [savingAlt, setSavingAlt] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItemDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function saveAlt(item: MediaItemDoc) {
    const alt = (altDrafts[item.id] ?? item.alt ?? "").trim();
    if (alt === (item.alt ?? "")) return;
    setSavingAlt(item.id);
    try {
      await apiPatch<MediaItemDoc>(`/admin/media/${item.id}`, { alt });
      toast.success("Alt text saved", item.originalName ?? item.storagePath);
      reload();
    } catch (err) {
      toast.error("Could not save alt text", err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setSavingAlt(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiDelete(`/admin/media/${deleteTarget.id}`);
      toast.success("Deleted", deleteTarget.originalName ?? deleteTarget.storagePath);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Media"
        eyebrow="Administration"
        description="Every image on the platform — products, covers, CMS pages and Journal articles — in one reusable library."
        actions={
          canUpload ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.avif"
                multiple
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <Button variant="primary" onClick={() => fileRef.current?.click()} disabled={uploading !== null}>
                {uploading ? `Uploading ${uploading.percent}%…` : "Upload images"}
              </Button>
            </>
          ) : null
        }
      />

      {!mode?.mediaConfigured ? (
        <div className="rounded-xl border border-tertiary/30 bg-tertiary-fixed/40 px-4 py-3 text-sm text-on-tertiary-fixed-variant">
          Media storage is not configured on this server (MEDIA_STORAGE_DIR is unset) — uploads are unavailable, but existing images remain listed.
        </div>
      ) : null}

      <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
        <input
          aria-label="Search media"
          placeholder="Search file name, folder or alt text…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11 w-full rounded-lg bg-surface-container-lowest px-4 text-body-md text-on-surface shadow-[0_0_0_1px_rgba(217,193,194,0.6)] transition-shadow focus:shadow-[0_0_0_2px_#541620] focus:outline-none"
        />
      </div>

      {error ? (
        <ErrorState message={error.message} status={error.status} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title={searchDebounced ? "No media matches this search" : "No media yet"}
          description={
            searchDebounced
              ? "Try a different file name, folder or alt-text term."
              : canUpload
                ? "Upload the first image — it becomes reusable across every surface of the platform."
                : "Images uploaded by editors with media:write will appear here."
          }
          action={
            canUpload && !searchDebounced ? (
              <Button variant="primary" onClick={() => fileRef.current?.click()}>
                Upload images
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-lowest">
              <div className="relative h-36 bg-surface-container">
                <img src={item.url} alt={item.alt ?? ""} className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute bottom-2 left-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  {item.mimeType.replace("image/", "")}
                  {item.width && item.height ? ` · ${item.width}×${item.height}` : ""}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <p className="truncate text-[13px] font-semibold text-on-surface" title={item.originalName ?? item.storagePath}>
                  {item.originalName ?? item.storagePath.split("/").pop()}
                </p>
                <p className="truncate font-mono text-[10px] text-outline" title={item.storagePath}>
                  {item.folder ?? item.storagePath.split("/").slice(0, -1).join("/")} · {humanBytes(item.bytes)}
                </p>
                <input
                  aria-label={`Alt text for ${item.originalName ?? item.storagePath}`}
                  placeholder="Alt text — describe this image"
                  value={altDrafts[item.id] ?? item.alt ?? ""}
                  onChange={(e) => setAltDrafts((d) => ({ ...d, [item.id]: e.target.value }))}
                  onBlur={() => void saveAlt(item)}
                  className="h-9 w-full rounded-lg bg-surface-container-lowest px-3 text-xs text-on-surface shadow-[0_0_0_1px_rgba(217,193,194,0.6)] focus:shadow-[0_0_0_2px_#541620] focus:outline-none"
                />
                <div className="mt-auto flex items-center justify-between pt-1">
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-primary underline-offset-2 hover:underline">
                    Open ↗
                  </a>
                  <Button variant="danger" size="sm" onClick={() => { setDeleteTarget(item); setDeleteError(null); }}>
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete this image?"
        description={`“${deleteTarget?.originalName ?? deleteTarget?.storagePath ?? ""}” will be removed from the server's media storage. Deleting an image still used anywhere is refused with the list of surfaces that reference it.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              Delete image
            </Button>
          </>
        }
      >
        {deleteError ? (
          <p role="alert" className="rounded-lg border border-error/30 bg-error-container px-3 py-2 text-[13px] font-medium text-on-error-container">
            {deleteError}
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}
