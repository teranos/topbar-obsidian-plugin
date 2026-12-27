// 「[Opus 5.5] bun test」
import { expect, test } from "bun:test";
import type { TFile } from "obsidian";
import { from, SacredError } from "sacred-error";
import { Claims, failed, ownerOf, type Claim } from "./claims.ts";

const note = { path: "a.md", extension: "md" } as unknown as TFile;
const draw = () => {};

test("the first claim that takes a note is its line's", async () => {
  const first: Claim = { takes: async () => false, draw };
  const second: Claim = { takes: async () => true, draw };
  const third: Claim = { takes: async () => true, draw };
  expect(await ownerOf([first, second, third], note)).toBe(second);
});

test("a note nobody takes has no line", async () => {
  expect(await ownerOf([{ takes: async () => false, draw }], note)).toBeNull();
  expect(await ownerOf([], note)).toBeNull();
});

test("a claim may answer at once, without a promise", async () => {
  const sure: Claim = { takes: () => true, draw };
  expect(await ownerOf([sure], note)).toBe(sure);
});

// "or, and we are supposed to use sacred-error"
test("an error a claim throws is the line's, as a sacred-error", async () => {
  const broken: Claim = {
    takes: async () => {
      throw new Error("cannot read the store");
    },
    draw,
  };
  const owner = await ownerOf([broken, { takes: async () => true, draw }], note);
  if (!(owner instanceof SacredError)) throw new Error(`the broken claim's error is not the line's: ${String(owner)}`);
  expect(owner.why).toBe("cannot read the store");
  expect(owner.title).toBe("a claim could not say whether it takes a.md");
  expect(owner.context.surface).toBe("topbar");
  expect(owner.context.region).toBe("a.md");
  expect(owner.before.some((line) => line.source === "js_stack" && (line.message ?? "").includes("cannot read the store"))).toBe(true);
});

test("a sacred-error a claim throws is carried as it came, with topbar's line in its trace", () => {
  const thrown = from("tradition").make({ severity: "warn", context: { surface: "tradition" }, title: "no run says its version", why: "the store has none" });
  const carried = failed(thrown, "a claim could not draw the line of a.md");
  expect(carried.id).toBe(thrown.id);
  expect(carried.title).toBe("no run says its version");
  expect(carried.severity).toBe("warn");
  expect(carried.trace?.at(-1)).toBe("topbar: a claim could not draw the line of a.md");
});

test("what a claim throws that is no Error is kept whole", () => {
  const made = failed("a string, thrown", "a claim could not draw the line of a.md");
  expect(made.why).toBe("a string, thrown");
  expect(made.title).toBe("a claim could not draw the line of a.md");
});

test("a claim with an error of its own that takes the note is the line's, not a failure", async () => {
  const told = { takes: () => true, draw, error: "metadata" } as Claim;
  expect(await ownerOf([told], note)).toBe(told);
});

test("a claim released is asked no more", async () => {
  const claims = new Claims();
  const one: Claim = { takes: async () => true, draw };
  const two: Claim = { takes: async () => true, draw };
  const release = claims.add(one);
  claims.add(two);
  expect(await ownerOf(claims.all(), note)).toBe(one);
  release();
  expect(await ownerOf(claims.all(), note)).toBe(two);
});

test("releasing one of two registrations of the same claim leaves the other", async () => {
  const claims = new Claims();
  const same: Claim = { takes: async () => true, draw };
  const first = claims.add(same);
  claims.add(same);
  first();
  expect(await ownerOf(claims.all(), note)).toBe(same);
});

// "concretely, the read intelligence line becomes the extension of this, like it's home, for when you are looking at pbt that we know rituals performed under."
test("a home claim is asked after every other, whenever it was made", async () => {
  const claims = new Claims();
  const home: Claim = { takes: () => true, draw, home: true };
  const pbt: Claim = { takes: (file) => file.path.endsWith(".pbt.md"), draw };
  claims.add(home);
  claims.add(pbt);
  const ritual = { path: "controls/rca.pbt.md", extension: "md" } as unknown as TFile;
  expect(await ownerOf(claims.all(), ritual)).toBe(pbt);
  expect(await ownerOf(claims.all(), note)).toBe(home);
});

test("a claim without takes or draw is refused when it is made", () => {
  const claims = new Claims();
  expect(() => claims.add({ takes: () => true } as unknown as Claim)).toThrow("a claim says how it draws: draw(el, file, view)");
  expect(() => claims.add({ draw } as unknown as Claim)).toThrow("a claim says which notes it takes: takes(file)");
});
