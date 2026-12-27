// 「[Opus 5.5] bun test」
import { expect, test } from "bun:test";
import type { TFile } from "obsidian";
import { Claims, ownerOf, type Claim } from "./claims.ts";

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

test("an error a claim throws is that claim's line, to stand in it", async () => {
  const broken: Claim = {
    takes: async () => {
      throw new Error("cannot read the store");
    },
    draw,
  };
  const owner = await ownerOf([broken, { takes: async () => true, draw }], note);
  if (!owner || !("error" in owner)) throw new Error(`the broken claim's error is not the line's: ${String(owner)}`);
  expect((owner.error as Error).message).toBe("cannot read the store");
  expect(owner.claim).toBe(broken);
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

test("a claim without takes or draw is refused when it is made", () => {
  const claims = new Claims();
  expect(() => claims.add({ takes: () => true } as unknown as Claim)).toThrow("a claim says how it draws: draw(el, file, view)");
  expect(() => claims.add({ draw } as unknown as Claim)).toThrow("a claim says which notes it takes: takes(file)");
});
