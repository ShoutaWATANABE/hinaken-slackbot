import { describe, it, expect } from "vitest";
import { helpMethod } from "./help.js";

describe("helpMethod", () => {
  it("matches 'helpくれ'", () => {
    expect(helpMethod.match("helpくれ")).toBe(true);
  });

  it("matches 'ヘルプくれ'", () => {
    expect(helpMethod.match("ヘルプくれ")).toBe(true);
  });

  it("matches case-insensitively", () => {
    expect(helpMethod.match("HELPくれ")).toBe(true);
  });

  it("does not match unrelated text", () => {
    expect(helpMethod.match("デデデ3連")).toBe(false);
    expect(helpMethod.match("2D6")).toBe(false);
    expect(helpMethod.match("help")).toBe(false);
  });

  it("returns the admin URL", async () => {
    const result = await helpMethod.execute("helpくれ", {} as never);
    expect(result?.text).toBe("https://hinaken-slackbot-admin.oratake.uk/");
  });
});
