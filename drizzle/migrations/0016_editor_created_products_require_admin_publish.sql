CREATE OR REPLACE FUNCTION public.enforce_admin_price_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    -- Editor-created products stay unpublished until an admin approves price and visibility.
    NEW.is_active := false;
    RETURN NEW;
  END IF;
  IF NEW.price IS DISTINCT FROM OLD.price
     OR NEW.original_price IS DISTINCT FROM OLD.original_price
     OR NEW.pix_discount IS DISTINCT FROM OLD.pix_discount THEN
    RAISE EXCEPTION 'Somente administradores podem alterar preços' USING ERRCODE = '42501';
  END IF;
  IF NEW.is_active AND NOT COALESCE(OLD.is_active, false) THEN
    RAISE EXCEPTION 'Somente administradores podem publicar produtos' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_admin_price_changes() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_enforce_admin_price_changes ON public.products;
CREATE TRIGGER trg_enforce_admin_price_changes BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.enforce_admin_price_changes();