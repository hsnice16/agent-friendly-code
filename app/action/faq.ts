export const ACTION_FAQ = [
  {
    q: "What does the action do on a pull request?",
    a: "Scores the pull request and its target branch, then posts one comment with how the overall score, each check and each agent's score changed. Later pushes update that comment.",
  },
  {
    q: "Is it an AI code reviewer?",
    a: "No. It calls no model and reviews no code. It checks the files agents rely on, like AGENTS.md, tests and CI config.",
  },
  {
    q: "Do I need the AGENTS_BADGE_TOKEN secret?",
    a: "No. Since 0.1.16 the action runs without it. A template repo can still pass agents-badge-token from a secret, so the workflow stays off in each copy until that secret is set.",
  },
  {
    q: "Does it work on pull requests from forks?",
    a: "Yes. GitHub gives those runs a read-only token, so the report goes to the run's job summary instead of a comment, and the check passes.",
  },
  {
    q: "Does it contact this website?",
    a: "No. The scorer and weights are bundled into the action, so it works even if this site is down.",
  },
  {
    q: "Does it work on private repos?",
    a: "Yes. Scoring runs on the CI machine and your code is never sent anywhere. The comment uses the workflow's own GITHUB_TOKEN.",
  },
  {
    q: "How do I pin a version?",
    a: "@v0 follows the latest 0.x release; an exact tag such as @v0.1.0 stays on one version.",
  },
];
