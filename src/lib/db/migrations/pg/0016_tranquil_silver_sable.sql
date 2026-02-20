CREATE TABLE IF NOT EXISTS "recharge_coupon" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"coupon_code" varchar(32) NOT NULL,
	"point_amount" text NOT NULL,
	"is_used" boolean DEFAULT false NOT NULL,
	"used_by" uuid,
	"used_at" timestamp,
	"expired_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "recharge_coupon_coupon_code_unique" UNIQUE("coupon_code")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar NOT NULL,
	"balance" text DEFAULT '0' NOT NULL,
	"reset_at" timestamp,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "user_points_user_id_type_unique" UNIQUE("user_id","type")
);
--> statement-breakpoint
DO $$ 
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint 
		WHERE conname = 'recharge_coupon_used_by_user_id_fk'
	) THEN
		ALTER TABLE "recharge_coupon" ADD CONSTRAINT "recharge_coupon_used_by_user_id_fk" FOREIGN KEY ("used_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
DO $$ 
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint 
		WHERE conname = 'user_points_user_id_user_id_fk'
	) THEN
		ALTER TABLE "user_points" ADD CONSTRAINT "user_points_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recharge_coupon_code_idx" ON "recharge_coupon" USING btree ("coupon_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recharge_coupon_is_used_idx" ON "recharge_coupon" USING btree ("is_used");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_points_user_id_idx" ON "user_points" USING btree ("user_id");