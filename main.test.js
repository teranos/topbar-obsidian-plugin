// 「[Opus 5.5] node --test main.test.js」
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const load = Module._load;
Module._load = (request, ...rest) => (request === "obsidian" ? { Plugin: class {}, MarkdownView: class {} } : load(request, ...rest));
const { pure } = require("./main.js");
Module._load = load;

const { ownerOf, Claims } = pure;

const note = { path: "a.md", extension: "md" };

test("the first claim that takes a note is its line's", async () => {
  const first = { takes: async () => false };
  const second = { takes: async () => true };
  const third = { takes: async () => true };
  assert.equal(await ownerOf([first, second, third], note), second);
});

test("a note nobody takes has no line", async () => {
  assert.equal(await ownerOf([{ takes: async () => false }], note), null);
  assert.equal(await ownerOf([], note), null);
});

test("a claim may answer at once, without a promise", async () => {
  const sure = { takes: () => true };
  assert.equal(await ownerOf([sure], note), sure);
});

test("an error a claim throws is that claim's line, to stand in it", async () => {
  const broken = { takes: async () => { throw new Error("cannot read the store"); } };
  const owner = await ownerOf([broken, { takes: async () => true }], note);
  assert.equal(owner.error.message, "cannot read the store");
  assert.equal(owner.claim, broken);
});

test("a claim released is asked no more", async () => {
  const claims = new Claims();
  const one = { takes: async () => true, draw: () => {} };
  const two = { takes: async () => true, draw: () => {} };
  const release = claims.add(one);
  claims.add(two);
  assert.equal(await ownerOf(claims.all(), note), one);
  release();
  assert.equal(await ownerOf(claims.all(), note), two);
});

test("a claim without takes or draw is refused when it is made", () => {
  const claims = new Claims();
  assert.throws(() => claims.add({ takes: () => true }), { message: "a claim says how it draws: draw(el, file, view)" });
  assert.throws(() => claims.add({ draw: () => {} }), { message: "a claim says which notes it takes: takes(file)" });
});
