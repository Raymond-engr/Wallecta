import dotenv from 'dotenv';
import { formatProblems, parseEnv } from './env.schema';

// The one place that reads process.env (ARCHITECTURE section 13). A bad
// configuration stops the boot here, before any connection is opened.
dotenv.config({ quiet: true });

const result = parseEnv(process.env);

if (!result.ok) {
  // The logger needs a valid env, so this goes straight to stderr.
  process.stderr.write(formatProblems(result.problems));
  process.exit(1);
}

export const env = result.env;
