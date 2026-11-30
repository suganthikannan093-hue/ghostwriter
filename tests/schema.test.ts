import { describe, it, expect } from "vitest";
import { DERIVED_FIELDS, SpecSchema, specJsonSchema } from "@/lib/schema";
import { demoSpec } from "@/lib/demo";

describe("schema parity", () => {
  // REQ-1.2: The keys of SpecSchema minus the named derived fields equal the strict JSON schema's required keys, and the
  // properties item schema is closed and requires exactly the zod Property keys.
  it("P9: specJsonSchema matches SpecSchema", () => {
    const derived: string[] = [...DERIVED_FIELDS];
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

  // REQ-4.1, 4.2 (A12): The only derived field is `afterlife`; the model is never asked for it, and a spec without it
  // (an older saved response) parses with an empty list.
  it("A12: derived fields stay out of the model schema", () => {
    expect([...DERIVED_FIELDS]).toEqual(["afterlife"]);
    expect(specJsonSchema.required).not.toContain("afterlife");
    expect(Object.keys(specJsonSchema.properties)).not.toContain("afterlife");
    const { afterlife: _dropped, ...older } = demoSpec({ text: "plant swap app for neighbours", mode: "idea", stack: "nextjs" });
    void _dropped;
    expect(SpecSchema.parse(older).afterlife).toEqual([]);
  });
});
