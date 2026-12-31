// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_LIVE_DATA } from "../../../test/live-data-fixture";

import { BUILT_IN_SECTIONS } from "./catering";
import {
  getCateringPage,
  getCateringSettings,
  getOpenCateringGallery,
  requireCateringPage,
  setCateringGalleryEnabled,
  setCateringPageEnabled,
} from "./catering.server";

import { prisma } from "~/db.server";
import {
  addBuiltInCateringSection,
  addUploadedCateringPhotos,
  createCustomCateringSection,
  linkGalleryPhotosToCatering,
  listCateringPhotos,
  listCateringSections,
  removeCateringPhoto,
  removeCateringSection,
  reorderCateringPhotos,
  reorderCateringSections,
  setCateringSectionLayout,
  setCateringSectionVisible,
} from "~/models/catering.server";
import { replaceLiveDataTables } from "~/models/live-data.server";

const upload = (storageKey: string, caption: string | null = null) => ({
  contentType: "image/webp",
  storageKey,
  caption,
});

/** The page as the migration leaves it. */
async function resetPage() {
  await prisma.cateringSetting.deleteMany();
  await prisma.cateringPhoto.deleteMany();
  await prisma.cateringSection.deleteMany();
  await prisma.image.deleteMany({
    where: { storageKey: { startsWith: "catering-test" } },
  });
  for (const kind of BUILT_IN_SECTIONS) await addBuiltInCateringSection(kind);
}

const kinds = async () => (await listCateringSections()).map((s) => s.kind);

describe("the migration", () => {
  it("starts the page out with every built-in section in order", async () => {
    expect(await kinds()).toEqual([...BUILT_IN_SECTIONS]);
  });
});

