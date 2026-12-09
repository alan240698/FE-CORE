import { baseClientEnvSchema, createArchetypeEnv } from "@archetype/env-schema";

// Every NEXT_PUBLIC_* read must be written out literally - see createArchetypeEnv().
export const env = createArchetypeEnv(baseClientEnvSchema, {
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
});
