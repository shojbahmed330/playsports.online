// The TanStack Router plugin resolves the project through the real Windows
// path. When the repo is opened through a junction (C:\dev\... -> F:\...), it
// writes absolute paths into the type-only imports at the end of
// src/routeTree.gen.ts. Those paths break `tsc` and are not valid on other
// machines. Normalise them after every build.
import { readFileSync, writeFileSync } from "node:fs";

const file = "src/routeTree.gen.ts";
let source = readFileSync(file, "utf8");

source = source.replace(
  /import type \{ getRouter \} from '\.\/[^']*router\.tsx'/,
  "import type { getRouter } from './router.tsx'",
);
source = source.replace(
  /import type \{ startInstance \} from '\.\/[^']*start\.ts'/,
  "import type { startInstance } from './start.ts'",
);

writeFileSync(file, source, "utf8");
console.log("[route-tree] normalised generated import paths");
