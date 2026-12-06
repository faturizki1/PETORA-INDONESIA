CREATE TABLE "customer_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"phone" text,
	"primary_address" text,
	"emergency_contact_name" text,
	"emergency_contact_phone" text,
	"communication_preferences" jsonb DEFAULT '{"email":true,"sms":false,"whatsapp":false}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pet_branch_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pet_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"granted_by_user_id" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" text NOT NULL,
	"name" text NOT NULL,
	"species" text NOT NULL,
	"breed" text,
	"sex" text DEFAULT 'unknown' NOT NULL,
	"birth_date" date,
	"color" text,
	"weight_kg" numeric(6, 2),
	"sterilized" boolean,
	"microchip_number" text,
	"allergies" text,
	"special_conditions" text,
	"diet" text,
	"temperament" text,
	"behavior" text,
	"owner_notes" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_branch_shares" ADD CONSTRAINT "pet_branch_shares_pet_id_pets_id_fk" FOREIGN KEY ("pet_id") REFERENCES "public"."pets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_branch_shares" ADD CONSTRAINT "pet_branch_shares_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_branch_shares" ADD CONSTRAINT "pet_branch_shares_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pets" ADD CONSTRAINT "pets_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pet_branch_shares_pet_branch_unique" ON "pet_branch_shares" USING btree ("pet_id","branch_id");--> statement-breakpoint
CREATE INDEX "pet_branch_shares_branch_id_idx" ON "pet_branch_shares" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "pets_owner_user_id_idx" ON "pets" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "pets_archived_at_idx" ON "pets" USING btree ("archived_at");