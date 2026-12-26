// Regenerates the API types from the backend's OpenAPI document.
//   npm run api:types                         uses contracts/backend-openapi.json
//   OPENAPI_SOURCE=<path or URL> npm run api:types   refreshes that copy first
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const contract = "contracts/backend-openapi.json";
const source = process.env.OPENAPI_SOURCE;

if (source) {
  const text = /^https?:\/\//.test(source)
    ? await (await fetch(source)).text()
    : readFileSync(source, "utf8");
  JSON.parse(text); // refuse anything that is not JSON
  writeFileSync(contract, text);
  process.stdout.write(`Updated ${contract} from ${source}\n`);
}

execFileSync(
  process.execPath,
  [
    "node_modules/openapi-typescript/bin/cli.js",
    contract,
    "--output",
    "src/lib/api/schema.d.ts",
    "--alphabetize",
  ],
  { stdio: "inherit" },
);
