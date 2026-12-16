CREATE TYPE "public"."canal_acesso" AS ENUM('STUDIO', 'WELLHUB', 'TOTALPASS');--> statement-breakpoint
ALTER TYPE "public"."tipo_reserva" ADD VALUE 'SINGLE';--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "access_channel" "canal_acesso";--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_access_channel_by_type" CHECK ((("bookings"."booking_type"::text = 'SINGLE') = ("bookings"."access_channel" is not null)));