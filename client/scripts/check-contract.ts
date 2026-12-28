/**
 * Run: npx tsx scripts/check-contract.ts
 * Checks that every example in the contract passes its own schemas and that ids are unique.
 * Run it after any change to src/contract. It must print "0 problems".
 */
import { contract } from "../src/contract";

let checked = 0;
let problems = 0;
const ids = new Set<string>();

for (const [moduleName, endpoints] of Object.entries(contract)) {
  for (const [name, endpoint] of Object.entries(endpoints)) {
    checked += 1;
    if (ids.has(endpoint.id)) {
      console.log(`Duplicate id ${endpoint.id}`);
      problems += 1;
    }
    ids.add(endpoint.id);
    const data = endpoint.data.safeParse(endpoint.example.data);
    if (!data.success) {
      console.log(`Bad example data in ${moduleName}.${name}: ${JSON.stringify(data.error.issues)}`);
      problems += 1;
    }
    if (endpoint.body && endpoint.example.body !== undefined) {
      const body = endpoint.body.safeParse(endpoint.example.body);
      if (!body.success) {
        console.log(`Bad example body in ${moduleName}.${name}: ${JSON.stringify(body.error.issues)}`);
        problems += 1;
      }
    }
  }
}

console.log(`${checked} endpoints checked, ${problems} problems`);
process.exit(problems === 0 ? 0 : 1);
