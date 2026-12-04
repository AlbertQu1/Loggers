-- opened_date/closed_date son solo fecha: el Historial no tenia hora para
-- "bolsa abierta"/"bolsa terminada" y las mostraba como medianoche UTC (6 pm
-- del dia anterior en CDMX), antes de las tazas de ese mismo dia.
-- Desde aqui, abrir/terminar guarda tambien el momento exacto. Las bolsas
-- anteriores se quedan en NULL y el Historial usa su fecha a mediodia.
ALTER TABLE coffee_analytics.coffee_bags
    ADD COLUMN IF NOT EXISTS opened_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
