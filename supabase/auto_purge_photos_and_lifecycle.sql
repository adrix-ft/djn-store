-- ==============================================================================
-- DJN TECH: AUTOMATIC PHOTO PURGE & STORAGE LIFECYCLE (10-DAY RETENTION & COMPLETION)
-- ==============================================================================
-- Run this script in the Supabase Dashboard SQL Editor:
-- https://supabase.com/dashboard/project/rudqiwifokllmjpfcnbp/sql
-- ==============================================================================
-- WHAT THIS DOES:
-- 1. Automatically deletes product photos from Supabase Storage once a Sell
--    or Repair request is Completed / Paid / Delivered / Cancelled.
-- 2. Automatically deletes photos from Supabase Storage when a request record is deleted.
-- 3. Provides a server-side cleanup function to auto-delete photos older than 10 days.
-- 4. Optionally schedules a daily cron job (via pg_cron) at 03:00 UTC to purge photos.
-- ==============================================================================

-- 1. TRIGGER FUNCTION FOR TRADE-IN / SELL REQUESTS
CREATE OR REPLACE FUNCTION public.fn_handle_trade_in_photo_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- When request is completed, paid out, or cancelled: purge storage objects & clear array
  IF (TG_OP = 'UPDATE') THEN
    IF (NEW.status IN ('Completed', 'Payout Completed', 'Trade-in Completed', 'Cancelled')
        AND (OLD.status NOT IN ('Completed', 'Payout Completed', 'Trade-in Completed', 'Cancelled') OR array_length(NEW.photos, 1) > 0)) THEN
      
      -- Delete files from storage.objects
      DELETE FROM storage.objects
      WHERE bucket_id = 'sell and repair request'
        AND name LIKE ('sell/' || NEW.id || '/%');
        
      -- Reset photos column
      NEW.photos := '{}';
    END IF;
    RETURN NEW;
  END IF;

  -- When request row is deleted: purge storage objects
  IF (TG_OP = 'DELETE') THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'sell and repair request'
      AND name LIKE ('sell/' || OLD.id || '/%');
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

-- Attach trigger to trade_in_requests
DROP TRIGGER IF EXISTS trg_trade_in_photo_lifecycle ON public.trade_in_requests;
CREATE TRIGGER trg_trade_in_photo_lifecycle
BEFORE UPDATE OR DELETE ON public.trade_in_requests
FOR EACH ROW
EXECUTE FUNCTION public.fn_handle_trade_in_photo_lifecycle();


-- 2. TRIGGER FUNCTION FOR REPAIR REQUESTS
CREATE OR REPLACE FUNCTION public.fn_handle_repair_photo_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- When repair is delivered, closed, or cancelled: purge storage objects & clear array
  IF (TG_OP = 'UPDATE') THEN
    IF (NEW.status IN ('Delivered', 'Delivered & Closed', 'Completed', 'Cancelled')
        AND (OLD.status NOT IN ('Delivered', 'Delivered & Closed', 'Completed', 'Cancelled') OR array_length(NEW.photos, 1) > 0)) THEN
      
      -- Delete files from storage.objects
      DELETE FROM storage.objects
      WHERE bucket_id = 'sell and repair request'
        AND name LIKE ('repair/' || NEW.id || '/%');
        
      -- Reset photos column
      NEW.photos := '{}';
    END IF;
    RETURN NEW;
  END IF;

  -- When repair row is deleted: purge storage objects
  IF (TG_OP = 'DELETE') THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'sell and repair request'
      AND name LIKE ('repair/' || OLD.id || '/%');
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

-- Attach trigger to repair_requests
DROP TRIGGER IF EXISTS trg_repair_photo_lifecycle ON public.repair_requests;
CREATE TRIGGER trg_repair_photo_lifecycle
BEFORE UPDATE OR DELETE ON public.repair_requests
FOR EACH ROW
EXECUTE FUNCTION public.fn_handle_repair_photo_lifecycle();


-- 3. 10-DAY AUTOMATIC STORAGE RETENTION CLEANUP FUNCTION
-- Run this function manually or via pg_cron to delete all photos older than 10 days
CREATE OR REPLACE FUNCTION public.auto_purge_expired_request_photos(retention_days INT DEFAULT 10)
RETURNS TABLE (
  deleted_storage_objects_count INT,
  updated_trade_in_rows_count INT,
  updated_repair_rows_count INT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_storage_count INT := 0;
  v_trade_count INT := 0;
  v_repair_count INT := 0;
  v_cutoff_timestamp TIMESTAMPTZ;
BEGIN
  v_cutoff_timestamp := NOW() - (retention_days || ' days')::INTERVAL;

  -- 1. Delete objects older than retention period from 'sell and repair request' storage bucket
  WITH deleted_objects AS (
    DELETE FROM storage.objects
    WHERE bucket_id = 'sell and repair request'
      AND created_at < v_cutoff_timestamp
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_storage_count FROM deleted_objects;

  -- 2. Clear photos array on trade_in_requests older than retention period
  WITH updated_trades AS (
    UPDATE public.trade_in_requests
    SET photos = '{}'
    WHERE created_at < v_cutoff_timestamp
      AND photos IS NOT NULL
      AND array_length(photos, 1) > 0
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_trade_count FROM updated_trades;

  -- 3. Clear photos array on repair_requests older than retention period
  WITH updated_repairs AS (
    UPDATE public.repair_requests
    SET photos = '{}'
    WHERE created_at < v_cutoff_timestamp
      AND photos IS NOT NULL
      AND array_length(photos, 1) > 0
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_repair_count FROM updated_repairs;

  RETURN QUERY SELECT v_storage_count, v_trade_count, v_repair_count;
END;
$$;


-- 4. OPTIONAL: ENABLE PG_CRON SCHEDULE (Daily at 03:00 UTC)
-- If your Supabase database has pg_cron extension enabled, uncomment the lines below:
--
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- SELECT cron.schedule(
--   'auto-purge-sell-and-repair-photos-10-days',
--   '0 3 * * *',
--   $$SELECT * FROM public.auto_purge_expired_request_photos(10);$$
-- );

-- 5. VERIFICATION: Test run the cleanup function
SELECT * FROM public.auto_purge_expired_request_photos(10);
