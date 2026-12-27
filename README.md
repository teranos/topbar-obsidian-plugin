# topbar

"Put whatever you want in it."

A line under a note's header, in Obsidian, that belongs to whichever plugin knows the note.

A plugin claims the line with two things: whether it takes a note, and how it draws in the line when it does. The first claim that takes the note draws. A note nobody takes has no line.

```ts
const topbar = this.app.plugins.plugins.topbar;
const release = topbar.claim({
  takes: async (file) => file.extension === "md",
  draw: async (el, file, view) => el.setText(file.basename),
});
this.register(release);
```

An error a claim throws stands in the line, as it was thrown.

## Install

「[Opus 5.5] It is TypeScript, built with [bun](https://bun.sh).」

```sh
make install VAULT=/path/to/your/vault
```

Then turn on "topbar" under Settings, Community plugins.

## Test

```sh
make test
```

「[Opus 5.5] The tests, and `tsc` over the types.」
