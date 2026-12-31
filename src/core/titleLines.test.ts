import { describe, expect, it } from "vitest";
import { titleLines } from "./titleLines";

describe("Le titre sur la pochette", () => {
  it("reste sur une ligne quand il est court", () => {
    expect(titleLines("Tea")).toEqual(["Tea"]);
    expect(titleLines("Funiculì")).toEqual(["Funiculì"]);
  });
  it("se coupe entre les mots, en lignes les plus égales possible", () => {
    expect(titleLines("Georgia on My Mind")).toEqual(["Georgia", "on My Mind"]);
    expect(titleLines("When the Saints Go Marching In")).toEqual(["When the", "Saints Go", "Marching In"]);
  });
  it("garde un long mot entier, et tous les mots dans l'ordre", () => {
    expect(titleLines("Anticonstitutionnellement")).toEqual(["Anticonstitutionnellement"]);
    const long = "On the Sunny Side of the Street";
    expect(titleLines(long).join(" ")).toBe(long);
    expect(titleLines(long).length).toBeLessThanOrEqual(3);
  });
  it("ne se perd pas dans un titre de cinquante mots", () => {
    const long = Array.from({ length: 50 }, () => "la").join(" ");
    expect(titleLines(long).join(" ")).toBe(long);
  });
});
