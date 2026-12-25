CREATE TABLE IF NOT EXISTS "reflection_save_orders" (
	"user_id" uuid NOT NULL,
	"entry_date" date NOT NULL,
	"writer_id" text NOT NULL,
	"revision" integer NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reflection_save_orders_user_id_entry_date_writer_id_pk" PRIMARY KEY("user_id","entry_date","writer_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reflection_save_orders" ADD CONSTRAINT "reflection_save_orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
