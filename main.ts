// "Put whatever you want in it."
//
// 「[Opus 5.5] A line under a note's header, for the plugin that knows the note. Plugins claim it:」
// 「[Opus 5.5] the first claim that takes the note draws in it, and a note nobody takes has none.」
import { MarkdownView, Plugin } from "obsidian";
import { SacredError } from "sacred-error";
import { define, type SacredErrorElement } from "sacred-error/element";
import { Claims, failed, ownerOf, type Claim } from "./claims.ts";

export type { Claim } from "./claims.ts";

export default class Topbar extends Plugin {
  claims = new Claims();
  shown: object | null = null;
  // 「[Opus 5.5] The lines drawn, wherever they are: a pop-out window's are in its own document.」
  lines = new Set<HTMLElement>();

  override async onload(): Promise<void> {
    define();
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => void this.show()));
    this.app.workspace.onLayoutReady(() => void this.show());
  }

  override onunload(): void {
    // 「[Opus 5.5] What is still being asked draws nothing once topbar is off.」
    this.shown = null;
    this.clear();
  }

  clear(): void {
    for (const line of this.lines) line.remove();
    this.lines.clear();
  }

  /** What another plugin calls to claim the line; what it answers releases the claim. */
  claim(claim: Claim): () => void {
    const release = this.claims.add(claim);
    void this.show();
    return () => {
      release();
      void this.show();
    };
  }

  async show(): Promise<void> {
    this.clear();
    // 「[Opus 5.5] Asked before anything else, so whatever an earlier ask still awaits is stale, a note or none.」
    const asked = {};
    this.shown = asked;
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const file = view?.file;
    if (!view || !file) return;
    const owner = await ownerOf(this.claims.all(), file);
    if (this.shown !== asked || !owner || view.file !== file) return;
    const header = view.containerEl.querySelector(".view-header");
    if (!header) return;
    const el = createDiv({ cls: "topbar" });
    header.after(el);
    this.lines.add(el);
    if (owner instanceof SacredError) return this.failed(el, owner);
    try {
      await owner.draw(el, file, view);
    } catch (thrown) {
      this.failed(el, failed(thrown, `a claim could not draw the line of ${file.path}`, file.path));
    }
  }

  /** The Error a claim brought about, drawn in the line by sacred-error. */
  failed(el: HTMLElement, error: SacredError): void {
    console.error("topbar:", error.toJSON());
    el.empty();
    el.addClass("topbar-failed");
    // 「[Opus 5.5] Made in the window that defined <sacred-error>, so it is drawn wherever the line is.」
    const drawn = document.createElement("sacred-error") as SacredErrorElement;
    el.appendChild(drawn);
    drawn.error = error;
  }
}
