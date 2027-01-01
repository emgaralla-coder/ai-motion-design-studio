import { mkdirSync, copyFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export function scaffold(root: string) {
  const numbers = readdirSync(root).map((n) =>
    Number(/^rolik(\d+)$/.exec(n)?.[1] ?? 0),
  );
  const dir = resolve(root, "rolik" + (Math.max(0, ...numbers) + 1));
  mkdirSync(dir);
  for (const file of ["plan.json", "review.md"])
    copyFileSync(
      new URL("../templates/" + file, import.meta.url),
      resolve(dir, file),
    );
  mkdirSync(resolve(dir, "public"));
  writeFileSync(
    resolve(dir, ".gitignore"),
    "out/\nproof/\nqc/\npublic/*\n!public/.gitkeep\n",
  );
  writeFileSync(resolve(dir, "public/.gitkeep"), "");
  return dir;
}
