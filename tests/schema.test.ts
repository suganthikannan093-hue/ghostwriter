import { describe, it, expect } from "vitest";
import { SpecSchema, specJsonSchema } from "@/lib/schema";
import { demoSpec } from "@/lib/demo";

describe("schema parity", () => {
  // REQ-1.2: The keys of SpecSchema (no derived fields exist yet) equal the strict JSON schema's required keys, and the
  // properties item schema is closed and requires exactly the zod Property keys.
  it("P9: specJsonSchema matches SpecSchema", () => {
    const derived: string[] = [];
    expect(Object.keys(SpecSchema.shape).filter((k) => !derived.includes(k)).sort()).toEqual([...specJsonSchema.required].sort());
    const props = specJsonSchema.properties.properties as { items: { additionalProperties: boolean; required: string[] } };
    expect(props.items.additionalProperties).toBe(false);
    const zodKeys = Object.keys(SpecSchema.shape.properties.element.shape).sort();
    expect([...props.items.required].sort()).toEqual(zodKeys);
  });

  // REQ-1.2: A demo spec round-trips through the zod schema.
  it("demo spec parses", () => {
    expect(() => SpecSchema.parse(demoSpec({ text: "plant swap app for neighbours", mode: "idea", stack: "nextjs" }))).not.toThrow();
  });
});
