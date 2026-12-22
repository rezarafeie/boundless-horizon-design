import { BlobError, BlobPreconditionFailedError, get, put } from '@vercel/blob';
import type { Files } from './store.js';

/** Files in the project's private Vercel Blob store. */
export class BlobFiles implements Files {
  async read(path: string) {
    // A cached copy could show an order as unpaid after it was delivered.
    const file = await get(path, { access: 'private', useCache: false });
    if (!file || file.statusCode !== 200) return null;
    return { body: await new Response(file.stream).text(), etag: file.blob.etag };
  }

  async write(path: string, body: string, etag: string | null) {
    try {
      const saved = await put(path, body, {
        access: 'private',
        contentType: 'application/json',
        allowOverwrite: etag !== null,
        ifMatch: etag ?? undefined,
      });
      return saved.etag;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return null;
      if (etag === null && error instanceof BlobError && error.message.includes('already exists')) return null;
      throw error;
    }
  }
}
