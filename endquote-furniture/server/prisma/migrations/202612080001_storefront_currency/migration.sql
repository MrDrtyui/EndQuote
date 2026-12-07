BEGIN;

CREATE TYPE "Currency" AS ENUM ('KZT', 'RUB', 'GBP');

-- All catalogs and orders created before this migration are denominated in tenge.
ALTER TABLE "Business" ADD COLUMN "currency" "Currency" NOT NULL DEFAULT 'KZT';
ALTER TABLE "CleaningOrder" ADD COLUMN "currency" "Currency" NOT NULL DEFAULT 'KZT';

COMMIT;
