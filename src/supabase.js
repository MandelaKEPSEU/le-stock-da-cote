import { createClient } from '@supabase/supabase-js';
export const db = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);
export async function result(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
export async function photos(rows) {
  return Promise.all(
    rows.map(async (r) => ({
      ...r,
      listing_images: await Promise.all(
        (r.listing_images || []).map(async (i) => ({
          ...i,
          url: i.storage_path
            ? (await db.storage.from('listing-images').createSignedUrl(i.storage_path, 3600)).data
                ?.signedUrl
            : i.image_url,
        }))
      ),
    }))
  );
}
