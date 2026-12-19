export const deployment = {
  id: '3.6',
  title: 'Postcards from the wrong valley',
  brief: 'The trip journal now builds postcards from route photos. The new Azure App Service build is in staging. Sample valley photos work, but a preview against the live catalog shows a broken thumbnail.',
  stakes: 'Keep the right photo catalog attached to each slot, stop the broken preview and let only the travel desk try the repaired feature.',
  primer: {
    title: 'Control the deployed version and the visible feature',
    text: 'An App Service deployment slot has its own hostname. A swap moves the staged version into production. Mark an app setting as a deployment slot setting to keep its final value tied to the slot. A feature flag can then control who sees code that is already deployed.',
    example: `Before swap    staging v9   production v8
During preview staging v9 tries target settings
After swap     staging v8   production v9`,
    why: 'Preview pauses before public traffic changes. Canceling a preview restores staging settings. After a completed swap, the old version can be swapped back if it still works with shared data.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Storage report',
      caption: 'Image processing service',
      body: `Source images         12,400
Thumbnail queue       empty
Last catalog import   succeeded
Shared schema         unchanged`,
    },
    {
      id: 'b',
      label: 'Operator console',
      caption: 'Latest staging check, site authentication disabled on both slots',
      body: `Operation    swap with preview
Source       staging, v9
Target       production, v8
State        paused before routing change
Read-only thumbnail probe    HTTP 500

az webapp deployment slot swap -g trips -n journal \\
  --slot staging --target-slot production --action ?`,
    },
    {
      id: 'c',
      label: 'Settings review',
      caption: 'Required state between deployments',
      body: `Setting          PHOTO_CATALOG
Production       alpine-live
Staging          alpine-sample
After each swap  values must stay with their slots
During preview   testing target values is expected`,
    },
    {
      id: 'd',
      label: 'Pilot list',
      caption: 'Azure App Configuration, after v9 is repaired and live',
      body: `Flag         PostcardEditor
Evaluation   server supplies signed-in user and groups
TravelDesk   every member must see the editor
Other users  keep the editor hidden
Flag state   enabled with targeting filter
No individual overrides or exclusions`,
    },
  ],
  steps: [
    {
      prompt: 'How should PHOTO_CATALOG be configured for future completed swaps?',
      choices: [
        { label: 'Leave it as an ordinary app setting on both slots.', feedback: 'Ordinary swappable app settings can follow the application. Production could end up reading the sample catalog.' },
        { label: 'Use a deployment slot setting for each catalog.', feedback: 'The final value stays associated with each slot. A preview can still temporarily apply production settings to staging.' },
        { label: 'Package a different catalog name in each build.', feedback: 'That name travels with the code. A staged package would carry its sample choice into production.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'The settings review distinguishes the required final values from the temporary use of target settings in a preview.',
      hint: 'Decide whether the value belongs to a version of the code or to the environment.',
      outcome: 'Completed swaps preserve both intended catalog names. The thumbnail check still needs a decision.',
    },
    {
      prompt: 'Which CLI action abandons the current attempt and restores staging without changing public routing?',
      choices: [
        { label: '--action swap', feedback: 'This completes the pending operation and puts the build with the failed probe into production.' },
        { label: '--action reset', feedback: 'Reset cancels a pending preview and reapplies the source configuration while production keeps serving v8.' },
        { label: '--action preview', feedback: 'Preview initiates the first phase. The operation has already reached its pause point and needs cancellation.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The console shows a failed probe while the operation is paused. Production still serves v8, so there is no completed swap to reverse.',
      hint: 'Check the operation state before choosing between canceling and reversing a release.',
      outcome: 'Production stays on v8. The team fixes thumbnail parsing, passes the read-only preview and completes the next swap.',
    },
    {
      prompt: 'With the repaired code live, which targeting percentages give the editor to the intended audience?',
      choices: [
        { label: 'TravelDesk 100%, default 0%', feedback: 'Every member of the named group qualifies. The zero default keeps everyone else out of the pilot.' },
        { label: 'TravelDesk 0%, default 100%', feedback: 'The default admits users outside the desk. A zero group percentage is also different from an explicit exclusion.' },
        { label: 'TravelDesk 100%, default 10%', feedback: 'The entire group qualifies, but so can a share of the general audience. That widens the pilot.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'The pilot list supplies the group, the rule for everyone outside it and the absence of individual overrides.',
      hint: 'Test your filter with one desk employee and one ordinary traveler.',
      outcome: 'Desk staff can try the editor. Other travelers keep the existing journal on the same production build.',
    },
  ],
  recall: {
    prompt: 'Explain how you can preview the live catalog, avoid a bad deployment and expose a feature to just one team.',
    model: 'Keep the catalog setting tied to each slot. A preview tries the production settings in staging before routing changes. Reset a failed preview. Once a fixed build is live, target all TravelDesk members with a zero default.',
    points: ['Explain how slot settings behave during preview and after swap.', 'Cancel the pending preview with reset.', 'Separate deployment from rollout to the pilot audience.'],
  },
  transfer: {
    prompt: 'The same probe fails after the swap has completed. Which action restores the previous executable version?',
    exhibit: `Production v9     broken
Staging v8        still healthy
Pending preview   none
Shared data       compatible with v8
Restore the whole app version.`,
    choices: [
      { label: 'Reset the last preview with --action reset.', feedback: 'Reset needs a pending preview. This operation already changed routing.' },
      { label: 'Disable PostcardEditor in App Configuration.', feedback: 'That can hide one feature after refresh. The rest of the site would still be serving v9.' },
      { label: 'Swap staging into production again.', feedback: 'Staging now holds v8. Swapping it back restores that version. Shared data changes would require their own recovery plan.' },
    ],
    correct: 2,
  },
  rule: 'Reset a pending preview, swap back a completed deployment when compatible and use a targeting filter for audience control.',
  sources: [
    { label: 'App Service deployment slots and preview', url: 'https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots' },
    { label: 'App Configuration targeting filters', url: 'https://learn.microsoft.com/en-us/azure/azure-app-configuration/howto-targetingfilter' },
    { label: 'Manage feature flags independently of releases', url: 'https://learn.microsoft.com/en-us/azure/azure-app-configuration/manage-feature-flags' },
  ],
}
