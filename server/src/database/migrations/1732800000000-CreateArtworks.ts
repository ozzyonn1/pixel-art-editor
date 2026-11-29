import { MigrationInterface, QueryRunner } from 'typeorm';

/** Creates the artworks table. Requires PostgreSQL 13+ for gen_random_uuid(). */
export class CreateArtworks1732800000000 implements MigrationInterface {
  name = 'CreateArtworks1732800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "artworks" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "width" smallint NOT NULL,
        "height" smallint NOT NULL,
        "palette" jsonb NOT NULL,
        "pixels" text NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_artworks_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_artworks_grid_size" CHECK (
          "width" IN (16, 32, 64) AND "height" IN (16, 32, 64)
        )
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "artworks"`);
  }
}
