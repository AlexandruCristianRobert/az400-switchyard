export const scanning = {
  id: '4.3',
  title: 'The timetable that passed the wrong scan',
  brief: 'A new timetable exporter passed its source checks. By lunchtime a reviewer has found an unapproved library, a new advisory affects an older dependency and the container team wants the published image assessed.',
  stakes: 'Put each control where it can see the risk. GitHub Code Security and Secret Protection are available. Defender for Cloud can access the registry.',
  primer: {
    title: 'Choose a scan by what it can inspect',
    text: 'CodeQL analyzes program code. Dependency review compares the packages introduced in a pull request. Dependabot alerts watch dependencies on the default branch. A container image can include system libraries that never appear in the application lockfile.',
    example: `Change under review    package added today
Existing dependency    new advisory published today
Image layer            OS package from a base image`,
    why: 'A green check is evidence only for the input it inspected. Match the control to both the artifact and the point at which the team can act.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Advisory timeline',
      caption: 'Package already tracked by the dependency graph',
      body: `June 14     station-csv 2.1 merged into main
Since then  manifest and lockfile unchanged
Today       reviewed GitHub advisory published
Affected    station-csv 2.1
Need        notify maintainers without a new PR`,
    },
    {
      id: 'b',
      label: 'PR policy',
      caption: 'Required dependency-review check on GitHub pull requests',
      body: `Scope      new runtime dependencies
Fail       high or critical vulnerability
Allow      MIT and Apache-2.0 licenses only
PR 207     adds a package licensed BSD-3-Clause
Action     actions/dependency-review-action
Inputs     fail-on-severity and allow-licenses`,
    },
    {
      id: 'c',
      label: 'Release manifest',
      caption: 'Exporter image already pushed to Azure Container Registry',
      body: `Registry      alpine.azurecr.io
Repository    timetable/export
OS component  inherited from base image
Lockfile      no entry for the OS component
Request       assess known vulnerabilities in this image
Defender      supported plan and registry access enabled`,
    },
    {
      id: 'd',
      label: 'Source report',
      caption: 'Latest CodeQL analysis',
      body: `Language     JavaScript
Analyzed     exporter application source
New alerts   0
Status       complete`,
    },
  ],
  steps: [
    {
      prompt: 'Which pair of inputs implements both parts of the review policy for new runtime dependencies?',
      choices: [
        { label: 'fail-on-severity: critical\nallow-licenses: MIT, Apache-2.0', feedback: 'The license list is right, but critical would let a high-severity finding through the vulnerability threshold.' },
        { label: 'fail-on-severity: high\nallow-licenses: MIT, Apache-2.0', feedback: 'High includes high and critical. The allow list rejects the newly introduced BSD-3-Clause package under this team’s policy.' },
        { label: 'fail-on-severity: high\nallow-licenses: MIT, BSD-3-Clause', feedback: 'The severity threshold fits, but this list approves the unwanted license and excludes an approved one.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The PR policy specifies a severity floor and an exhaustive two-license list. The new dependency has a third license.',
      hint: 'Check the threshold and the license list independently. Both must match.',
      outcome: 'The required PR check blocks the new package. The team selects a library that meets its license policy.',
    },
    {
      prompt: 'Which GitHub capability can notify the team about the older dependency without another code change?',
      choices: [
        { label: 'Require another dependency review on future PRs.', feedback: 'A future PR check compares changes in that PR. The affected version is already present and nobody needs to edit it for an advisory to appear.' },
        { label: 'Enable push protection on the default branch.', feedback: 'Push protection looks for supported secrets during a push. There is no push or credential in this timeline.' },
        { label: 'Enable Dependabot alerts for the repository.', feedback: 'Dependabot compares the default branch dependency graph against new reviewed advisories and can alert on a version already in use.' },
      ],
      correct: 2,
      evidence: 'a',
      clue: 'The dependency graph already contains station-csv 2.1. Only the advisory is new, so a control tied to a new diff would miss the event.',
      hint: 'Identify what changed today. Was it the repository, the image or the published vulnerability information?',
      outcome: 'The maintainer has a separate alert to assess and resolve for the existing dependency.',
    },
    {
      prompt: 'Which assessment sees the system component in the shipped exporter?',
      choices: [
        { label: 'Review registry image findings in Defender for Cloud.', feedback: 'Registry vulnerability assessment inspects the supported image stored in ACR. Check findings for the actual deployed image digest.' },
        { label: 'Rerun CodeQL on the exporter’s JavaScript sources.', feedback: 'A source scan can find code defects. Its JavaScript analysis does not inventory operating system packages in the base image.' },
        { label: 'Review the application lockfile against advisories.', feedback: 'The system package comes from an image layer. It does not appear in the lockfile being proposed for review.' },
      ],
      correct: 0,
      evidence: 'c',
      clue: 'The manifest locates the component in the base image, outside the application lockfile. It also confirms registry assessment is available.',
      hint: 'Choose a scan whose input actually contains the component.',
      outcome: 'The container team checks the published digest, updates the base image as needed and assesses the replacement before release.',
    },
  ],
  recall: {
    prompt: 'Why did zero source alerts leave three jobs for the release team? Match each risk to an input and a control.',
    model: 'Require dependency review on the PR for new packages and license policy. Dependabot alerts cover later advisories affecting the default branch. Defender for Cloud assesses the registry image, including packages from its base layers.',
    points: ['Apply severity and license policy to the PR diff.', 'Monitor already merged dependencies for new advisories.', 'Inspect the registry image for components outside the source tree.'],
  },
  transfer: {
    prompt: 'The next change has no package edits. Which control can stop this problem at push time?',
    exhibit: `Changed file   developer-notes.txt
Finding        supported high-confidence secret pattern
Requirement    block the push before the branch is updated
Bypass         unavailable to this contributor`,
    choices: [
      { label: 'Enable repository secret scanning push protection.', feedback: 'Push protection can block a push containing a supported secret pattern. Any real exposed credential still needs appropriate handling and rotation.' },
      { label: 'Enable a required CodeQL analysis on pull requests.', feedback: 'That check runs at a later point and analyzes code. It does not reject the incoming push of notes.' },
      { label: 'Turn on dependency updates for the repository.', feedback: 'Updates act on package versions. The problem is a credential pattern in text.' },
    ],
    correct: 0,
  },
  rule: 'Match the scan to the change, the existing dependency, the image or the secret, and enforce it at the moment it can act.',
  sources: [
    { label: 'Dependency review action options', url: 'https://github.com/actions/dependency-review-action' },
    { label: 'Dependabot alerts', url: 'https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts' },
    { label: 'Defender for Cloud registry assessment', url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/agentless-vulnerability-assessment-azure' },
    { label: 'Code scanning with CodeQL', url: 'https://docs.github.com/en/code-security/concepts/code-scanning/codeql/codeql-code-scanning' },
    { label: 'GitHub push protection', url: 'https://docs.github.com/en/code-security/concepts/secret-security/push-protection' },
  ],
}
