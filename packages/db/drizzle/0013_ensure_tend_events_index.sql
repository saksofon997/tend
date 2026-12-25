CREATE INDEX IF NOT EXISTS "tend_events_item_id_tended_at_index" ON "tend_events" USING btree ("item_id","tended_at");
