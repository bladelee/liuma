DO $$ 
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM information_schema.columns 
		WHERE table_name = 'user_points' 
		AND column_name = 'total_deducted'
	) THEN
		ALTER TABLE "user_points" ADD COLUMN "total_deducted" text DEFAULT '0' NOT NULL;
	END IF;
END $$;