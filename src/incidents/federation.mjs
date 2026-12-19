export const federation = {
  id: '4.2',
  title: 'The voucher job lost its login',
  brief: 'A new GitHub repository runs the partner voucher export. The team retired the Azure login secret, but the first production job cannot sign in. The partner still requires a separate API key held in Azure Key Vault.',
  stakes: 'Restore short-lived Azure access for the protected job. Keep the partner key out of source code, logs and process arguments.',
  primer: {
    title: 'Follow the login in three steps',
    text: 'OpenID Connect (OIDC) lets GitHub issue a token describing a workflow job. Microsoft Entra checks its issuer, audience and subject against a federated credential. The resulting Azure identity then needs an appropriate role on the target resource.',
    example: `iss   who issued the token
aud   who should accept it
sub   which workload it describes`,
    why: 'Permission to request a token does not allow access to a vault. Compare the actual subject, including any numeric IDs, with the trusted value. An environment can replace the branch in that subject.',
  },
  evidence: [
    {
      id: 'a',
      label: 'First attempt',
      caption: 'Production job with its complete permission block',
      body: `jobs:
  export:
    environment: Prod
    permissions:
      contents: read

Checkout             succeeded
Request OIDC token   permission missing
Entra exchange       never attempted`,
    },
    {
      id: 'b',
      label: 'Vault trace',
      caption: 'Independent test as the deployment principal, RBAC vault dedicated to this partner',
      body: `Azure login       succeeded
List metadata     allowed
Get secret value  403 Forbidden
Existing role     Key Vault Reader
Required          read partner API key
Forbidden         create, rotate or delete secrets`,
    },
    {
      id: 'c',
      label: 'Partner status',
      caption: 'Business checks from the voucher desk',
      body: `Endpoint         available
Batch format     current
API key expiry   next quarter
Pending batches  3`,
    },
    {
      id: 'd',
      label: 'Trust comparison',
      caption: 'Selected claims only, from an approved production replay with token issuance enabled',
      body: `iss  https://token.actions.githubusercontent.com  MATCH
aud  api://AzureADTokenExchange                 MATCH
sub  repo:switchyard@72/vouchers@408:environment:Prod
Entra federated credential
sub  repo:switchyard/vouchers:ref:refs/heads/main

Protected environment Prod permits main only.
Use a standard exact-match federated credential.`,
    },
  ],
  steps: [
    {
      prompt: 'Which one permission should be added to the export job so its login action can request an OIDC token?',
      choices: [
        { label: 'id-token: write', feedback: 'This lets the job request the short-lived identity token. Azure still evaluates trust and resource permissions separately.' },
        { label: 'contents: write', feedback: 'This allows repository content changes. It adds no right to request an OIDC token.' },
        { label: 'deployments: write', feedback: 'This manages GitHub deployment records. It cannot authorize issuance of the identity token.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'Checkout succeeds and the attempt stops before Entra is contacted. The complete job permissions include only contents: read.',
      hint: 'Locate the first system that denied a request. No Azure service has evaluated this job yet.',
      outcome: 'The job can now request an OIDC token. The next failure happens during the exchange with Entra.',
    },
    {
      prompt: 'Which trusted subject should replace the old one for this repository and its protected job?',
      choices: [
        { label: 'repo:switchyard@72/vouchers@408:ref:refs/heads/main', feedback: 'The IDs are correct. A job using the named environment presents the environment subject here, even on main.' },
        { label: 'repo:switchyard/vouchers:environment:Prod', feedback: 'This is a possible legacy format. It omits the immutable owner and repository IDs present in this job’s claim.' },
        { label: 'repo:switchyard@72/vouchers@408:environment:Prod', feedback: 'The subject matches the issuer’s actual claim, including the IDs and environment name. The environment rule still controls eligible branches.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'The comparison marks issuer and audience as matches. The presented subject contains both numeric IDs and the Prod environment.',
      hint: 'Compare the entire sub string. Do not construct it from the branch name alone.',
      outcome: 'The identity exchange succeeds without restoring an Azure client secret. The export can now contact the partner vault.',
    },
    {
      prompt: 'Which replacement role permits reading the API key without granting secret management?',
      choices: [
        { label: 'Key Vault Secrets User', feedback: 'In an Azure RBAC vault this role reads secret values. The dedicated vault limits the set of secrets the job can reach.' },
        { label: 'Key Vault Reader', feedback: 'Reader sees metadata such as names and attributes. It cannot retrieve the contents, as the trace demonstrates.' },
        { label: 'Key Vault Secrets Officer', feedback: 'The officer role can manage secret contents, including updates and deletion. The job only consumes the partner key.' },
      ],
      correct: 0,
      evidence: 'b',
      clue: 'The vault trace records a successful login and metadata access but a denied value read. The policy also rules out mutation rights.',
      hint: 'Decide whether the caller needs metadata, a value or the ability to manage values.',
      outcome: 'The job reads the current partner key at runtime and exports the queued vouchers with no stored Azure login secret.',
    },
  ],
  recall: {
    prompt: 'Walk a new teammate through the three permission failures, in order, without showing them either token or the partner key.',
    model: 'Grant id-token: write on the export job. Match the actual issuer, audience and Prod subject, including the IDs, in Entra. Then give the resulting identity Key Vault Secrets User on the partner vault so it can read the key.',
    points: ['Separate GitHub token issuance from Azure access.', 'Use the actual protected job subject in the trust relationship.', 'Distinguish vault metadata from secret contents.'],
  },
  transfer: {
    prompt: 'The exporter now runs as a separate process. Which handoff keeps the runtime secret out of both the process list and the logs?',
    exhibit: `Partner CLI accepts --key VALUE or --key-stdin.
The retrieved value is not a stored GitHub secret.
Command tracing is off. Do not persist a file.`,
    choices: [
      { label: 'Mask the value and pass it with --key VALUE.', feedback: 'Log masking cannot remove a secret from the child process arguments, which may be visible to process inspection.' },
      { label: 'Register a mask, then send it over standard input.', feedback: 'Mask the runtime value before other output and use --key-stdin without printing the secret. No argument or persistent file needs to contain it.' },
      { label: 'Print the value for verification, then register a mask.', feedback: 'Masking later does not redact earlier log lines. The value should never be printed for verification.' },
    ],
    correct: 1,
  },
  rule: 'Troubleshoot token issuance, exact federated trust and resource authorization separately, and keep retrieved secrets out of logs and arguments.',
  sources: [
    { label: 'Configure GitHub OIDC in Azure', url: 'https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure' },
    { label: 'OIDC subject formats and immutable IDs', url: 'https://docs.github.com/en/actions/reference/security/oidc' },
    { label: 'Microsoft Entra federated credentials', url: 'https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation-create-trust' },
    { label: 'Key Vault data roles', url: 'https://learn.microsoft.com/en-us/azure/key-vault/general/rbac-guide' },
    { label: 'Masking values and passing secrets', url: 'https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets' },
  ],
}
