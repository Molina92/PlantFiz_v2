BEGIN;

ALTER TABLE pedidos
    ADD COLUMN IF NOT EXISTS estado_despacho VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    ADD COLUMN IF NOT EXISTS despachado_en TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS entregado_en TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS seguimiento VARCHAR(100);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'pedidos'::regclass AND conname = 'pedidos_estado_despacho_check'
    ) THEN
        ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_despacho_check
            CHECK (estado_despacho IN ('Pendiente', 'Despachado', 'Entregado'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS pedidos_fecha_idx ON pedidos (fecha_pedido DESC, id DESC);
CREATE INDEX IF NOT EXISTS pedidos_despacho_fecha_idx ON pedidos (estado_despacho, fecha_pedido DESC, id DESC);

COMMIT;
