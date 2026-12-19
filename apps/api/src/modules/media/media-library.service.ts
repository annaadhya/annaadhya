/**
 * MediaLibraryService — the browse/annotate/delete layer on top of the
 * self-hosted media storage (Hostinger disk). Uploads already persist files via
 * MediaService; this service additionally keeps a `mediaItems` document per
 * file (original name, dimensions, alt text, uploader) so the admin panel gets
 * a real library instead of a bag of URLs.
 *
 * Backfill: files uploaded BEFORE this service existed (products, covers, CMS
 * images) have no document — the first admin list pass scans the media root
 * and registers every not-yet-known image, so the library shows the full
 * history. Dimensions are parsed from the image headers (PNG/JPEG/GIF/WebP)
 * with a small dependency-free reader; when a format can't be parsed the
 * fields are simply omitted (never guessed).
 *
 * Deletes check real usage first: every collection that can embed media
 * (products, categories, pages, blog articles, homepage, settings) is scanned
 * for the file's storage path; a file still referenced anywhere is refused
 * with a 409 instead of silently breaking a live page.
 */
import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { readdir, stat, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import {
  COLLECTIONS,
  type MediaItemDoc,
  type PageDoc,
  type BlogArticleDoc,
  type CategoryDoc,
  type ProductDoc,
} from "@annaadhya/contracts";
import { conflict, notFound, type DataClient } from "@annaadhya/data-core";
import { DATA_CLIENT } from "../../data/data.module";
import { resolveMediaDir } from "../../config/env";
import type { StoredMedia } from "./media.service";

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

/* --------------------------- dimension reader (0-dep) -------------------------- */

/** Best-effort intrinsic image size from the file header — PNG, JPEG, GIF, WebP.
 *  Returns undefined for anything it can't parse (never invents numbers). */
export function imageDimensions(buffer: Buffer): { width: number; height: number } | undefined {
  try {
    if (buffer.length < 10) return undefined;
    // PNG: 8-byte signature, IHDR at fixed offset.
    if (buffer.length >= 24 && buffer.subarray(0, 8).toString("latin1") === "\x89PNG\r\n\x1a\n") {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    // GIF: "GIF8" + logical screen descriptor (little-endian).
    if (buffer.subarray(0, 4).toString("latin1") === "GIF8") {
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
    }
    // WebP: RIFF container with WEBP marker; three chunk flavours.
    if (buffer.length >= 32 && buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP") {
      const chunk = buffer.subarray(12, 16).toString("latin1");
      if (chunk === "VP8X") {
        // Canvas size stored as 24-bit LE minus one, at offsets 24 (width) and 27 (height).
        const width = buffer.readUIntLE(24, 3) + 1;
        const height = buffer.readUIntLE(27, 3) + 1;
        return { width, height };
      }
      if (chunk === "VP8 ") {
        // Lossy: after the 3-byte frame tag + 3-byte start code, two 14-bit values (minus one).
        const w = buffer.readUInt16LE(26) & 0x3fff;
        const h = buffer.readUInt16LE(28) & 0x3fff;
        return { width: w + 1, height: h + 1 };
      }
      if (chunk === "VP8L") {
        // Lossless: packed bit fields starting at byte 21.
        const bits = buffer.readUInt32LE(21);
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >> 14) & 0x3fff) + 1;
        return { width, height };
      }
      return undefined;
    }
    // JPEG: walk the segment markers until a SOFn carries the dimensions.
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buffer[offset + 1];
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        const length = buffer.readUInt16BE(offset + 2);
        // SOF0-SOF15 except DHT (C4), JPG (C8), DAC (CC).
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
        }
        offset += 2 + length;
      }
      return undefined;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function mediaDocId(storagePath: string): string {
  return `media_${createHash("sha256").update(storagePath).digest("hex").slice(0, 24)}`;
}

@Injectable()
export class MediaLibraryService {
  constructor(@Inject(DATA_CLIENT) private readonly data: DataClient) {}

  /** Persist the library document for a fresh upload (called by the upload endpoint). */
  async recordUpload(
    stored: StoredMedia,
    originalName: string,
    folder: string,
    buffer: Buffer | undefined,
    uploaderName?: string,
  ): Promise<MediaItemDoc> {
    const dimensions = buffer ? imageDimensions(buffer) : undefined;
    const now = Date.now();
    const doc: MediaItemDoc = {
      id: mediaDocId(stored.storagePath),
      url: stored.url,
      storagePath: stored.storagePath,
      bytes: stored.bytes,
      mimeType: stored.mimeType,
      originalName,
      folder,
      ...(dimensions ?? {}),
      ...(uploaderName ? { uploadedByName: uploaderName } : {}),
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    };
    const existing = await this.data.get<MediaItemDoc>(COLLECTIONS.mediaItems, doc.id);
    if (existing) return existing;
    await this.data.set(COLLECTIONS.mediaItems, doc.id, doc, { isDemo: false });
    return doc;
  }

