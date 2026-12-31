-- The catering page's sections, photos and switches, set up at /admin/catering.
-- CreateTable
CREATE TABLE "CateringSection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "eyebrow" TEXT,
    "headline" TEXT,
    "body" TEXT,
    "tone" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CateringPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gallery" TEXT,
    "caption" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "sectionId" TEXT,
    "imageId" TEXT NOT NULL,
    CONSTRAINT "CateringPhoto_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "CateringSection" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CateringPhoto_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CateringSetting" (
    "toggle" TEXT NOT NULL PRIMARY KEY,
    "enabled" BOOLEAN NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "CateringPhoto_sectionId_idx" ON "CateringPhoto"("sectionId");

-- CreateIndex
CREATE INDEX "CateringPhoto_gallery_idx" ON "CateringPhoto"("gallery");

-- CreateIndex
CREATE INDEX "CateringPhoto_imageId_idx" ON "CateringPhoto"("imageId");


-- The page starts out with every built-in section, in this order
-- (BUILT_IN_SECTIONS in app/features/catering/catering.ts).
INSERT INTO "CateringSection" ("id", "kind", "position", "updatedAt") VALUES
    ('catering-experience', 'experience', 0, CURRENT_TIMESTAMP),
    ('catering-photos', 'photos', 1, CURRENT_TIMESTAMP),
    ('catering-workshop', 'workshop', 2, CURRENT_TIMESTAMP),
    ('catering-dinner', 'dinner', 3, CURRENT_TIMESTAMP),
    ('catering-formats', 'formats', 4, CURRENT_TIMESTAMP),
    ('catering-process', 'process', 5, CURRENT_TIMESTAMP),
    ('catering-menu', 'menu', 6, CURRENT_TIMESTAMP),
    ('catering-pricing', 'pricing', 7, CURRENT_TIMESTAMP),
    ('catering-contact', 'contact', 8, CURRENT_TIMESTAMP);
