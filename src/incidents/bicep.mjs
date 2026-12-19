export const bicep = {
  id: '3.9',
  title: 'The gallery with no mountains',
  brief: 'A new station gallery shows empty frames. Its Bicep deployment looked for a shared photo account in the wrong resource group. The team also hard-coded a thumbnail URL that changes on every new installation.',
  stakes: 'Read an account owned by another team, pass the deployed thumbnail endpoint to the gallery and reject unsupported display modes early.',
  primer: {
    title: 'Read Bicep names as references',
    text: 'A symbolic name is how other declarations refer to a resource or module. The existing keyword looks up a resource without deploying it. A module is a reusable deployment file that can return named outputs to its caller.',
    example: `module pictures './images.bicep' = {
  name: 'image-service'
}
output endpoint string = pictures.outputs.url`,
    why: 'Use the symbol pictures to read the returned url. When a later module consumes that output, Bicep infers an ordering dependency. A typed parameter can also restrict the values a caller supplies.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Display manifest',
      caption: 'Installation rules for every station',
      body: `param layout string

Supported   'wall', 'desk'
Rejected    'wide', 'cube', any other value
Required    reject invalid input before provisioning
Observed    'wide' passed a length check`,
    },
    {
      id: 'b',
      label: 'Ownership file',
      caption: 'Both groups are in the same subscription and the deployment identity can read the account',
      body: `Current scope  rg-station
Owner scope    rg-photo
Resource       alpineslides
Contract       read blob endpoint, never redeploy account

resource photos 'Microsoft.Storage/storageAccounts@2025-06-01' existing = {
  name: 'alpineslides'
  // scope goes here
}`,
    },
    {
      id: 'c',
      label: 'Module interface',
      caption: 'Extracts from three Bicep files',
      body: `// main.bicep
module resize './thumbs.bicep' = {
  name: 'image-worker'
  params: { input: photos.properties.primaryEndpoints.blob }
}

// thumbs.bicep exports its web app hostname
output serviceUrl string = worker.properties.defaultHostName

// gallery.bicep receives
param thumbnailHost string`,
    },
    {
      id: 'd',
      label: 'Photo index',
      caption: 'Content team checks before handoff',
      body: `Source images       360
Missing captions      0
Invalid dimensions    0
Last import         completed`,
    },
  ],
  steps: [
    {
      prompt: 'Which scope line completes the existing declaration so the gallery can read the right account?',
      choices: [
        { label: 'scope: resourceGroup()', feedback: 'With no argument this selects the deployment group. The shared account lives elsewhere.' },
        { label: "scope: resourceGroup('alpineslides')", feedback: 'That argument names a group. The value here is the storage account name, which belongs in the name property.' },
        { label: "scope: resourceGroup('rg-photo')", feedback: 'A single group name selects that group in the current subscription. The existing declaration leaves account deployment with its owner.' },
      ],
      correct: 2,
      evidence: 'b',
      clue: 'The ownership file gives three distinct names. rg-photo is the resource group that contains alpineslides, while rg-station is only the caller’s scope.',
      hint: 'Locate the group that owns the account. Its name differs from both the resource and the calling group.',
      outcome: 'The thumbnail module can read the shared blob endpoint without a second deployment of the storage account.',
    },
    {
      prompt: 'Which value in the gallery module’s params block supplies the actual worker hostname and orders the two deployments?',
      choices: [
        { label: 'thumbnailHost: resize.outputs.serviceUrl', feedback: 'The module symbol and its exported name identify the runtime hostname. Consuming it makes the gallery depend on the thumbnail module.' },
        { label: 'thumbnailHost: resize.name', feedback: 'The deployment name identifies a module deployment. It does not contain the hostname returned by the worker.' },
        { label: "thumbnailHost: 'resize.outputs.serviceUrl'", feedback: 'Quotes make this literal text. The gallery would receive the expression’s spelling and gain no dependency from it.' },
      ],
      correct: 0,
      evidence: 'c',
      clue: 'The interface names resize in the caller, serviceUrl in the producer and thumbnailHost in the consumer. The deployment name image-worker plays a different role.',
      hint: 'Map caller symbol, exported value and receiving parameter before reading the choices.',
      outcome: 'The gallery waits for the thumbnail service and uses the hostname that installation actually returned.',
    },
    {
      prompt: 'Which decorator above param layout string rejects every unsupported mode while allowing both valid ones?',
      choices: [
        { label: "@allowed(['wall', 'desk'])", feedback: 'An explicit list limits the parameter to the two supported values before resources are provisioned.' },
        { label: '@maxLength(4)', feedback: 'The unsupported value wide also has four characters. A maximum length cannot validate the vocabulary.' },
        { label: "@description('wall or desk')", feedback: 'A description helps people supply a value but does not restrict what a caller can pass.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'The display manifest requires an exact list and names a four-letter value that slipped through the earlier validation.',
      hint: 'Try the value cube against each proposed rule.',
      outcome: 'An invalid layout stops before provisioning. The first valid wall installation shows the shared mountain photos.',
    },
  ],
  recall: {
    prompt: 'Explain how you can use the shared account and a freshly deployed worker in one template without hard-coded endpoints.',
    model: 'Declare the account existing at resourceGroup(\'rg-photo\'). Pass its endpoint to the worker. Use resize.outputs.serviceUrl as the gallery input so the deployment order follows the reference. Restrict layout with @allowed.',
    points: ['Select the owner scope and keep existing.', 'Connect a module output to the receiving parameter.', 'Use a value set for exact input validation.'],
  },
  transfer: {
    prompt: 'The account moves to a different subscription in the same tenant. The identity still has read access. Which scope should the existing declaration use now?',
    exhibit: `param photoSubscription string
// This parameter holds the other subscription ID.
// Group remains rg-photo. Account remains alpineslides.`,
    choices: [
      { label: "resourceGroup('rg-photo', photoSubscription)", feedback: 'The two-argument overload takes the subscription ID first. This reverses the two identifiers.' },
      { label: "resourceGroup('rg-photo')", feedback: 'The one-argument form still uses the caller’s subscription, so it cannot locate the moved account.' },
      { label: "resourceGroup(photoSubscription, 'rg-photo')", feedback: 'This selects the named resource group in the specified subscription. The account name stays in the existing declaration.' },
    ],
    correct: 2,
  },
  rule: 'Reference shared resources at their real scope, pass module outputs as expressions and constrain unsupported inputs before deployment.',
  sources: [
    { label: 'Reference an existing resource', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/existing-resource' },
    { label: 'Bicep scope functions', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/bicep-functions-scope' },
    { label: 'Bicep module outputs', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/modules' },
    { label: 'Implicit dependencies', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/resource-dependencies' },
    { label: 'Parameters and allowed values', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/parameters' },
  ],
}
