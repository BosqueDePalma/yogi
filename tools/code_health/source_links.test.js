import { describe, expect, it } from "vitest";
import { sourceLinks } from "./source_links.js";

describe("where the map's links go", () => {
  it("goes to the commit on GitHub when the Pages workflow draws it", () => {
    const env = {
      GITHUB_SERVER_URL: "https://github.com",
      GITHUB_REPOSITORY: "BosqueDePalma/yogi",
      GITHUB_SHA: "182502f16d0d9ed76a09e95c0276f4d1f077557e",
    };
    expect(sourceLinks(env)).toEqual({
      folders: "https://github.com/BosqueDePalma/yogi/tree/182502f16d0d9ed76a09e95c0276f4d1f077557e/",
      files: "https://github.com/BosqueDePalma/yogi/blob/182502f16d0d9ed76a09e95c0276f4d1f077557e/",
      commit: { short: "182502f", url: "https://github.com/BosqueDePalma/yogi/commit/182502f16d0d9ed76a09e95c0276f4d1f077557e" },
    });
  });

  it("goes to the working copy when drawn on your machine", () => {
    expect(sourceLinks({})).toEqual({ folders: "../../", files: "../../", commit: null });
  });
});
