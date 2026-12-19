export const identity = {
  id: '4.1',
  title: 'The silent audio guide',
  brief: 'The mountain audio guide goes silent whenever the team replaces its two Azure virtual machines (VMs). An external translator also needs to organize reported pronunciation mistakes in the private GitHub repository.',
  stakes: 'Restore reliable access to the recordings. Keep both workers read-only and give the translator only the repository permissions the role needs.',
  primer: {
    title: 'Name the actor, action and boundary',
    text: 'Authentication establishes who is calling. Authorization determines what that identity may do. An Azure managed identity avoids an application password. A system-assigned identity belongs to one resource. A user-assigned identity has a separate lifecycle and can be shared.',
    example: `Actor      audio worker
Operation  read blobs
Boundary   the narration container`,
    why: 'Azure roles grant operations within a scope. Reading resource settings and reading the files inside a container are different operations. GitHub grants repository roles separately.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Translator request',
      caption: 'Private repository switchyard/narration, external collaborator permitted',
      body: `Person       Lea, independent translator
Needs        assign and close issues opened by others
Restriction  no code pushes or settings changes
Scope        narration repository only
Role policy  use the lowest built-in repository role`,
    },
    {
      id: 'b',
      label: 'Worker lifecycle',
      caption: 'Two Azure VMs in one trust boundary',
      body: `Monday     worker-1 and worker-2 created
Friday     both deleted
Next week  two new VMs replace them

Keep one approved principal across both VMs and weeks.
No stored application secrets or weekly role changes.`,
    },
    {
      id: 'c',
      label: 'Catalog sample',
      caption: 'Local audio verification before upload',
      body: `Clip             viaduct-fr.ogg
Duration         41 seconds
Peak level       normal
Playback check   passed`,
    },
    {
      id: 'd',
      label: 'Storage request',
      caption: 'Worker using Microsoft Entra authentication directly through the SDK',
      body: `Access token      acquired
Azure role        Reader on storage account
Container         narration
List and read     403 AuthorizationPermissionMismatch
Required          list and read audio only
Other containers  private contracts and draft invoices`,
    },
  ],
  steps: [
    {
      prompt: 'Which identity arrangement survives the replacement schedule and keeps one approved principal?',
      choices: [
        { label: 'Enable a system-assigned identity on each replacement.', feedback: 'Each VM gets its own principal tied to that resource. Replacement creates a new identity and the old approval no longer applies.' },
        { label: 'Give each VM a separate user-assigned identity.', feedback: 'Both identities could survive replacement, but the owner has approved only one shared principal for these peers.' },
        { label: 'Attach one user-assigned identity to both VMs.', feedback: 'The identity exists separately from the VMs. The replacement process can attach the same principal to each new machine.' },
      ],
      correct: 2,
      evidence: 'b',
      clue: 'Both machines are disposable, share a trust boundary and must retain one approved principal across replacements.',
      hint: 'Compare the lifetime of the approval with the lifetime of one worker.',
      outcome: 'The new workers get tokens as the same principal. Playback still returns a permission error.',
    },
    {
      prompt: 'Which replacement role assignment gives the worker exactly the required data access?',
      choices: [
        { label: 'Storage Blob Data Reader on the storage account', feedback: 'The role grants data reads, but an account-level assignment would also include contracts and draft invoices.' },
        { label: 'Storage Blob Data Reader on the narration container', feedback: 'The data-plane role permits listing and reading the target blobs. Container scope keeps unrelated data out of reach.' },
        { label: 'Storage Blob Data Contributor on the narration container', feedback: 'This selects the right container but also grants writes and deletes, which the playback worker does not need.' },
      ],
      correct: 1,
      evidence: 'd',
      clue: 'The worker already has a token. Reader on the storage resource does not grant blob content access, and only one container is in scope.',
      hint: 'Test each answer against two questions. Can it write? Can it read another container?',
      outcome: 'Once the assignment takes effect, both workers can list and play clips. They cannot modify the recordings.',
    },
    {
      prompt: 'Which GitHub invitation lets Lea manage the reported issues within the stated limits?',
      choices: [
        { label: 'Outside collaborator with Read on narration', feedback: 'Read permits viewing and participating, but cannot assign and close all issues created by other people.' },
        { label: 'Outside collaborator with Triage on narration', feedback: 'Triage supports issue management across the repository without granting code push access or organization membership.' },
        { label: 'Outside collaborator with Write on narration', feedback: 'Write includes issue management but also allows pushing code to writable branches.' },
      ],
      correct: 1,
      evidence: 'a',
      clue: 'Lea must manage other people’s issues in one private repository. She has no reason to change source code or administer settings.',
      hint: 'Separate participation in a discussion from managing other people’s issues.',
      outcome: 'Lea can route pronunciation reports to the right speakers without access to change the guide’s code.',
    },
  ],
  recall: {
    prompt: 'Explain why the machines and the translator need different forms of access, even though both work on narration.',
    model: 'The two replaceable VMs reuse a user-assigned identity. Give it Storage Blob Data Reader only on narration. Lea is a human managing issues, so invite her to that repository as an outside collaborator with Triage.',
    points: ['Connect shared identity lifetime to VM replacement.', 'Name the blob data role and the container scope.', 'Choose issue management without code writes.'],
  },
  transfer: {
    prompt: 'The architecture changes to one disposable worker per partner. Which identity design now meets the lifecycle requirement?',
    exhibit: `Each worker needs a unique principal.
Delete the identity automatically with the VM.
No reuse across workers or replacements.
A deployment step grants the data role on creation.`,
    choices: [
      { label: 'Use a system-assigned identity per VM.', feedback: 'The principal belongs to its VM and Azure removes it with that resource. Each replacement gets its own identity.' },
      { label: 'Reuse a user-assigned identity per partner.', feedback: 'A standing partner identity would outlive the worker and could be reused by its replacement.' },
      { label: 'Create a separate user-assigned identity per VM.', feedback: 'This separates the workers but leaves independent identity resources to clean up when a VM goes away.' },
    ],
    correct: 0,
  },
  rule: 'Match identity lifetime to the workload, then grant the smallest role at the narrowest scope that supports the required action.',
  sources: [
    { label: 'Azure managed identity lifecycles', url: 'https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview' },
    { label: 'Azure roles for blob data', url: 'https://learn.microsoft.com/en-us/azure/storage/blobs/assign-azure-role-data-access' },
    { label: 'Storage data permissions', url: 'https://learn.microsoft.com/en-us/azure/role-based-access-control/built-in-roles/storage' },
    { label: 'GitHub repository roles', url: 'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization' },
  ],
}
