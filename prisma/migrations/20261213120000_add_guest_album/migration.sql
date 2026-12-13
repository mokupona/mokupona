-- The private photo album of a dinner, for its guests: one password per
-- album, closed (staging) until an admin opens it, and its photos, each of
-- which can also be linked into the event's public gallery.
-- CreateTable
CREATE TABLE "GuestAlbum" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "passwordHash" TEXT NOT NULL,
    "passwordVersion" INTEGER NOT NULL DEFAULT 1,
    "open" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "eventId" TEXT NOT NULL,
    CONSTRAINT "GuestAlbum_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GuestAlbumImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caption" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "albumId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    CONSTRAINT "GuestAlbumImage_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "GuestAlbum" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GuestAlbumImage_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestAlbum_eventId_key" ON "GuestAlbum"("eventId");

-- CreateIndex
CREATE INDEX "GuestAlbumImage_albumId_idx" ON "GuestAlbumImage"("albumId");

-- CreateIndex
CREATE INDEX "GuestAlbumImage_imageId_idx" ON "GuestAlbumImage"("imageId");

-- CreateIndex
CREATE UNIQUE INDEX "GuestAlbumImage_albumId_imageId_key" ON "GuestAlbumImage"("albumId", "imageId");
