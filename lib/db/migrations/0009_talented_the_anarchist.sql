CREATE TABLE IF NOT EXISTS "Project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp NOT NULL,
	"name" text NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "Project" ADD CONSTRAINT "Project_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "Chat" ADD COLUMN "projectId" uuid;--> statement-breakpoint
ALTER TABLE "Document" ADD COLUMN "projectId" uuid;--> statement-breakpoint
INSERT INTO "Project" ("id", "createdAt", "name", "userId")
SELECT gen_random_uuid(), NOW(), 'General', "User"."id"
FROM "User"
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "Chat"
SET "projectId" = "Project"."id"
FROM "Project"
WHERE "Project"."userId" = "Chat"."userId"
  AND "Chat"."projectId" IS NULL;--> statement-breakpoint
UPDATE "Document"
SET "projectId" = "Project"."id"
FROM "Project"
WHERE "Project"."userId" = "Document"."userId"
  AND "Document"."projectId" IS NULL;--> statement-breakpoint
ALTER TABLE "Chat" ALTER COLUMN "projectId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "Document" ALTER COLUMN "projectId" SET NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "Chat" ADD CONSTRAINT "Chat_projectId_Project_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "Document" ADD CONSTRAINT "Document_projectId_Project_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
