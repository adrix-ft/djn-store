-- ==============================================================================
-- DJN TECH: SETUP SELL & REPAIR STORAGE BUCKET POLICIES & DATABASE TABLES
-- ==============================================================================
-- Run this script in the Supabase Dashboard SQL Editor:
-- https://supabase.com/dashboard/project/rudqiwifokllmjpfcnbp/sql
-- ==============================================================================

-- 1. ADD NEW COLUMNS TO TRADE-IN / SELL REQUESTS TABLE
ALTER TABLE public.trade_in_requests 
ADD COLUMN IF NOT EXISTS customer_email TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS pincode TEXT,
ADD COLUMN IF NOT EXISTS photos TEXT[] DEFAULT '{}';

-- 2. ADD NEW COLUMNS TO REPAIR REQUESTS TABLE
ALTER TABLE public.repair_requests 
ADD COLUMN IF NOT EXISTS customer_email TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS pincode TEXT,
ADD COLUMN IF NOT EXISTS photos TEXT[] DEFAULT '{}';

-- 3. ENSURE ROW LEVEL SECURITY IS ACTIVE & PERMISSIVE FOR REQUEST TABLES
ALTER TABLE public.trade_in_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_requests ENABLE ROW LEVEL SECURITY;

-- Allow public and authenticated users to insert, view, and update trade-in requests
DROP POLICY IF EXISTS "Public can submit trade-in requests" ON public.trade_in_requests;
DROP POLICY IF EXISTS "Enable all access for trade_in_requests" ON public.trade_in_requests;
CREATE POLICY "Enable all access for trade_in_requests" 
ON public.trade_in_requests 
FOR ALL 
TO public 
USING (true) 
WITH CHECK (true);

-- Allow public and authenticated users to insert, view, and update repair requests
DROP POLICY IF EXISTS "Public can submit repair requests" ON public.repair_requests;
DROP POLICY IF EXISTS "Enable all access for repair_requests" ON public.repair_requests;
CREATE POLICY "Enable all access for repair_requests" 
ON public.repair_requests 
FOR ALL 
TO public 
USING (true) 
WITH CHECK (true);

-- 4. CONFIGURE STORAGE RLS POLICIES FOR 'sell and repair request' BUCKET
-- Ensures visitors can upload photos without authentication and anyone can view them
DROP POLICY IF EXISTS "Public Uploads on sell and repair request" ON storage.objects;
CREATE POLICY "Public Uploads on sell and repair request"
ON storage.objects 
FOR INSERT 
TO public 
WITH CHECK (bucket_id = 'sell and repair request');

DROP POLICY IF EXISTS "Public Read on sell and repair request" ON storage.objects;
CREATE POLICY "Public Read on sell and repair request"
ON storage.objects 
FOR SELECT 
TO public 
USING (bucket_id = 'sell and repair request');

DROP POLICY IF EXISTS "Public Delete on sell and repair request" ON storage.objects;
CREATE POLICY "Public Delete on sell and repair request"
ON storage.objects 
FOR DELETE 
TO public 
USING (bucket_id = 'sell and repair request');

DROP POLICY IF EXISTS "Public Update on sell and repair request" ON storage.objects;
CREATE POLICY "Public Update on sell and repair request"
ON storage.objects 
FOR UPDATE 
TO public 
USING (bucket_id = 'sell and repair request');

-- 5. VERIFY CONFIGURATION
SELECT 
  'trade_in_requests' AS table_name, 
  column_name, 
  data_type 
FROM information_schema.columns 
WHERE table_name = 'trade_in_requests' 
  AND column_name IN ('customer_email', 'city', 'pincode', 'photos')
UNION ALL
SELECT 
  'repair_requests' AS table_name, 
  column_name, 
  data_type 
FROM information_schema.columns 
WHERE table_name = 'repair_requests' 
  AND column_name IN ('customer_email', 'city', 'pincode', 'photos');
