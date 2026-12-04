-- One prediction per bag per day: predict_active_bag.py runs after every cup,
-- so several runs a day were piling up duplicates. insert_bag_prediction()
-- now upserts on this key. Applied by hand 2026-12-04 after deleting 25
-- same-day duplicates (47 -> 22 rows).
ALTER TABLE coffee_analytics.bag_predictions
  ADD CONSTRAINT bag_predictions_bag_day_uq UNIQUE (bag_id, prediction_date);