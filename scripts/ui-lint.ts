import { scan } from "./ui-tools/lint.mjs";
import { out, save } from "./common.ts";
export async function lint() {
  const violations = await scan();
  save(out + "/lint.json", violations);
  console.log("Stylelint/ESLint violations", violations.length);
  if (violations.length) process.exitCode = 1;
  return violations;
}
if (process.argv[1]?.endsWith("ui-lint.ts")) await lint();
