ALTER TYPE "public"."status_aluno" ADD VALUE 'AVULSO' BEFORE 'INATIVO';--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "birth_date" DROP NOT NULL;