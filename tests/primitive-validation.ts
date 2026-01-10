import * as j from "@char/justin";
import { assertEquals, assertExists } from "jsr:@std/assert@1";

Deno.test("validation: string", async t => {
  const validator = j.validation.compile(j.string);

  await t.step("valid string", () => {
    const result = validator("hello");
    assertExists(result.value);
  });

  await t.step("invalid string", () => {
    const result = validator(123);
    assertEquals(result.value, undefined);
    assertExists(result.errors);
    assertEquals(result.errors.length, 1);
    assertEquals(result.errors[0].path, "");
    assertEquals(result.errors[0].msg, "must be type 'string'");
  });
});

Deno.test("validation: number", async t => {
  const validator = j.validation.compile(j.number);

  await t.step("valid number", () => {
    const result = validator(0);
    assertExists(result.value);
  });

  await t.step("invalid number", () => {
    const result = validator("123");
    assertEquals(result.value, undefined);
    assertExists(result.errors);
    assertEquals(result.errors[0].msg, "must be type 'number'");
  });
});

Deno.test("validation: boolean", async t => {
  const validator = j.validation.compile(j.boolean);

  await t.step("valid boolean", () => {
    const result = validator(true);
    assertExists(result.value);
  });

  await t.step("invalid boolean", () => {
    const result = validator(1);
    assertEquals(result.value, undefined);
    assertExists(result.errors);
    assertEquals(result.errors[0].msg, "must be type 'boolean'");
  });
});

Deno.test("validation: literal", async t => {
  const validator = j.validation.compile(j.literal("hello"));

  await t.step("exact match", () => {
    const result = validator("hello");
    assertExists(result.value);
  });

  await t.step("different string", () => {
    const result = validator("world");
    assertEquals(result.value, undefined);
    assertExists(result.errors);
    assertEquals(result.errors[0].path, "");
    assertEquals(result.errors[0].msg, 'must match literal value: "hello"');
  });
});