  /** Register a file found on disk that has no library document yet (backfill). */
  private async backfillFromDisk(): Promise<number> {
    let root: string;
    try {
      root = resolveMediaDir();
      await stat(root);
    } catch {
      return 0; // no media storage on this server — nothing to backfill
    }
    const known = new Set((await this.data.list<MediaItemDoc>(COLLECTIONS.mediaItems)).map((m) => m.storagePath));
    let added = 0;
    const walk = async (dir: string, rel: string): Promise<void> => {
      const entries = await readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          await walk(resolve(dir, entry.name), childRel);
          continue;
        }
        const ext = (entry.name.split(".").pop() ?? "").toLowerCase();
        if (!IMAGE_EXTENSIONS.has(ext) || known.has(childRel)) continue;
        const abs = resolve(dir, entry.name);
        try {
          const info = await stat(abs);
          const buffer = await import("node:fs/promises").then((fs) => fs.readFile(abs));
          const dims = imageDimensions(buffer);
          const now = Date.now();
          await this.data.set(
            COLLECTIONS.mediaItems,
            mediaDocId(childRel),
            {
              id: mediaDocId(childRel),
              url: `/uploads/${childRel}`,
              storagePath: childRel,
              bytes: info.size,
              mimeType: ext === "jpg" ? "image/jpeg" : `image/${ext === "jpeg" ? "jpeg" : ext}`,
              originalName: entry.name,
              folder: childRel.split("/").slice(0, -2).join("/") || "annaadhya",
              ...(dims ?? {}),
              createdAt: info.birthtimeMs || now,
              updatedAt: info.mtimeMs || now,
              isDemo: false,
            },
            { isDemo: false },
          );
          known.add(childRel);
          added += 1;
        } catch {
          // Unreadable file — skip it; it will be retried on the next list pass.
        }
      }
    };
    await walk(root, "");
    return added;
  }

  /** Library listing with optional search; backfills disk files on first pass. */
  async list(opts: { search?: string; limit?: number } = {}): Promise<MediaItemDoc[]> {
    await this.backfillFromDisk();
    let rows = (await this.data.list<MediaItemDoc>(COLLECTIONS.mediaItems)).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
    );
    const search = opts.search?.trim().toLowerCase();
    if (search) {
      rows = rows.filter(
        (r) =>
          r.originalName?.toLowerCase().includes(search) ||
          r.storagePath.toLowerCase().includes(search) ||
          r.alt?.toLowerCase().includes(search) ||
          r.folder?.toLowerCase().includes(search),
      );
    }
    return typeof opts.limit === "number" ? rows.slice(0, opts.limit) : rows;
  }

  async getById(id: string): Promise<MediaItemDoc> {
    const doc = await this.data.get<MediaItemDoc>(COLLECTIONS.mediaItems, id);
    if (!doc) throw notFound("Media item not found");
    return doc;
  }

  /** Update the alt text (the only editable library field — path/bytes are facts). */
  async updateAlt(id: string, alt?: string): Promise<MediaItemDoc> {
    const existing = await this.getById(id);
    const doc: MediaItemDoc = { ...existing, ...(alt ? { alt } : {}), updatedAt: Date.now() };
    await this.data.set(COLLECTIONS.mediaItems, id, doc, { isDemo: existing.isDemo });
    return doc;
  }

  /** Delete doc + file, refusing when anything still references the file. */
  async remove(id: string): Promise<{ deleted: true }> {
    const existing = await this.getById(id);
    const inUse = await this.findUsage(existing.storagePath);
    if (inUse.length > 0) {
      throw conflict(
        `This image is still in use by: ${inUse.join(", ")}. Remove it there first, then delete it from the library.`,
      );
    }
    try {
      const abs = resolve(resolveMediaDir(), existing.storagePath);
      const mediaRoot = resolveMediaDir();
      if (abs.startsWith(mediaRoot)) await unlink(abs);
    } catch {
      // File already gone (or storage dir moved) — the library entry is still removable.
    }
    await this.data.delete(COLLECTIONS.mediaItems, id);
    return { deleted: true };
  }

  /** Every surface that can embed a media URL, scanned for the storage path.
   *  Matching on the storage path catches both URL shapes (absolute origin
   *  URLs and site-rooted /uploads/... paths). */
  private async findUsage(storagePath: string): Promise<string[]> {
    const usage: string[] = [];
    const contains = (value: unknown): boolean => {
      try {
        return JSON.stringify(value).includes(storagePath);
      } catch {
        return false;
      }
    };
    const products = await this.data.list<ProductDoc>(COLLECTIONS.products);
    if (products.some(contains)) usage.push("products");
    const categories = await this.data.list<CategoryDoc>(COLLECTIONS.categories);
    if (categories.some(contains)) usage.push("categories");
    const pages = await this.data.list<PageDoc>(COLLECTIONS.pages);
    if (pages.some(contains)) usage.push("pages");
    const articles = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles);
    if (articles.some(contains)) usage.push("blog articles");
    const homepage = await this.data.list(COLLECTIONS.homepage);
    if (homepage.some(contains)) usage.push("homepage sections");
    const settings = await this.data.list(COLLECTIONS.settings);
    if (settings.some(contains)) usage.push("store settings");
    return usage;
  }
}
