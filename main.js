// "Put whatever you want in it."
//
// 「[Opus 5.5] A line under a note's header, for the plugin that knows the note. Plugins claim it:」
// 「[Opus 5.5] the first claim that takes the note draws in it, and a note nobody takes has none.」

const { Plugin, MarkdownView } = require("obsidian");

// 「[Opus 5.5] ---- pure, tested in main.test.js ----」

/** The claim whose line a note is, else null. A claim that throws is the note's, with its error. */
async function ownerOf(claims, file) {
  for (const claim of claims) {
    try {
      if (await claim.takes(file)) return claim;
    } catch (error) {
      return { claim, error };
    }
  }
  return null;
}

/** The claims made, in the order they were made. */
class Claims {
  constructor() {
    this.made = [];
  }

  /** Make a claim; what it answers releases it. */
  add(claim) {
    if (!claim || typeof claim.takes !== "function") throw new Error("a claim says which notes it takes: takes(file)");
    if (typeof claim.draw !== "function") throw new Error("a claim says how it draws: draw(el, file, view)");
    this.made.push(claim);
    return () => {
      this.made = this.made.filter((c) => c !== claim);
    };
  }

  all() {
    return [...this.made];
  }
}

// 「[Opus 5.5] ---- the line ----」

class Topbar extends Plugin {
  async onload() {
    this.claims = new Claims();
    this.shown = null;
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.show()));
    this.app.workspace.onLayoutReady(() => this.show());
  }

  onunload() {
    document.querySelectorAll(".topbar").forEach((el) => el.remove());
  }

  /** What another plugin calls to claim the line; what it answers releases the claim. */
  claim(claim) {
    const release = this.claims.add(claim);
    this.show();
    return () => {
      release();
      this.show();
    };
  }

  async show() {
    document.querySelectorAll(".topbar").forEach((el) => el.remove());
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || !view.file) return;
    const asked = {};
    this.shown = asked;
    const owner = await ownerOf(this.claims.all(), view.file);
    if (this.shown !== asked || !owner) return;
    const header = view.containerEl.querySelector(".view-header");
    if (!header) return;
    const el = createDiv({ cls: "topbar" });
    header.after(el);
    if (owner.error) return this.failed(el, view.file, owner.error);
    try {
      await owner.draw(el, view.file, view);
    } catch (error) {
      this.failed(el, view.file, error);
    }
  }

  /** An error a claim threw, in the line, as it was thrown. */
  failed(el, file, error) {
    console.error(`topbar: ${file.path}:`, error);
    el.empty();
    el.addClass("topbar-failed");
    el.setText(error && error.stack ? error.stack : String(error));
  }
}

module.exports = Topbar;
module.exports.pure = { ownerOf, Claims };
