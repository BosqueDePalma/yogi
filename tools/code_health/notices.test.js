import { describe, expect, it } from "vitest";
import { formatNotices, noticeFor, noticeForError } from "./notices.js";

// Thursday 2026-12-03, at noon in UTC−6: when the Mac looks.
const NOON = new Date("2026-12-03T18:00:00Z");
const run = (conclusion, createdAt = "2026-12-03T15:04:11Z", status = "completed") => ({
  databaseId: 4242,
  status,
  conclusion,
  createdAt,
  url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242",
});

describe("the weekly notice", () => {
  it("says nothing when this week's run passed", () => {
    expect(noticeFor([run("success")], NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "success",
      run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-12-03T15:04:11Z" },
      notice: null,
    });
  });

  it("says so when this week's run failed", () => {
    expect(noticeFor([run("failure")], NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "failure",
      run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-12-03T15:04:11Z" },
      notice: "The weekly check ended in failure: open the run to see which step.",
    });
  });

  it("says so when the last run is 9 days old", () => {
    expect(noticeFor([run("success", "2026-11-24T15:02:00Z")], NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "missing",
      run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-11-24T15:02:00Z" },
      notice: "No weekly run in 8 days: GitHub may have turned the schedule off. Turn it back on in the Actions tab.",
    });
  });

  it("says so when there has never been a run", () => {
    expect(noticeFor([], NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "missing",
      run: null,
      notice: "No weekly run at all: is the schedule in .github/workflows/pages.yml?",
    });
  });

  it("says so when the run hasn't finished", () => {
    expect(noticeFor([run(null, "2026-12-03T17:58:00Z", "in_progress")], NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "running",
      run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-12-03T17:58:00Z" },
      notice: "The weekly run hasn't finished: open it later.",
    });
  });

  it("says so when GitHub couldn't be asked", () => {
    expect(noticeForError("gh: To get started with GitHub CLI, please run: gh auth login", NOON)).toEqual({
      checkedAt: "2026-12-03T18:00:00.000Z",
      result: "unchecked",
      run: null,
      notice: "Couldn't ask GitHub about the weekly run: gh: To get started with GitHub CLI, please run: gh auth login",
    });
  });
});

describe("npm run health:notices", () => {
  it("lists the last 8 checks, newest first", () => {
    const entries = [
      { checkedAt: "2026-10-08T18:00:00.000Z", result: "success", run: null, notice: null },
      ...["10-15", "10-22", "10-29", "11-05", "11-12", "11-19"].map((day) => ({ checkedAt: `2026-${day}T18:00:00.000Z`, result: "success", run: null, notice: null })),
      { checkedAt: "2026-11-26T18:00:00.000Z", result: "missing", run: null, notice: "No weekly run at all: is the schedule in .github/workflows/pages.yml?" },
      {
        checkedAt: "2026-12-03T18:00:00.000Z",
        result: "failure",
        run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-12-03T15:04:11Z" },
        notice: "The weekly check ended in failure: open the run to see which step.",
      },
    ];
    expect(formatNotices(entries)).toBe(`2026-12-03  failure    The weekly check ended in failure: open the run to see which step.  https://github.com/BosqueDePalma/yogi/actions/runs/4242
2026-11-26  missing    No weekly run at all: is the schedule in .github/workflows/pages.yml?
2026-11-19  success
2026-11-12  success
2026-11-05  success
2026-10-29  success
2026-10-22  success
2026-10-15  success
`);
  });

  it("says how to start when there are no checks yet", () => {
    expect(formatNotices([])).toBe("No checks yet. Is the agent installed? npm run health:notice-install\n");
  });
});
