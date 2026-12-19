export const infrastructure = {
  id: '3.7',
  title: 'A rehearsal aimed at the live box office',
  brief: 'A pop-up ticket office needs a training environment for every class. A reviewer spots a live resource in the proposed rehearsal changes. Trainers also report that the receipt simulator changes settings overnight.',
  stakes: 'Keep rehearsals isolated, make approved classrooms available on demand and detect changes inside their virtual machines.',
  primer: {
    title: 'Choose the layer that needs control',
    text: 'Infrastructure as code describes resources in files you can review. A what-if operation compares that proposal with a target in Azure. A catalog can offer approved environments to developers. Machine Configuration checks settings inside a running machine.',
    example: `Template     one virtual machine
What-if      Create vm-practice
Guest check  receipt simulator uses the training profile`,
    why: 'Previewing an Azure resource change tells you what a deployment could do. A later change inside the operating system needs its own check.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Classroom request',
      caption: 'Requirements from the platform owner',
      body: `Requester     training developers
Each class    independent group of Azure resources
Inputs        approved Git catalog and project
Environment   Training type, fixed subscription
Access        create a classroom on demand
Constraint    no subscription-wide deployment role`,
    },
    {
      id: 'b',
      label: 'Template checks',
      caption: 'Validation job for the classroom template',
      body: `az bicep build --file classroom.bicep
Compiler errors    0
Lint warnings      0
Generated file     classroom.json`,
    },
    {
      id: 'c',
      label: 'Guest policy',
      caption: 'Preconfigured simulator VMs, Machine Configuration prerequisites met',
      body: `Desired setting    profile=training
At handoff         already configured
After handoff      detect drift and report it
First two weeks    no writes, even on assignment
Owner              trainer investigates each change`,
    },
    {
      id: 'd',
      label: 'Review output',
      caption: 'The ticket authorizes changes in rg-class-12 only',
      body: `az deployment group what-if -g rg-boxoffice-live \\
  --template-file classroom.bicep

~ Microsoft.Compute/virtualMachines/counter
  ~ tags.mode: "live" => "practice"

Exit code 0
No deployment command issued`,
    },
  ],
  steps: [
    {
      prompt: 'What should the reviewer do before allowing a deployment?',
      choices: [
        { label: 'Fix the resource group and review a new what-if.', feedback: 'The preview models a live change outside the ticket. Correct the scope and examine the prediction for the authorized group.' },
        { label: 'Revert the live tag, then preview the same group.', feedback: 'No deployment ran. The proposed tag is a prediction, and a manual write would touch the wrong group.' },
        { label: 'Approve the template because the preview exited 0.', feedback: 'Exit 0 confirms the operation succeeded. It says nothing about whether the target and proposed changes were approved.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'The command uses rg-boxoffice-live, while the ticket names rg-class-12. Its verb is what-if and no deployment followed it.',
      hint: 'Compare the command’s target with the ticket before interpreting its exit code.',
      outcome: 'The corrected preview targets the classroom. The live box office needs no rollback.',
    },
    {
      prompt: 'Which service design meets the request for self-service classrooms with centrally controlled deployment choices?',
      choices: [
        { label: 'Create a separate Azure Pipelines environment for each class.', feedback: 'A pipeline environment can record deployments and carry checks. By itself it provides no catalog of infrastructure that a requester can provision.' },
        { label: 'Give each trainer a Bicep file and Contributor on the subscription.', feedback: 'The file is reusable, but that role grants much broader deployment access than the platform owner permits.' },
        { label: 'Offer a catalog definition in Azure Deployment Environments.', feedback: 'A project and environment type can connect an approved definition to the chosen subscription and permissions for on-demand creation.' },
      ],
      correct: 2,
      evidence: 'a',
      clue: 'Each requester needs a whole resource group from approved definitions. The platform team must control the target subscription.',
      hint: 'Find the choice that provides both an infrastructure catalog and a project permission model.',
      outcome: 'A developer can request a class without editing a target group by hand or acquiring broad subscription rights.',
    },
    {
      prompt: 'Which Machine Configuration assignment mode matches the first two weeks of the simulator policy?',
      choices: [
        { label: 'ApplyAndMonitor', feedback: 'This can apply the desired configuration once before monitoring. The observation period allows no initial write.' },
        { label: 'ApplyAndAutoCorrect', feedback: 'This can change the setting initially and correct later drift. Both are outside the observation policy.' },
        { label: 'Audit', feedback: 'Audit compares the observed guest setting with the desired value and reports differences without changing the machine.' },
      ],
      correct: 2,
      evidence: 'c',
      clue: 'The handoff profile is already set. Trainers need an account of later drift and forbid writes even when the assignment begins.',
      hint: 'Distinguish no writes from a one-time application followed by monitoring.',
      outcome: 'A profile change appears in the compliance report for the trainer to investigate. The guest setting is left untouched.',
    },
  ],
  recall: {
    prompt: 'Explain which tool catches a wrong Azure target, which one offers a classroom and which one checks the running simulator.',
    model: 'Review a fresh what-if against the authorized group. Let developers use a catalog definition in Azure Deployment Environments. Audit the simulator profile inside the VM with Machine Configuration during the observation period.',
    points: ['Treat what-if as a prediction for a particular scope.', 'Connect a catalog and project to self-service creation.', 'Choose guest Audit when all writes are forbidden.'],
  },
  transfer: {
    prompt: 'After the observation period, only the guest policy changes. Which assignment mode now fits?',
    exhibit: `Apply the training profile at provisioning.
Report any later edit.
Wait for a trainer before correcting drift.`,
    choices: [
      { label: 'ApplyAndAutoCorrect', feedback: 'The guest agent could reverse a later edit on its next evaluation without waiting for a trainer.' },
      { label: 'ApplyAndMonitor', feedback: 'This mode applies the profile once and then reports later deviations until remediation is requested.' },
      { label: 'Audit', feedback: 'Audit would observe later changes but would never apply the initial profile.' },
    ],
    correct: 1,
  },
  rule: 'Preview the actual deployment scope, provision approved environments from a catalog and choose guest enforcement according to who may make changes.',
  sources: [
    { label: 'Bicep what-if and its limits', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-what-if' },
    { label: 'Azure Deployment Environments', url: 'https://learn.microsoft.com/en-us/azure/deployment-environments/overview-what-is-azure-deployment-environments' },
    { label: 'Machine Configuration enforcement modes', url: 'https://learn.microsoft.com/en-us/azure/governance/machine-configuration/concepts/remediation-options' },
    { label: 'Azure Pipelines environments', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/environments?view=azure-devops' },
  ],
}
