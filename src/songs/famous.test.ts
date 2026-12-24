import { expect, it } from "vitest";
import { FAMOUS } from "./famous";
import { SONGS } from "./index";

it("les grands classiques existent, sont du jazz, et n'y sont qu'une fois", () => {
  const jazz = SONGS.filter((s) => s.genre === "jazz").map((s) => s.id);
  expect(FAMOUS.filter((id) => !jazz.includes(id))).toEqual([]);
  expect(new Set(FAMOUS).size).toBe(FAMOUS.length);
  expect(FAMOUS.length).toBeGreaterThanOrEqual(30);
});
