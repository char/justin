import * as j from "@char/justin";
import { assert, assertEquals, assertExists } from "jsr:@std/assert@1";

Deno.test("validation: API Response", async t => {
  const APIResponseSchema = j.obj({
    status: j.union(j.literal("success"), j.literal("error")),
    data: j.optional(j.unknown),
    message: j.optional(j.string),
    timestamp: j.number,
  });
  const validator = j.validation.compile(APIResponseSchema);

  await t.step("valid success response", () => {
    const successResponse = {
      status: "success",
      data: { id: 123, items: [1, 2, 3] },
      timestamp: Date.now(),
    };
    assertExists(validator(successResponse).value);
  });

  await t.step("invalid status value", () => {
    const invalidStatusResponse = {
      status: "pending",
      timestamp: 1234567890,
    };
    const invalidStatusResult = validator(invalidStatusResponse);
    assertEquals(invalidStatusResult.value, undefined);
    assertExists(invalidStatusResult.errors);
    assertEquals(invalidStatusResult.errors.length, 1);
    assertEquals(invalidStatusResult.errors[0].path, ".status");
    assertEquals(invalidStatusResult.errors[0].msg, "invalid value");
  });

  await t.step("missing timestamp", () => {
    const missingTimestampResponse = {
      status: "error",
      message: "Something went wrong",
    };
    const missingTimestampResult = validator(missingTimestampResponse);
    assertEquals(missingTimestampResult.value, undefined);
    assertExists(missingTimestampResult.errors);
    assertEquals(missingTimestampResult.errors.length, 1);
    assertEquals(missingTimestampResult.errors[0].path, ".timestamp");
    assertEquals(missingTimestampResult.errors[0].msg, "must be type 'number'");
  });

  await t.step("incorrect type for timestamp", () => {
    const invalidTimestampResponse = {
      status: "success",
      timestamp: "1234567890",
    };
    const wrongTypeTimestampResult = validator(invalidTimestampResponse);
    assertEquals(wrongTypeTimestampResult.value, undefined);
    assertExists(wrongTypeTimestampResult.errors);
    assertEquals(wrongTypeTimestampResult.errors.length, 1);
    assertEquals(wrongTypeTimestampResult.errors[0].path, ".timestamp");
    assertEquals(wrongTypeTimestampResult.errors[0].msg, "must be type 'number'");
  });

  await t.step("incorrect type for message", () => {
    const invalidMessageResponse = {
      status: "error",
      message: 12345,
      timestamp: 1234567890,
    };
    const wrongTypeMessageResult = validator(invalidMessageResponse);
    assertEquals(wrongTypeMessageResult.value, undefined);
    assertExists(wrongTypeMessageResult.errors);
    assertEquals(wrongTypeMessageResult.errors.length, 1);
    assertEquals(wrongTypeMessageResult.errors[0].path, ".message");
    assertEquals(wrongTypeMessageResult.errors[0].msg, "must be type 'string'");
  });

  await t.step("extra field that's not in schema", () => {
    const extraFieldResponse = {
      status: "success",
      unexpectedField: "not in schema",
      timestamp: 1234567890,
    };
    const extraFieldResult = validator(extraFieldResponse);
    assertExists(extraFieldResult.value);
    assertEquals(extraFieldResult.errors, undefined);
  });
});

