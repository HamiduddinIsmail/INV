-- Create storage bucket for product images
-- Run this in Supabase SQL Editor or via Supabase CLI

-- Create the bucket (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for the bucket
-- Allow authenticated users to upload images (service role will handle uploads)
-- For now, we'll use service role for uploads, so we just need public read access

-- Allow public read access to images
CREATE POLICY "Public can view product images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'product-images');

-- Note: Uploads are handled via service role in the API route
-- If you want to allow direct client uploads, you can add policies like:
-- CREATE POLICY "Authenticated users can upload to their tenant folder"
-- ON storage.objects FOR INSERT
-- TO authenticated
-- WITH CHECK (bucket_id = 'product-images');

