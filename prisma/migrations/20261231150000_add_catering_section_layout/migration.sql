-- How a catering section shows its points (null: the kind's usual style), and
-- the points of a section an admin wrote.
-- AlterTable
ALTER TABLE "CateringSection" ADD COLUMN "items" TEXT;
ALTER TABLE "CateringSection" ADD COLUMN "layout" TEXT;
