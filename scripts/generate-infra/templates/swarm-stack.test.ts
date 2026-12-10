import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { modules } from "../../../modules.config";
import { STACK_SETTINGS, generateShellSwarmStack, generateSwarmStack } from "./swarm-stack";

const stacks = [generateShellSwarmStack(), ...modules.map((mod) => generateSwarmStack(mod))];

describe("swarm stacks", () => {
  it("make every cluster setting overridable, defaulting to STACK_SETTINGS", () => {
    for (const stack of stacks) {
      for (const [name, fallback] of Object.entries(STACK_SETTINGS)) {
        assert.ok(stack.includes(`\${${name}:-${fallback}}`), `${name} in:\n${stack}`);
      }
    }
  });

  it("require the registry and image tag, and commit no registry host", () => {
    for (const stack of stacks) {
      assert.match(stack, /\$\{REGISTRY:\?/);
      assert.match(stack, /\$\{IMAGE_TAG:\?/);
      assert.doesNotMatch(stack, /image: [a-z0-9.-]+\.[a-z]{2,}\//);
    }
  });
});
