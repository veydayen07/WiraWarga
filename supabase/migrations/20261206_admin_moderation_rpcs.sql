-- ============================================================
-- Additive Migration: Admin Moderation RPCs for Users, Stores, and Products
-- Safe & idempotent: does not drop or modify existing tables/data.
-- ============================================================

CREATE OR REPLACE FUNCTION public.admin_moderate_user(
    p_user_id UUID,
    p_action_type VARCHAR,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user RECORD;
    v_new_status VARCHAR(20);
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin privileges required';
    END IF;

    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'Moderation reason is required';
    END IF;

    IF p_action_type NOT IN ('warning', 'suspend', 'reactivate') THEN
        RAISE EXCEPTION 'Invalid user moderation action';
    END IF;

    SELECT * INTO v_user
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    IF p_action_type = 'suspend' THEN
        v_new_status := 'suspended';
    ELSIF p_action_type = 'reactivate' THEN
        v_new_status := 'active';
    ELSE
        v_new_status := v_user.status;
    END IF;

    IF v_new_status IS DISTINCT FROM v_user.status THEN
        UPDATE public.users
        SET status = v_new_status
        WHERE id = p_user_id;
    END IF;

    INSERT INTO public.moderation_actions (
        admin_id, target_type, target_id, action_type, reason, status_before, status_after
    )
    VALUES (
        auth.uid(), 'user', p_user_id, p_action_type, p_reason, v_user.status, v_new_status
    );

    INSERT INTO public.notifications (
        user_id, title, message, type, reference_type, reference_id
    )
    VALUES (
        p_user_id,
        'Account Moderation Notice',
        'Action: ' || p_action_type || ' — ' || p_reason,
        'moderation',
        'user',
        p_user_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_moderate_store(
    p_store_id UUID,
    p_action_type VARCHAR,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_store RECORD;
    v_new_status VARCHAR(20);
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin privileges required';
    END IF;

    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'Moderation reason is required';
    END IF;

    IF p_action_type NOT IN ('warning', 'suspend', 'reactivate') THEN
        RAISE EXCEPTION 'Invalid store moderation action';
    END IF;

    SELECT * INTO v_store
    FROM public.seller_stores
    WHERE id = p_store_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Store not found';
    END IF;

    IF p_action_type = 'suspend' THEN
        v_new_status := 'suspended';
    ELSIF p_action_type = 'reactivate' THEN
        v_new_status := 'active';
    ELSE
        v_new_status := v_store.status;
    END IF;

    IF v_new_status IS DISTINCT FROM v_store.status THEN
        UPDATE public.seller_stores
        SET status = v_new_status
        WHERE id = p_store_id;
    END IF;

    INSERT INTO public.moderation_actions (
        admin_id, target_type, target_id, action_type, reason, status_before, status_after
    )
    VALUES (
        auth.uid(), 'store', p_store_id, p_action_type, p_reason, v_store.status, v_new_status
    );

    INSERT INTO public.notifications (
        user_id, title, message, type, reference_type, reference_id
    )
    VALUES (
        v_store.owner_id,
        'Store Moderation Notice',
        'Action: ' || p_action_type || ' on ' || v_store.store_name || ' — ' || p_reason,
        'moderation',
        'store',
        p_store_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_moderate_product(
    p_product_id UUID,
    p_action_type VARCHAR,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_product RECORD;
    v_owner_id UUID;
    v_new_status VARCHAR(30);
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin privileges required';
    END IF;

    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'Moderation reason is required';
    END IF;

    IF p_action_type NOT IN ('warning', 'request_correction', 'hide', 'reject', 'delete', 'reactivate') THEN
        RAISE EXCEPTION 'Invalid product moderation action';
    END IF;

    SELECT p.*, s.owner_id
    INTO v_product
    FROM public.products p
    JOIN public.seller_stores s ON s.id = p.store_id
    WHERE p.id = p_product_id
    FOR UPDATE OF p;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product not found';
    END IF;

    v_owner_id := v_product.owner_id;

    IF p_action_type = 'request_correction' THEN
        v_new_status := 'under_review';
    ELSIF p_action_type = 'hide' THEN
        v_new_status := 'hidden';
    ELSIF p_action_type = 'reject' THEN
        v_new_status := 'rejected';
    ELSIF p_action_type = 'reactivate' THEN
        v_new_status := 'active';
    ELSE
        v_new_status := v_product.status;
    END IF;

    UPDATE public.products
    SET
        status = v_new_status,
        deleted_at = CASE WHEN p_action_type = 'delete' THEN NOW() ELSE deleted_at END
    WHERE id = p_product_id;

    INSERT INTO public.moderation_actions (
        admin_id, target_type, target_id, action_type, reason, status_before, status_after
    )
    VALUES (
        auth.uid(), 'product', p_product_id, p_action_type, p_reason, v_product.status, v_new_status
    );

    INSERT INTO public.notifications (
        user_id, title, message, type, reference_type, reference_id
    )
    VALUES (
        v_owner_id,
        'Product Moderation Notice',
        'Product "' || v_product.name || '" (' || p_action_type || '): ' || p_reason,
        'moderation',
        'product',
        p_product_id
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_moderate_user(UUID, VARCHAR, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_moderate_user(UUID, VARCHAR, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_moderate_store(UUID, VARCHAR, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_moderate_store(UUID, VARCHAR, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_moderate_product(UUID, VARCHAR, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_moderate_product(UUID, VARCHAR, TEXT) TO authenticated;
