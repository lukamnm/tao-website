import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "settings_hotlines" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL
  );
  
  CREATE TABLE "settings_hotlines_locales" (
  	"name" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "settings" ADD COLUMN "hotline_on" boolean DEFAULT true;
  ALTER TABLE "settings_hotlines" ADD CONSTRAINT "settings_hotlines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "settings_hotlines_locales" ADD CONSTRAINT "settings_hotlines_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."settings_hotlines"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "settings_hotlines_order_idx" ON "settings_hotlines" USING btree ("_order");
  CREATE INDEX "settings_hotlines_parent_id_idx" ON "settings_hotlines" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "settings_hotlines_locales_locale_parent_id_unique" ON "settings_hotlines_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "settings_hotlines_locales_parent_id_idx" ON "settings_hotlines_locales" USING btree ("_parent_id");`)

  // First organisation from the design (v13), so the button shows right after deploy. Skipped if Settings was never saved.
  await db.execute(sql`
  WITH s AS (SELECT id FROM "settings" ORDER BY id LIMIT 1),
  row AS (
    INSERT INTO "settings_hotlines" ("_order", "_parent_id", "id", "phone")
    SELECT 1, s.id, '6761a0c0e1f2a3b4c5d6e7f8', '032 219 52 72' FROM s
    RETURNING "id"
  )
  INSERT INTO "settings_hotlines_locales" ("name", "_locale", "_parent_id")
  SELECT v.name, v.loc::"_locales", row.id FROM row, (VALUES ('შინაგან საქმეთა სამინისტრო', 'ka'), ('Ministry of Internal Affairs', 'en')) AS v(name, loc);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "settings_hotlines" CASCADE;
  DROP TABLE "settings_hotlines_locales" CASCADE;
  ALTER TABLE "settings" DROP COLUMN "hotline_on";`)
}
