import { describe, expect, it } from "vitest";
import { formatNotices, healthStatus, noticeFor, noticeForError } from "./notices.js";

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

describe("npm run health:status, at the start of each session", () => {
  const DEPENDENCIES = { checkedAt: "3 Dec 2026, 12:00 CST", behind: 3, shipped: 0, all: 4 };
  const passed = { checkedAt: "2026-12-03T18:00:00.000Z", result: "success", run: null, notice: null, dependencies: DEPENDENCIES };
  const FRIDAY = new Date("2026-12-04T16:00:00Z");
  const REVIEWED = "2026-11-29"; // CODE_HEALTH.md's "Last reviewed:" line

  it("says the weekly check passed, and what npm said", () => {
    expect(healthStatus({ entries: [passed], agentInstalled: true, now: FRIDAY, reviewedOn: REVIEWED })).toBe(`Code health: the weekly check passed on 2026-12-03.
Code health: dependencies on 3 Dec 2026, 12:00 CST: 3 behind, 0 vulnerabilities in what ships, 4 with the build tools.
`);
  });

  it("brings up a failed check, with its link", () => {
    const failed = {
      ...passed,
      result: "failure",
      run: { id: 4242, url: "https://github.com/BosqueDePalma/yogi/actions/runs/4242", createdAt: "2026-12-03T15:04:11Z" },
      notice: "The weekly check ended in failure: open the run to see which step.",
    };
    expect(healthStatus({ entries: [passed, failed], agentInstalled: true, now: FRIDAY, reviewedOn: REVIEWED })).toBe(`Code health: the weekly check of 2026-12-03 needs a look: The weekly check ended in failure: open the run to see which step. https://github.com/BosqueDePalma/yogi/actions/runs/4242
Code health: dependencies on 3 Dec 2026, 12:00 CST: 3 behind, 0 vulnerabilities in what ships, 4 with the build tools.
`);
  });

  it("says when the Mac stopped checking", () => {
    expect(healthStatus({ entries: [passed], agentInstalled: true, now: new Date("2026-12-14T16:00:00Z"), reviewedOn: REVIEWED })).toBe(`Code health: the Mac last checked on 2026-12-03, more than 8 days ago. See ~/Library/Logs/yogi-timer/notice_agent.err.log.
Code health: dependencies on 3 Dec 2026, 12:00 CST: 3 behind, 0 vulnerabilities in what ships, 4 with the build tools.
`);
  });

  it("says when nothing has been checked yet", () => {
    expect(healthStatus({ entries: [], agentInstalled: true, now: FRIDAY, reviewedOn: REVIEWED })).toBe("Code health: no weekly check logged yet; the agent runs on Thursdays at 12:00.\n");
  });

  it("asks to install the agent when it isn't", () => {
    expect(healthStatus({ entries: [], agentInstalled: false, now: FRIDAY, reviewedOn: REVIEWED })).toBe(
      "Code health: the weekly notice agent isn't installed on this Mac. Offer to run `npm run health:notice-install`.\n",
    );
  });

  it("asks to review the practices when the last review is more than 90 days old", () => {
    expect(healthStatus({ entries: [passed], agentInstalled: true, now: new Date("2027-03-04T16:00:00Z"), reviewedOn: REVIEWED })).toBe(`Code health: the Mac last checked on 2026-12-03, more than 8 days ago. See ~/Library/Logs/yogi-timer/notice_agent.err.log.
Code health: dependencies on 3 Dec 2026, 12:00 CST: 3 behind, 0 vulnerabilities in what ships, 4 with the build tools.
Code health: the practices in CODE_HEALTH.md were last reviewed on 2026-11-29, more than 90 days ago. Ask the user whether each is still worth it.
`);
  });
});