describe("the catering page", () => {
  beforeEach(resetPage);
  afterEach(resetPage);

  it("starts out off, except on staging, until an admin decides", async () => {
    const page = async () => (await getCateringSettings()).page;
    expect(await page()).toBe(false);

    vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "staging_backend");
    expect(await page()).toBe(true);
    await setCateringPageEnabled(false);
    expect(await page()).toBe(false);

    vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "production");
    await setCateringPageEnabled(true);
    expect(await page()).toBe(true);
    vi.unstubAllEnvs();
  });

  it("is open to everyone while it's on, and only to staff while it's off", async () => {
    await setCateringPageEnabled(true);
    await expect(requireCateringPage(null)).resolves.toMatchObject({
      hidden: false,
    });

    await setCateringPageEnabled(false);

    for (const visitor of [null, { role: { name: "user" } }]) {
      const refused = await requireCateringPage(visitor).catch((e) => e);
      expect(refused).toBeInstanceOf(Response);
      expect(refused.status).toBe(404);
    }
    await expect(
      requireCateringPage({ role: { name: "moderator" } }),
    ).resolves.toMatchObject({ hidden: true });
  });

  it("follows the order, hidden sections and additions admins make", async () => {
    const sections = await listCateringSections();
    const reversed = sections.map((s) => s.id).reverse();
    expect(await reorderCateringSections(reversed)).toBe(true);
    await setCateringSectionVisible(reversed[0], false);
    const own = await createCustomCateringSection({
      eyebrow: null,
      headline: "our kitchen",
      body: "text",
      items: null,
      layout: null,
      tone: "sage",
    });

    const page = await getCateringPage(await getCateringSettings());

    expect(page.sections.map((s) => s.id)).toEqual([
      ...reversed.slice(1),
      own.id,
    ]);
    expect(page.sections.at(-1)).toMatchObject({ headline: "our kitchen" });
  });

  it("shows a section's points in the style an admin picks", async () => {
    const layouts = async () =>
      Object.fromEntries(
        (await getCateringPage(await getCateringSettings())).sections.map(
          (section) => [section.kind, section.layout],
        ),
      );
    expect(await layouts()).toEqual({
      experience: "cards",
      photos: null,
      workshop: "cards",
      dinner: "cards",
      formats: "cards",
      process: "numbered",
      menu: "lines",
      pricing: "cards",
      contact: null,
    });

    const process = (await listCateringSections()).find(
      (section) => section.kind === "process",
    )!;
    await setCateringSectionLayout(process.id, "text");

    expect(await layouts()).toMatchObject({ process: "text", menu: "lines" });
  });

  it("reads the points of an admin's own section", async () => {
    await createCustomCateringSection({
      eyebrow: null,
      headline: "what you get",
      body: null,
      items: "a long table\nfor everyone\nto share\n\n\nflowers",
      layout: "lines",
      tone: "plain",
    });

    const page = await getCateringPage(await getCateringSettings());

    expect(page.sections.at(-1)).toMatchObject({
      layout: "lines",
      items: [
        { title: "a long table", body: "for everyone\nto share" },
        { title: "flowers", body: "" },
      ],
    });
  });

  it("drops an order that doesn't name every section once", async () => {
    const ids = (await listCateringSections()).map((s) => s.id);

    expect(await reorderCateringSections(ids.slice(1))).toBe(false);
    expect(await reorderCateringSections([ids[0], ...ids.slice(0, -1)])).toBe(
      false,
    );
    expect((await listCateringSections()).map((s) => s.id)).toEqual(ids);
  });

  it("adds a removed built-in section back, but never twice", async () => {
    const [first] = await listCateringSections();
    await removeCateringSection(first.id);
    expect(await kinds()).not.toContain(first.kind);

    expect(await addBuiltInCateringSection(first.kind)).not.toBeNull();
    expect(await addBuiltInCateringSection(first.kind)).toBeNull();
    expect((await kinds()).filter((k) => k === first.kind)).toHaveLength(1);
  });

  it("makes a symbol a link once its gallery has photos, unless switched off", async () => {
    const open = async () =>
      (await getCateringPage(await getCateringSettings())).openGalleries;
    expect(await open()).toEqual([]);

    await addUploadedCateringPhotos({ gallery: "tavolata" }, [
      upload("catering-test-a", "long table"),
    ]);
    expect(await open()).toEqual(["tavolata"]);
    expect(
      (await getOpenCateringGallery(await getCateringSettings(), "tavolata"))
        ?.photos,
    ).toMatchObject([{ caption: "long table" }]);

    await setCateringGalleryEnabled("tavolata", false);
    expect(await open()).toEqual([]);
    expect(
      await getOpenCateringGallery(await getCateringSettings(), "tavolata"),
    ).toBeNull();
    expect(
      await getOpenCateringGallery(await getCateringSettings(), "nonsense"),
    ).toBeNull();
  });

  it("orders and removes photos within their own place only", async () => {
    const apero = { gallery: "apero" };
    await addUploadedCateringPhotos(apero, [
      upload("catering-test-a"),
      upload("catering-test-b"),
    ]);
    const [a, b] = await listCateringPhotos(apero);

    expect(await reorderCateringPhotos(apero, [b.id, a.id])).toBe(true);
    expect((await listCateringPhotos(apero)).map((p) => p.id)).toEqual([
      b.id,
      a.id,
    ]);
    expect(await removeCateringPhoto({ gallery: "served" }, a.id)).toBeNull();
    expect(await removeCateringPhoto(apero, a.id)).toBe("catering-test-a");
    expect(await listCateringPhotos(apero)).toHaveLength(1);
  });

  it("hands back a removed section's files, but not ones used elsewhere", async () => {
    const own = await createCustomCateringSection({
      eyebrow: null,
      headline: "x",
      body: null,
      items: null,
      layout: null,
      tone: "plain",
    });
    const place = { sectionId: own.id };
    await addUploadedCateringPhotos(place, [
      upload("catering-test-only"),
      upload("catering-test-shared"),
    ]);
    const [, shared] = await listCateringPhotos(place);
    await prisma.cateringPhoto.create({
      data: { gallery: "apero", imageId: shared.image.id },
    });

    expect(await removeCateringSection(own.id)).toEqual(["catering-test-only"]);
    expect(await listCateringPhotos({ gallery: "apero" })).toHaveLength(1);
  });

  it("only links images that hang in an event's gallery", async () => {
    const loose = await prisma.image.create({
      data: { contentType: "image/webp", storageKey: "catering-test-loose" },
    });
    await linkGalleryPhotosToCatering({ gallery: "apero" }, [loose.id]);
    expect(await listCateringPhotos({ gallery: "apero" })).toEqual([]);
  });

  it("keeps its photos when the live site's data is copied over", async () => {
    await addUploadedCateringPhotos({ gallery: "apero" }, [
      upload("catering-test-kept"),
    ]);

    const { previousStorageKeys } =
      await replaceLiveDataTables(EMPTY_LIVE_DATA);

    expect(previousStorageKeys).not.toContain("catering-test-kept");
    expect(await listCateringPhotos({ gallery: "apero" })).toHaveLength(1);
  });

  it("takes the copy's version of a photo both have", async () => {
    await addUploadedCateringPhotos({ gallery: "apero" }, [
      upload("catering-test-old"),
    ]);
    const [{ image }] = await listCateringPhotos({ gallery: "apero" });
    const row = await prisma.image.findUniqueOrThrow({
      where: { id: image.id },
    });

    const { previousStorageKeys } = await replaceLiveDataTables({
      ...EMPTY_LIVE_DATA,
      images: [{ ...row, storageKey: "catering-test-new" }],
    });

    expect(previousStorageKeys).toContain("catering-test-old");
    expect(
      (await listCateringPhotos({ gallery: "apero" }))[0].image.storageKey,
    ).toBe("catering-test-new");
  });
});
