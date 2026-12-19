export const packages = {
  id: '3.1',
  title: 'The map with two legends',
  brief: 'New valley maps mark the free shuttle with a snowflake. Station kiosks still show a bus. Mara tested the right icon package, but the kiosk build cannot restore it from Azure Artifacts.',
  stakes: 'Get the tested icons into the kiosks. Keep the nightly build from publishing packages and give the next map feature a meaningful version.',
  primer: {
    title: 'Follow a package through a feed',
    text: 'A feed stores package versions. An upstream source lets it fetch missing dependencies from another registry. A view exposes a selection of versions, so a team can test one copy and promote it for other consumers.',
    example: `Feed  Maps
@Local    lines 1.1.0, 1.1.1
@Release  lines 1.1.0`,
    why: 'Promotion adds the same version to a view. For a stable public API, SemVer uses the last number for fixes, the middle for compatible features and the first for breaking changes.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Kiosk contract',
      caption: 'Consumer configuration and the package Mara approved',
      body: `feed     Maps@Release
package  Trail.Icons 4.2.1 (exact)
policy   Same tested bytes, same version

Maps@Local     4.2.0  4.2.1
Maps@Release   4.2.0
QA passed     Trail.Icons 4.2.1 from Maps@Local`,
    },
    {
      id: 'b',
      label: 'Registry check',
      caption: 'Feed service desk, 07:25',
      body: `Maps service        available
NuGet.org upstream  available
Recent outage       none
Retention sweep     0 packages removed`,
    },
    {
      id: 'c',
      label: 'Nightly restore',
      caption: 'The job that builds future icon sets',
      body: `source      Maps (upstream enabled)
identity    Kiosk Build Service
role        Feed Reader
VectorKit   7.0.0 saved here     OK
VectorKit   7.0.1 upstream only  Cannot save
policy      May cache dependencies, never publish`,
    },
    {
      id: 'd',
      label: 'Next SDK change',
      caption: 'Public API review for the map library',
      body: `Last stable  Trail.Map 2.8.6
Existing     drawStop(name)       unchanged
Added        drawShuttle(name)    public
Old clients  no changes required`,
    },
  ],
  steps: [
    {
      prompt: 'What should the release manager do to make the tested icons available under the kiosk contract?',
      choices: [
        { label: 'Promote Trail.Icons 4.2.1 to @Release.', feedback: 'The QA build is already in the feed. A Feed Publisher can make that same version visible through the kiosk’s view.' },
        { label: 'Switch the kiosk source to Maps@Local.', feedback: 'The package would resolve, but future restores could skip the release selection that the kiosk contract requires.' },
        { label: 'Rebuild Trail.Icons 4.2.1 for @Release.', feedback: 'Azure Artifacts reserves a published version permanently. A rebuild also breaks the guarantee that the tested bytes ship.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'The kiosk asks for 4.2.1 from @Release. QA found it in @Local, while @Release stops at 4.2.0.',
      hint: 'Compare the exact package version in the two views.',
      outcome: 'The kiosk restores Mara’s approved package. The station map and the printed legend agree.',
    },
    {
      prompt: 'Which feed role is the smallest change that lets the nightly job save its next dependency?',
      choices: [
        { label: 'Feed Publisher (Contributor) on Maps', feedback: 'It can save upstream versions, but it can also publish and promote. That exceeds the nightly job’s remit.' },
        { label: 'Feed Reader with access to @Local', feedback: 'Reader can restore the saved version. Access to another view does not grant the right to save a new one.' },
        { label: 'Feed and Upstream Reader (Collaborator)', feedback: 'Collaborator adds the ability to save an upstream version on first use while keeping publishing separate.' },
      ],
      correct: 2,
      evidence: 'c',
      clue: 'The same identity reads 7.0.0 and fails only when 7.0.1 needs saving. Its current role and the limit on publishing decide the fix.',
      hint: 'Which operation happens only on the first restore of a version?',
      outcome: 'The build saves VectorKit 7.0.1. Later readers can fetch the saved copy.',
    },
    {
      prompt: 'What is the smallest SemVer release that describes the planned SDK change?',
      choices: [
        { label: 'Trail.Map 2.8.7', feedback: 'A patch describes compatible bug fixes. The new public drawing operation adds functionality.' },
        { label: 'Trail.Map 2.9.0', feedback: 'A compatible addition increments the minor version and resets the patch number.' },
        { label: 'Trail.Map 3.0.0', feedback: 'A major change signals that existing consumers may need to adapt. All old calls still work here.' },
      ],
      correct: 1,
      evidence: 'd',
      clue: 'The API review gives the starting version, the new operation and the effect on existing callers.',
      hint: 'Ask whether a caller gains a capability or has to rewrite an existing call.',
      outcome: 'The release notes describe a new feature for map clients still on major version 2.',
    },
  ],
  recall: {
    prompt: 'Describe how a dependency enters the feed, how a package reaches the kiosks and when a client needs a new minor release.',
    model: 'A Collaborator can bring in a missing upstream version. A Publisher promotes the tested icon version to @Release so kiosks use the same bytes. Adding a compatible public function changes 2.8.6 to 2.9.0.',
    points: ['Name the least role for saving upstream packages.', 'Explain why promotion preserves the tested copy.', 'Apply the minor increment and reset the patch.'],
  },
  transfer: {
    prompt: 'The review changes one requirement. Which release now communicates the impact to clients?',
    exhibit: `Base version  2.8.6
drawShuttle(name) added
drawStop(name) removed with no alias
Existing calls to drawStop fail`,
    choices: [
      { label: 'Ship 2.9.0 and note the removal.', feedback: 'Release notes help readers, but minor versions promise that old public calls still work.' },
      { label: 'Ship 3.0.0 with a migration note.', feedback: 'Removing a public call breaks clients. That takes precedence over the compatible addition.' },
      { label: 'Ship 2.8.7 and flag the new method.', feedback: 'A patch signals compatible fixes. Neither a new public method nor a removal fits that promise.' },
    ],
    correct: 1,
  },
  rule: 'Grant only the feed operations a job needs, promote the tested version and let public compatibility drive its version number.',
  sources: [
    { label: 'Azure Artifacts feed roles', url: 'https://learn.microsoft.com/en-us/azure/devops/artifacts/feeds/feed-permissions?view=azure-devops' },
    { label: 'Promote a package to a view', url: 'https://learn.microsoft.com/en-us/azure/devops/artifacts/feeds/views?view=azure-devops' },
    { label: 'Upstream sources and immutable versions', url: 'https://learn.microsoft.com/en-us/azure/devops/artifacts/artifacts-key-concepts?view=azure-devops' },
    { label: 'Semantic Versioning 2.0.0', url: 'https://semver.org/' },
  ],
}
