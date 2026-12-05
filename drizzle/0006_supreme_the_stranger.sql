ALTER TYPE "public"."origem_credito" ADD VALUE 'CANCELAMENTO_AULA_EXPERIMENTAL';--> statement-breakpoint
CREATE TABLE "booking_credit_uses" (
	"booking_id" uuid PRIMARY KEY NOT NULL,
	"credit_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_credit_uses" ADD CONSTRAINT "booking_credit_uses_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_credit_uses" ADD CONSTRAINT "booking_credit_uses_credit_id_credits_id_fk" FOREIGN KEY ("credit_id") REFERENCES "public"."credits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_credit_uses_credito_data" ON "booking_credit_uses" USING btree ("credit_id","created_at");--> statement-breakpoint
-- AVR_BACKFILL_START
INSERT INTO "booking_credit_uses" ("booking_id", "credit_id", "created_at")
SELECT b."id", c."id", b."created_at"
FROM "bookings" b
JOIN "credits" c ON c."used_booking_id" = b."id"
WHERE b."booking_type" = 'MAKEUP'
ON CONFLICT ("booking_id") DO NOTHING;
-- AVR_BACKFILL_END