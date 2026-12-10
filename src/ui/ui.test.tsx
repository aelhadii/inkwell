// Visual-regression-by-assertion for the UI kit: the gallery must render its key
// pieces in both appearances, and the interactive controls must stay wired.
import { expect, open, test } from "nsh/test";
import { NOTE_COLORS } from "../types";
import { COLOR_LABELS, dotClass, tintClass } from "./colors";

test("colour helpers map every note colour to a theme token", () => {
  expect(tintClass(null)).toBe("bg-card");
  expect(dotClass(null)).toBe("bg-card");
  for (const color of NOTE_COLORS) {
    expect(tintClass(color)).toBe(`bg-tint-${color}`);
    expect(dotClass(color)).toBe(`bg-swatch-${color}`);
    expect(COLOR_LABELS[color].length).toBeGreaterThan(0);
  }
});

test("gallery renders every component in light and responds", async () => {
  const app = await open("./GalleryApp.tsx");

  expect(app.texts()).toContain("Inkwell kit");
  expect(app.shows("id:search")).toBe(true);
  expect(app.shows("id:filter-all")).toBe(true);
  expect(app.shows("id:filter-pinned")).toBe(true);
  expect(app.shows("id:filter-lilac")).toBe(true);
  expect(app.shows("id:note-weekend")).toBe(true);
  expect(app.shows("id:note-groceries")).toBe(true);
  expect(app.shows("id:note-thought")).toBe(true);
  expect(app.shows("id:color-default")).toBe(true);
  expect(app.shows("id:color-sage")).toBe(true);
  expect(app.shows("id:new-note")).toBe(true);
  expect(app.texts()).toContain("Nothing here yet");
  expect(app.texts()).toContain("Tap + to write your first note.");

  await app.press("id:filter-pinned");
  expect(app.texts().join(" | ")).toContain("Filter: Pinned");

  await app.press("id:filter-sage");
  expect(app.texts().join(" | ")).toContain("Filter: Sage");

  await app.type("id:search", "milk");
  expect(app.value("id:search")).toBe("milk");
  expect(app.shows("id:search-clear")).toBe(true);
  await app.press("id:search-clear");
  expect(app.value("id:search")).toBe("");
  expect(app.shows("id:search-clear")).toBe(false);

  await app.press("id:color-sky");
  expect(app.texts().join(" | ")).toContain("Colour: sky");

  await app.press("id:note-groceries");
  expect(app.texts().join(" | ")).toContain("Last action: Groceries");

  await app.press("id:new-note");
  expect(app.texts().join(" | ")).toContain("New notes: 1");
});

test("gallery renders in dark", async () => {
  const app = await open("./GalleryApp.tsx", { colorScheme: "dark" });

  expect(app.texts()).toContain("Inkwell kit");
  expect(app.shows("id:search")).toBe(true);
  expect(app.shows("id:filter-all")).toBe(true);
  expect(app.shows("id:filter-sage")).toBe(true);
  expect(app.shows("id:note-groceries")).toBe(true);
  expect(app.shows("id:note-sky")).toBe(true);
  expect(app.shows("id:color-default")).toBe(true);
  expect(app.shows("id:new-note")).toBe(true);
  expect(app.texts()).toContain("Nothing here yet");
});

test("note cards speak their title, preview, date and pinned state", async () => {
  const app = await open("./GalleryApp.tsx");

  const pinned = app.accessibility("id:note-weekend");
  expect(pinned?.role).toBe("button");
  expect(pinned?.label).toBe(
    "Weekend ideas, Hike the coastal path, then coffee at the little place by the harbour., Edited yesterday, Pinned",
  );

  const loose = app.accessibility("id:note-groceries");
  expect(loose?.label).toBe(
    "Groceries, Milk, eggs, bread — and something for dinner., Edited 2m ago",
  );
});

test("colour dots speak their colour and selected state", async () => {
  const app = await open("./GalleryApp.tsx");

  expect(app.accessibility("id:color-default")?.label).toBe("Default colour");
  expect(app.accessibility("id:color-default")?.selected).toBe(true);
  expect(app.accessibility("id:color-sage")?.label).toBe("Sage colour");
  expect(app.accessibility("id:color-sage")?.selected).toBe(false);

  await app.press("id:color-sage");
  expect(app.accessibility("id:color-sage")?.selected).toBe(true);
  expect(app.accessibility("id:color-default")?.selected).toBe(false);

  // The filter rail's dots announce the colour they filter by.
  expect(app.accessibility("id:filter-sage")?.label).toBe("Sage notes");
  expect(app.accessibility("id:filter-sage")?.role).toBe("button");
});
