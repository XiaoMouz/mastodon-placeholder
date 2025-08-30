CREATE TABLE "posts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"content" text NOT NULL,
	"type" text NOT NULL,
	"original_author" text,
	"reply_to" text,
	"likes" integer DEFAULT 0,
	"retweets" integer DEFAULT 0,
	"replies" integer DEFAULT 0,
	"images" text,
	"tweet_id" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "posts_tweet_id_unique" UNIQUE("tweet_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"bio" text,
	"avatar" text,
	"followers" integer DEFAULT 0,
	"following" integer DEFAULT 0,
	"twitter_user_id" text,
	"last_fetch_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_twitter_user_id_unique" UNIQUE("twitter_user_id")
);
--> statement-breakpoint
CREATE INDEX "user_id_idx" ON "posts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tweet_id_idx" ON "posts" USING btree ("tweet_id");--> statement-breakpoint
CREATE INDEX "created_at_idx" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "username_idx" ON "users" USING btree ("username");--> statement-breakpoint
CREATE INDEX "twitter_user_id_idx" ON "users" USING btree ("twitter_user_id");