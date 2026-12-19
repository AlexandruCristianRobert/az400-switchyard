export default [
  [
    "cp-one-app", "4.1", "Identity lifecycle", "investigate/4.1",
    "Compare the app’s replacement schedule with the lifetime required for the identity.", ["cp-redeploy","cp-identity-reuse","cp-identity-pairs"],
    "A worker and its identity should disappear together when the worker is deleted. No other workload needs that principal. Which managed identity fits?",
    "Use a system-assigned identity. Its lifecycle is tied to that resource, while a user-assigned identity exists independently."
  ],
  [
    "cp-redeploy", "4.1", "Keeping a principal across replacements", "brief/4.1-01",
    "Separate identity ownership from the compute instance that currently uses it.", ["cp-one-app","cp-identity-reuse","cp-identity-pairs"],
    "An app is deleted and recreated with the same resource name. How does that change its system-assigned principal, and which identity type could preserve a principal across replacement?",
    "A recreated resource gets a new system-assigned identity. A separately managed user-assigned identity can retain the principal across replacements."
  ],
  [
    "cp-authorize", "4.1", "Reading blob data", "investigate/4.1",
    "Verify sign-in first, then identify the data operation and narrowest target scope.", ["cp-storage-scope","cp-vault-plane","cp-trust-split"],
    "An app can authenticate and read the storage account’s settings, but it must read blobs from only one container. Which permission is still relevant?",
    "Grant the application identity a blob data-reading role such as Storage Blob Data Reader at that container’s scope."
  ],
  [
    "cp-identity-pairs", "4.1", "Workload identity choices", "brief/4.1-01",
    "Identify where the workload runs and whether it needs to keep its identity after a host replacement.", ["cp-one-app","cp-redeploy","cp-exchange"],
    "A hosted GitHub workflow deploys a short-lived Azure worker. How can the two authenticate without sharing a stored client secret?",
    "Use federated trust for the deployment workflow and a managed identity for the worker’s runtime access, with separate grants for each."
  ],
  [
    "cp-connection", "4.1", "Service connection boundaries", "guide/4.1/3",
    "Name which pipeline may use the connection and what its Azure identity may change.", ["cp-service-auth","cp-trust-split"],
    "A federated Azure DevOps service connection can deploy to a resource group. What else determines which pipelines may use that connection?",
    "Restrict the connection’s pipeline permissions to approved consumers. The Azure role controls what the authenticated principal can do at the target."
  ],
  [
    "cp-triage", "4.1", "Issue management without code writes", "brief/4.1-07",
    "Translate the work into specific repository operations before choosing an access level.", [],
    "A volunteer with Triage must now push documentation commits to ordinary unprotected branches in the same repository. Which built-in role adds that ability?",
    "Write permits pushing to assigned repositories. Triage covers issue and PR management without granting code write access."
  ],
  [
    "cp-contract", "4.1", "Repository-only collaboration", "brief/4.1-07",
    "Bound access to the named repository and remove the grant when the assignment ends.", [],
    "A reviewer has outside collaborator access to one private repository. A second private repository is now required. What should the owner grant?",
    "If policy permits, grant the minimum role on the second repository too. The first grant does not cover every private repository in the organization."
  ],
  [
    "cp-token", "4.1", "Repository-scoped automation", "lab/gh-token",
    "Compare each GitHub Actions job’s effective permissions with the operations it performs.", ["cp-token-narrow","cp-packages-scope"],
    "A workflow needs read access only to its own repository contents. Which credential and scope meet that need?",
    "Use the job’s built-in `GITHUB_TOKEN` with `contents: read`. Grant only the permissions the job needs."
  ],
  [
    "cp-installation", "4.1", "GitHub App installation scope", "review/peer/peer-4.1-b",
    "Identify the installation that owns access and the lifetime of the token a background job uses.", ["cp-github-app"],
    "An employee who configured an organization’s GitHub App installation leaves. Which access model avoids tying the ongoing automation to that person’s personal token?",
    "Use installation access governed by the GitHub App’s permissions and selected repositories. Renew short-lived installation tokens as needed."
  ],
  [
    "cp-service-auth", "4.1", "Pipeline authorization", "guide/4.1/3",
    "Determine whether the resource owner allowed the pipeline to use the service connection before evaluating Azure access.", ["cp-connection","cp-trust-split"],
    "Azure DevOps blocks a run before the service connection can be used. Which access layer should the team check first?",
    "Check the pipeline’s permission to use that service connection first. Azure roles control later operations against Azure."
  ],
  [
    "cp-vault-plane", "4.1", "Key Vault data access", "brief/4.2-03",
    "Distinguish reading vault metadata from reading the value of an actual secret.", ["cp-authorize","cp-trust-split"],
    "An app uses a Key Vault with Azure RBAC and needs secret values without creating or changing them. Which role goes beyond Reader just enough?",
    "Key Vault Secrets User is designed to read secret contents. Key Vault Reader provides only metadata access."
  ],
  [
    "cp-storage-scope", "4.1", "Narrowing blob access", "investigate/4.1",
    "Match the data-reading role to the smallest container that holds the requested reports.", ["cp-authorize","cp-identity-reuse","cp-vault-plane"],
    "A service needs read access to a single container. The same account has four unrelated containers. Why avoid assigning its blob reader role at account scope?",
    "Account scope would extend access to the other containers. Grant the relevant data role on the single required container."
  ],
  [
    "cp-identity-reuse", "4.1", "Sharing a managed identity", "brief/4.1-01",
    "Identify which resources are allowed to share the same effective access before attaching a principal.", ["cp-one-app","cp-redeploy","cp-identity-pairs"],
    "Three trusted workers can read reports through the same user-assigned identity. A fourth must never read them. Which identity should the fourth worker use?",
    "Use a separate identity with appropriate permissions. Sharing the existing report-reader identity would give the fourth worker a path to the same data."
  ],
  [
    "cp-token-narrow", "4.1", "Explicit token permissions", "lab/gh-token",
    "List every action the job performs, including checkout, and remove unnecessary token scopes.", ["cp-token","cp-packages-scope"],
    "A publishing job in a private repository uses its built-in token for checkout and upload. It grants only `packages: write`. What permission may checkout still need?",
    "Grant `contents: read` for checkout. When permissions are listed explicitly, omitted scopes become `none`. Code write access is unnecessary for this job."
  ],
  [
    "cp-entitlement", "4.1", "Azure Repos service access", "review/peer/peer-4.1-a",
    "Check service entitlement separately from permissions on the individual project object.", [],
    "A user has Basic in a private Azure DevOps project but cannot see a particular repository. What else controls visibility?",
    "Basic includes Azure Repos access, but the effective repository permissions must also allow Read."
  ],
  [
    "cp-vault-access", "4.1", "Post-login resource permissions", "compare/identity",
    "Identify the principal that signed in and verify its permitted operations on the target resource group.", ["cp-trust-split","cp-authorize","cp-connection"],
    "A federated login succeeds. The deployment gets an authorization error in only one resource group. What should the operator check before editing the trust relationship?",
    "Verify the signed-in identity, required operations and effective Azure role assignments on the actual target group."
  ],
  [
    "cp-vault-runtime", "4.1", "Deployment versus execution identities", "investigate/4.1",
    "Identify the principal making the runtime call once the deployment pipeline has finished.", ["cp-one-app","cp-authorize","cp-identity-pairs"],
    "A deployment pipeline can create an app. After startup, the app cannot read its own required data. Which principal needs the data grant?",
    "Check the app’s own managed identity and grant the narrow data access needed by that runtime principal."
  ],
  [
    "cp-oidc-permission", "4.2", "OIDC token issuance", "lab/gh-oidc",
    "Identify which token the job needs first and test what `id-token: write` actually permits.", ["cp-exchange","cp-trust-match","cp-trust-split"],
    "A job can obtain a GitHub OIDC token. Does this by itself authorize an Azure deployment?",
    "No. Microsoft Entra must accept the token under a federated trust, then the Azure principal must have the appropriate role at the target."
  ],
  [
    "cp-trust-match", "4.2", "Federated claim matching", "investigate/4.2",
    "Compare the issuer, audience and actual subject emitted by the selected workflow context.", ["cp-exchange","cp-oidc-permission","cp-trust-split"],
    "The repository and branch stay the same, but the workflow switches from a staging environment to production. Which token claim may change?",
    "The subject can identify the environment. Compare the issued subject, issuer and audience with the credential approved for production."
  ],
  [
    "cp-exchange", "4.2", "Federated sign-in sequence", "build/identity",
    "Put identity-token issuance, trust validation and Azure authorization in their correct order.", ["cp-oidc-permission","cp-trust-match","cp-trust-split"],
    "GitHub issues an OIDC token, but Microsoft Entra rejects its subject. At which boundary did the request fail?",
    "The token exchange failed at the federated trust boundary. Check the intended claims before reviewing Azure role assignments."
  ],
  [
    "cp-rotated", "4.2", "Rotating a mapped vault value", "brief/4.2-01",
    "Separate a new version of an existing vault object from a completely new secret name.", ["cp-new-name","cp-variable-snapshot","cp-vault-object"],
    "A linked variable group maps only `FareKey`. Its value rotates and a new secret `FarePin` appears. Can the next run receive the new `FareKey` without seeing `FarePin`?",
    "Yes. The group retrieves the latest value of its selected name. `FarePin` is a new name and needs an explicit mapping."
  ],
  [
    "cp-new-name", "4.2", "Mapping a new secret name", "brief/3.4-07",
    "Identify the exact secret names available through the authorized variable group.", ["cp-rotated","cp-variable-snapshot","cp-vault-object"],
    "`FareKeyNext` appears in the linked group, but the consuming task still reads `FareKey`. What work remains before retiring the old name?",
    "Map the consumer to `FareKeyNext` and verify the authorized run uses it successfully. Retire the older name only after all users migrate."
  ],
  [
    "cp-secure-upload", "4.2", "Protected signing files", "guide/4.2/3",
    "Select protected file storage and restrict the pipeline and job that receive the file.", ["cp-file-boundary","cp-secure-rotation"],
    "A CI job builds an unsigned package while a separate gated job signs it. Which job should download the protected signing file?",
    "Only the authorized signing job needs the file. Pass the unsigned artifact across the boundary and avoid exposing signing material to build steps."
  ],
  [
    "cp-secure-rotation", "4.2", "Replacing a secure file", "guide/4.2/3",
    "Identify every signing job that depends on the Library file and plan the cutover.", ["cp-secure-upload","cp-file-boundary"],
    "An Azure Pipelines Secure File certificate needs a planned renewal. What sequence lets the team verify the replacement when overlap is permitted?",
    "Upload and authorize a new secure file, update consumers and verify the cutover before retiring the old one. Uploaded contents cannot be edited in place."
  ],
  [
    "cp-env-map", "4.2", "Task-scoped secret mapping", "investigate/4.2",
    "Trace the value into the single process that needs it and remove it from visible diagnostics.", ["cp-logging","cp-mask","cp-structured-mask"],
    "One script needs a secret and another only lists build inputs. How should the pipeline make the value available to the first script?",
    "Map it into the consuming task’s environment and avoid printing it. The diagnostic task does not need the sensitive value."
  ],
  [
    "cp-mask", "4.2", "Limits of log masking", "guide/4.2/3",
    "Identify what the script prints before any redaction is applied.", ["cp-structured-mask","cp-logging","cp-env-map"],
    "The team needs diagnostics that identify which operation failed without exposing a stored secret. What should the logger record instead of fragments of the value?",
    "Use a non-sensitive operation or run identifier. Automatic masking may miss partial or transformed secret values."
  ],
  [
    "cp-logging", "4.2", "Safe build diagnostics", "investigate/4.2",
    "Retain operational evidence while excluding credentials and sensitive process state.", ["cp-mask","cp-structured-mask","cp-env-map"],
    "The team wants to correlate a failed deployment with a support incident. Which information can replace a full environment dump?",
    "Use a run ID, a non-sensitive resource identifier and a sanitized error category. Avoid publishing secrets or the full environment."
  ],
  [
    "cp-trust-split", "4.2", "Authorization after federation", "brief/4.2-03",
    "Find the last successful authentication step and inspect the next resource operation that failed.", ["cp-exchange","cp-authorize","cp-vault-plane"],
    "The workflow has an Azure token but gets a data-access denial on one vault. Which evidence should the operator collect next?",
    "Verify which identity signed in and whether its vault access model and role authorize the requested data operation."
  ],
  [
    "cp-vault-object", "4.2", "Supported linked vault objects", "brief/4.2-01",
    "Distinguish a vault secret from key and certificate objects before choosing the consumer’s access method.", ["cp-variable-snapshot","cp-new-name","cp-rotated"],
    "A release needs a configuration secret and a signing operation using a vault key. Which one can the linked variable group handle?",
    "Map the selected secret. The signing step needs a separately authorized key operation. A linked variable group maps secrets only."
  ],
  [
    "cp-variable-snapshot", "4.2", "Mapped names and live values", "brief/3.4-07",
    "List the group’s selected names separately from the live secret versions at the next run.", ["cp-rotated","cp-new-name","cp-vault-object"],
    "The group maps A and B. Both values rotate and C is newly created in the vault. What can an unchanged authorized group expose on the next successful retrieval?",
    "The latest values for A and B. C is a new name and needs an explicit mapping before this group exposes it."
  ],
  [
    "cp-file-boundary", "4.2", "Secure file approvals", "lab/approval",
    "Identify the resource owner and the check that should remain in force when contributors edit YAML.", ["cp-secure-upload","cp-enforce-check","cp-secure-rotation"],
    "A pipeline is listed as an authorized consumer of a protected file, but the officer has not approved this run. What still blocks file use?",
    "Pipeline permissions determine potential consumers. The resource’s approval check is an additional condition for use."
  ],
  [
    "cp-structured-mask", "4.2", "Secrets in structured text", "guide/4.2/3",
    "Inspect individual fields and decide which values diagnostics should omit entirely.", ["cp-mask","cp-logging","cp-env-map"],
    "An application stores several sensitive fields as one composite secret. Can the logger rely on masking to protect a separately printed field?",
    "No. Keep sensitive values separate where possible and omit them from logs. Redaction of the complete value does not guarantee protection of individual fields."
  ],
  [
    "cp-vault-pair", "4.2", "Federation and target scope", "build/identity",
    "Connect the issuer, trust decision and target operation without relying on a long-lived application secret.", ["cp-exchange","cp-oidc-permission","cp-trust-split"],
    "A workflow’s federated credential now matches correctly but the Azure identity has no role on the destination. Which part can succeed and which can still fail?",
    "Authentication can succeed through token exchange. The actual deployment can still fail because it needs authorization at the target scope."
  ],
  [
    "cp-vault-yaml", "4.2", "GitHub OIDC job permissions", "lab/gh-oidc",
    "Identify which job requests the identity token and distinguish that permission from GitHub deployment-record access.", ["cp-oidc-permission","cp-token-narrow","cp-exchange"],
    "A deployment job grants only `deployments: write` and `contents: read`. Which additional scope allows this job to request its GitHub OIDC token?",
    "Grant `id-token: write` to the job that authenticates. The `deployments` scope addresses GitHub deployment records."
  ],
  [
    "cp-vault-sub", "4.2", "Environment-bound trust", "investigate/4.2",
    "Inspect the current token’s claims for the protected environment and retain restrictions on authorized deployments.", ["cp-trust-match","cp-exchange","cp-secret-boundary"],
    "A workflow now references the production environment. Which token claims should be checked against its old branch-based federated credential?",
    "Compare the actual subject, issuer and audience with the intended credential. An environment can change the subject even within the same repository."
  ],
  [
    "cp-vault-handoff", "4.2", "Retiring an old credential", "brief/4.1-05",
    "Verify each legitimate consumer on the replacement path and account for the original credential afterward.", ["cp-secure-rotation","cp-logging"],
    "A planned migration to federation has been validated for every consumer. Why finish by retiring the unused client secret?",
    "An active unused credential leaves an unnecessary access path. Revoke the obsolete credential, remove redundant copies and retain non-sensitive audit evidence."
  ],
  [
    "cp-scan-map", "4.3", "Matching checks to evidence", "investigate/4.3",
    "Locate the material each control actually inspects before assigning it a security decision.", ["cp-layer-control","cp-codeql","cp-dependency-pr"],
    "A PR adds a library and the container also receives a new operating-system package. Which two checks examine those changes?",
    "Use dependency review on the PR and a vulnerability assessment of the built image. The source change alone cannot establish the image’s OS contents."
  ],
  [
    "cp-codeql", "4.3", "Source code analysis", "brief/4.3-07",
    "Follow the source and build through the analysis job and separate code findings from dependency alerts.", ["cp-scan-map","cp-layer-control"],
    "The dependency graph is unchanged but a code edit introduces a potentially unsafe data flow. Which analysis should inspect the source?",
    "Run an appropriate CodeQL code-scanning analysis for the supported language. Dependency updates alone would not analyze the changed source flow."
  ],
  [
    "cp-supported-secret", "4.3", "Protecting a push", "guide/4.3/1",
    "Distinguish stopping a supported secret before entry from responding to an already exposed credential.", ["cp-layer-control","cp-scan-map"],
    "A real credential was already committed before push protection was enabled. Which response still matters for the exposed value?",
    "Follow the incident process and revoke or rotate the exposed credential. Push protection helps prevent future supported exposures."
  ],
  [
    "cp-dependency-pr", "4.3", "Reviewing changed dependencies", "review/peer/peer-4.3-b",
    "Check what a dependency review reports and what makes that status block completion.", ["cp-scan-gate","cp-dependency-race","cp-new-advisory"],
    "The team wants to stop a new vulnerable dependency before merging. Where should the review run and how should it become mandatory?",
    "Run dependency review on the PR, configure the intended failure criterion and require that check before merge."
  ],
  [
    "cp-license", "4.3", "License compliance", "guide/4.3/2",
    "Separate known vulnerabilities from the license policy applied to each incoming dependency.", ["cp-dependency-pr"],
    "A package has no known vulnerabilities but its license is outside the approved list. Which separate review does it require?",
    "Evaluate the package’s license separately. Resolve unknown or ambiguous licensing through the organization’s review process."
  ],
  [
    "cp-advisory", "4.3", "New advisories on existing code", "guide/4.3/3",
    "Compare the advisory publication date with the date the dependency first entered the graph.", ["cp-new-advisory","cp-remediate","cp-dependency-pr"],
    "A repository has no new PRs this month. Can Dependabot still report a newly disclosed issue in an existing dependency?",
    "Yes. A newly published advisory can match a version already in the graph even when the repository has not changed."
  ],
  [
    "cp-remediate", "4.3", "Transitive dependency fixes", "guide/4.3/3",
    "Trace which direct dependency brought the affected component into the resolved dependency graph.", ["cp-advisory","cp-new-advisory"],
    "A vulnerable transitive package is absent from the direct manifest. How can the maintainer find what introduced it?",
    "Inspect the resolved dependency graph and lockfile, find the introducing path and validate an update that resolves to a corrected version."
  ],
  [
    "cp-image-scan", "4.3", "Checking the built image", "brief/4.3-05",
    "Tie the assessment to the actual image digest and identify which workloads run it.", ["cp-layered","cp-registry-running","cp-layer-control"],
    "Only the container’s base operating system changed. Why reassess the image if the application lockfile is identical?",
    "The image may contain different operating-system packages. Assess the exact built digest because the application lockfile covers only part of its contents."
  ],
  [
    "cp-multi-cloud", "4.3", "DevOps security posture", "brief/4.3-02",
    "Check connector permissions and discovery coverage before interpreting centralized security results.", [],
    "A repository is absent from the connected DevOps inventory. Which prerequisites should the team verify before trusting the dashboard’s silence?",
    "Confirm the organization, repository scope and connector permissions, then verify the repository is discovered and relevant controls are reporting."
  ],
  [
    "cp-layered", "4.3", "Dependency graph and image layers", "investigate/4.3",
    "List the components present in a built image that an application dependency graph may omit.", ["cp-image-scan","cp-layer-control","cp-scan-map"],
    "The application dependency review is clean but a supported base-image package has a new advisory. Which additional evidence matters?",
    "Inspect the assessment of the actual image digest. Application dependency review and the built-image inventory cover different components."
  ],
  [
    "cp-scan-gate", "4.3", "Enforcing a security check", "review/peer/peer-4.3-b",
    "Check both the severity that makes the job fail and the branch rule that requires its success.", ["cp-dependency-pr","cp-license"],
    "The branch requires dependency review, but its job only fails on Critical findings. Why can a High finding still pass and what must change?",
    "The job reports success for High findings. Lower its failure threshold to High and keep the check required on the target branch."
  ],
  [
    "cp-dependency-race", "4.3", "Submitting dependencies before review", "lab/gh-needs",
    "Make the review job wait explicitly for the job that submits dependency information.", ["cp-actions-dep","cp-dependency-pr","cp-join"],
    "In one GitHub Actions workflow, the job `submit` sends dependencies and the job `review` checks them. How can `review` explicitly wait for submission?",
    "Set `needs: submit` on `review`. The usual success condition then requires the submission job to finish successfully."
  ],
  [
    "cp-layer-control", "4.3", "Placing security controls", "investigate/4.3",
    "Match each security decision to a push, a dependency change, the source code or a built artifact.", ["cp-scan-map","cp-layered","cp-image-scan"],
    "A workflow runs CodeQL on application source. Which other checks cover dependency licensing and operating-system packages in the built image?",
    "Use dependency review for the license policy and assess the exact built image for packaged operating-system components."
  ],
  [
    "cp-new-advisory", "4.3", "Advisories outside the PR diff", "guide/4.3/3",
    "Identify whether the risky dependency was introduced in this PR or already existed before the change.", ["cp-advisory","cp-remediate","cp-dependency-pr"],
    "A documentation-only PR passes dependency review on the day an alert opens for a long-standing package. How can both outcomes be valid?",
    "The PR introduced no dependency change. Repository-wide monitoring can still detect a new advisory for an existing version."
  ],
  [
    "cp-registry-running", "4.3", "What is actually deployed", "brief/4.3-05",
    "Match the running workload’s digest to the specific build that passed assessment.", ["cp-image-digest","cp-image-scan","cp-layered"],
    "A patched image now owns the stable tag while existing pods keep their old image digest. Which evidence would establish that running instances received the fix?",
    "Deploy the verified patched build and confirm the actual running digests. A registry tag update alone does not replace existing instances."
  ]
]
