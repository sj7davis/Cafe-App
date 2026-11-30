CREATE TABLE "stripe_session_claims" (
	"session_id" varchar(100) PRIMARY KEY NOT NULL,
	"kind" varchar(16) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
