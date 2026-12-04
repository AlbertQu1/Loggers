-- KPIs del reporte de coffee-consumption-analytics (source/export_kpis.py),
-- guardados como JSON para que la pestana KPIs los lea sin recalcular.
CREATE TABLE IF NOT EXISTS coffee_analytics.kpi_snapshots (
    id SERIAL PRIMARY KEY,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    model_version TEXT,
    payload JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS kpi_snapshots_generated_at_idx
    ON coffee_analytics.kpi_snapshots (generated_at DESC);
