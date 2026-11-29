// Where the map's links go: in the Pages workflow, to the code on GitHub at the commit the map
// was drawn from (GitHub Actions sets these variables); on your machine, to the working copy,
// from dist/code_health/. GitHub opens a folder under tree/ and a file under blob/.
export function sourceLinks({ GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_SHA }) {
  if (!GITHUB_SERVER_URL || !GITHUB_REPOSITORY || !GITHUB_SHA) return { folders: "../../", files: "../../", commit: null };
  const repo = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;
  return {
    folders: `${repo}/tree/${GITHUB_SHA}/`,
    files: `${repo}/blob/${GITHUB_SHA}/`,
    commit: { short: GITHUB_SHA.slice(0, 7), url: `${repo}/commit/${GITHUB_SHA}` },
  };
}
