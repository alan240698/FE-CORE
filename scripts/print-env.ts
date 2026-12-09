import { sharedEnvironment } from "../environments.config";
import { featureFlagDefaults } from "../feature-flags.config";

/**
 * Prints environments.config.ts's shared values AND feature-flags.config.ts's defaults
 * as KEY=VALUE lines, one per line - ci-frontend.yml appends this script's output
 * straight into $GITHUB_ENV so CI reads the exact same single source of truth as
 * every app's generated .env.example file, instead of a 3rd hand-copied value that
 * could drift from the other two.
 */
for (const [key, value] of Object.entries({ ...sharedEnvironment, ...featureFlagDefaults })) {
  // A line break in a value would start a new KEY=VALUE line in $GITHUB_ENV - i.e.
  // inject an extra variable into every later CI step. Refuse instead.
  if (/[\r\n]/.test(String(value))) {
    console.error(`print-env: ${key} contains a line break - refusing to write it.`);
    process.exit(1);
  }
  console.log(`${key}=${value}`);
}