Deno.test("validation: nested objects", async t => {
  const UserSchema = j.obj({
    id: j.number,
    username: j.string,
    email: j.string,
    profile: j.obj({
      firstName: j.string,
      lastName: j.string,
      age: j.optional(j.number),
      bio: j.optional(j.string),
    }),
    settings: j.obj({
      notifications: j.boolean,
      theme: j.union(j.literal("light"), j.literal("dark")),
    }),
    roles: j.array(j.string),
  });
  const validator = j.validation.compile(UserSchema);

  await t.step("valid user object", () => {
    const validUser = {
      id: 1,
      username: "johndoe",
      email: "john@example.com",
      profile: {
        firstName: "John",
        lastName: "Doe",
        age: 30,
        bio: "Software developer",
      },
      settings: {
        notifications: true,
        theme: "dark",
      },
      roles: ["user", "admin"],
    };
    const validResult = validator(validUser);
    assertExists(validResult.value);
    assertEquals(validResult.errors, undefined);
  });

  await t.step("valid user with optional fields omitted", () => {
    const validUserMinimal = {
      id: 2,
      username: "janedoe",
      email: "jane@example.com",
      profile: {
        firstName: "Jane",
        lastName: "Doe",
      },
      settings: {
        notifications: false,
        theme: "light",
      },
      roles: [],
    };
    const validMinimalResult = validator(validUserMinimal);
    assertExists(validMinimalResult.value);
    assertEquals(validMinimalResult.errors, undefined);
  });

  await t.step("missing nested profile.firstName", () => {
    const missingNestedField = {
      id: 3,
      username: "testuser",
      email: "test@example.com",
      profile: {
        lastName: "Test",
      },
      settings: {
        notifications: true,
        theme: "dark",
      },
      roles: ["user"],
    };
    const missingNestedResult = validator(missingNestedField);
    assertEquals(missingNestedResult.value, undefined);
    assertExists(missingNestedResult.errors);
    assertEquals(missingNestedResult.errors.length, 1);
    assertEquals(missingNestedResult.errors[0].path, ".profile.firstName");
    assertEquals(missingNestedResult.errors[0].msg, "must be type 'string'");
  });

  await t.step("wrong type for nested profile.age", () => {
    const wrongNestedType = {
      id: 4,
      username: "testuser2",
      email: "test2@example.com",
      profile: {
        firstName: "Test",
        lastName: "User",
        age: "thirty",
      },
      settings: {
        notifications: true,
        theme: "dark",
      },
      roles: ["user"],
    };
    const wrongNestedTypeResult = validator(wrongNestedType);
    assertEquals(wrongNestedTypeResult.value, undefined);
    assertExists(wrongNestedTypeResult.errors);
    assertEquals(wrongNestedTypeResult.errors.length, 1);
    assertEquals(wrongNestedTypeResult.errors[0].path, ".profile.age");
    assertEquals(wrongNestedTypeResult.errors[0].msg, "must be type 'number'");
  });

  await t.step("invalid union value in nested settings.theme", () => {
    const invalidNestedUnion = {
      id: 5,
      username: "testuser3",
      email: "test3@example.com",
      profile: {
        firstName: "Test",
        lastName: "User",
      },
      settings: {
        notifications: true,
        theme: "blue",
      },
      roles: ["user"],
    };
    const invalidNestedUnionResult = validator(invalidNestedUnion);
    assertEquals(invalidNestedUnionResult.value, undefined);
    assertExists(invalidNestedUnionResult.errors);
    assertEquals(invalidNestedUnionResult.errors.length, 1);
    assertEquals(invalidNestedUnionResult.errors[0].path, ".settings.theme");
    assertEquals(invalidNestedUnionResult.errors[0].msg, "invalid value");
  });

  await t.step("missing entire nested object (profile)", () => {
    const missingNestedObject = {
      id: 6,
      username: "testuser4",
      email: "test4@example.com",
      settings: {
        notifications: false,
        theme: "light",
      },
      roles: ["user"],
    };
    const missingNestedObjectResult = validator(missingNestedObject);
    assertEquals(missingNestedObjectResult.value, undefined);
    assertExists(missingNestedObjectResult.errors);
    assertEquals(missingNestedObjectResult.errors.length, 1);
    assertEquals(missingNestedObjectResult.errors[0].path, ".profile");
    assertEquals(missingNestedObjectResult.errors[0].msg, "must be object");
  });

  await t.step("nested object is null instead of object", () => {
    const nullNestedObject = {
      id: 7,
      username: "testuser5",
      email: "test5@example.com",
      profile: null,
      settings: {
        notifications: true,
        theme: "dark",
      },
      roles: ["user"],
    };
    const nullNestedObjectResult = validator(nullNestedObject);
    assertEquals(nullNestedObjectResult.value, undefined);
    assertExists(nullNestedObjectResult.errors);
    assertEquals(nullNestedObjectResult.errors.length, 1);
    assertEquals(nullNestedObjectResult.errors[0].path, ".profile");
    assertEquals(nullNestedObjectResult.errors[0].msg, "must be object");
  });

  await t.step("wrong type for nested settings.notifications", () => {
    const wrongBooleanType = {
      id: 8,
      username: "testuser6",
      email: "test6@example.com",
      profile: {
        firstName: "Test",
        lastName: "User",
      },
      settings: {
        notifications: "yes",
        theme: "dark",
      },
      roles: ["user"],
    };
    const wrongBooleanTypeResult = validator(wrongBooleanType);
    assertEquals(wrongBooleanTypeResult.value, undefined);
    assertExists(wrongBooleanTypeResult.errors);
    assertEquals(wrongBooleanTypeResult.errors.length, 1);
    assertEquals(wrongBooleanTypeResult.errors[0].path, ".settings.notifications");
    assertEquals(wrongBooleanTypeResult.errors[0].msg, "must be type 'boolean'");
  });

  await t.step("invalid array element type in roles", () => {
    const invalidArrayElement = {
      id: 9,
      username: "testuser7",
      email: "test7@example.com",
      profile: {
        firstName: "Test",
        lastName: "User",
      },
      settings: {
        notifications: true,
        theme: "light",
      },
      roles: ["user", 123, "admin"],
    };
    const invalidArrayElementResult = validator(invalidArrayElement);
    assertEquals(invalidArrayElementResult.value, undefined);
    assertExists(invalidArrayElementResult.errors);
    assertEquals(invalidArrayElementResult.errors.length, 1);
    assertEquals(invalidArrayElementResult.errors[0].path, ".roles[1]");
    assertEquals(invalidArrayElementResult.errors[0].msg, "must be type 'string'");
  });

  await t.step("multiple errors across different nested levels", () => {
    const multipleErrors = {
      id: "not a number",
      username: "testuser8",
      email: "test8@example.com",
      profile: {
        firstName: "Test",
        lastName: 999,
        age: "invalid",
      },
      settings: {
        notifications: true,
        theme: "invalid",
      },
      roles: "not an array",
    };
    const multipleErrorsResult = validator(multipleErrors);
    assertEquals(multipleErrorsResult.value, undefined);
    assertExists(multipleErrorsResult.errors);
    assertEquals(multipleErrorsResult.errors.length, 5);

    // Check that errors are reported for all the invalid fields
    const errorPaths = multipleErrorsResult.errors.map(e => e.path);
    assert(errorPaths.includes(".id"));
    assert(errorPaths.includes(".profile.lastName"));
    assert(errorPaths.includes(".profile.age"));
    assert(errorPaths.includes(".settings.theme"));
    assert(errorPaths.includes(".roles"));
  });
});
