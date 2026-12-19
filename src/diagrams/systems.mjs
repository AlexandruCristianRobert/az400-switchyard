// The diagram is an ungraded companion to the worked example. Options
// are independent runs from the same starting conditions. Keep row order
// and scales stable so the learner can compare outcomes directly.
const path = (label, consequence, ...rows) => ({label, consequence, type: 'path', rows})
const list = (label, consequence, ...rows) => ({label, consequence, type: 'list', rows})
const bars = (unit, max) => (label, consequence, ...rows) => ({label, consequence, type: 'bars', unit, max, rows})

const waitChart = bars('min', 60)
const testChart = bars('tests', 10)
const deploymentChart = bars('count', 8)
const recoveryChart = bars('min', 45)

const teams = {
  '1.1-02': {
    prompt: 'Follow two replies to the refund issue',
    context: 'GitHub just notified you about an assignment. The first reply mentions nobody.',
    options: [
      path('Mark read', 'The notice stays in your inbox. The first reply can mark the thread unread again.',
        ['Inbox now', 'Read', 'neutral'],
        ['Ordinary reply', 'New notification', 'active'],
        ['Later @mention', 'New notification', 'active']),
      path('Unsubscribe', 'You still own the issue. A later personal mention brings the conversation back to your inbox.',
        ['Inbox now', 'Thread removed', 'quiet'],
        ['Ordinary reply', 'No notification', 'quiet'],
        ['Later @mention', 'Thread returns', 'active'])
    ]
  },
  '1.2-03': {
    prompt: 'Change the time of the first human reply',
    context: 'Review was requested at 09:00. The build bot reported success at 09:08.',
    options: [
      waitChart('09:40', 'The first human reply arrived 40 minutes after the request and 32 minutes after the bot’s report.',
        ['Build report', 8, 'neutral'],
        ['Review wait', 40, 'active']),
      waitChart('09:15', 'The reviewer replied seven minutes after the bot. Total wait fell from 40 to 15 minutes.',
        ['Build report', 8, 'neutral'],
        ['Review wait', 15, 'active']),
      waitChart('None by 10:00', 'The reviewer filter still finds this request. It has waited an hour so far.',
        ['Build report', 8, 'neutral'],
        ['Review wait', 60, 'warn'])
    ]
  },
  '1.2-04': {
    prompt: 'Change the last two test outcomes',
    context: 'Of ten tests, six passed, one failed and one was marked NotImpacted.',
    options: [
      testChart('Both NotExecuted', 'The sample query excludes both from the denominator. The six passes and one NotImpacted result give 7/8, or 87.5%.',
        ['All results', 10, 'neutral'],
        ['Denominator', 8, 'neutral'],
        ['Credited', 7, 'active']),
      testChart('Both fail', 'Both runs now count in the denominator. With seven credited outcomes, the rate falls to 7/10, or 70%.',
        ['All results', 10, 'neutral'],
        ['Denominator', 10, 'neutral'],
        ['Credited', 7, 'warn']),
      testChart('Both pass', 'Both passes increase the numerator and denominator. The sample rate rises to 9/10, or 90%.',
        ['All results', 10, 'neutral'],
        ['Denominator', 10, 'neutral'],
        ['Credited', 9, 'active'])
    ]
  },
  '1.2-05': {
    prompt: 'Filter the same open alerts by tool',
    context: 'Three repositories have open alerts this week. A repository can appear in both tools.',
    options: [
      list('Code scanning', 'The four code alerts affect two repositories. Three findings in maps count as one affected repository.',
        ['maps', '3 alerts', 'active'],
        ['signs', '1 alert', 'active'],
        ['gates', 'No matches', 'quiet']),
      list('Dependabot', 'Only signs and gates have dependency alerts. Switching tools changes which repositories appear.',
        ['maps', 'No matches', 'quiet'],
        ['signs', '1 alert', 'active'],
        ['gates', '2 alerts', 'active']),
      list('Both tools', 'Seven alerts affect three repositories. Adding the repository counts from each tool would count signs twice.',
        ['maps', '3 alerts', 'active'],
        ['signs', '2 alerts', 'active'],
        ['gates', '2 alerts', 'active'])
    ]
  },
  '1.2-06': {
    prompt: 'Group the alerts by deployment',
    context: 'Five deployments reached production. Each affected rollout needed one urgent rollback.',
    options: [
      deploymentChart('1 alert on A', 'Rollout A required a rollback. One failure in five deployments gives a change fail rate of 20%.',
        ['Alerts', 1, 'neutral'],
        ['Deployments', 5, 'neutral'],
        ['Failed rollouts', 1, 'warn']),
      deploymentChart('8 alerts on A', 'All eight alerts share a rollout ID. Grouping by that ID still gives one failure in five, or 20%.',
        ['Alerts', 8, 'neutral'],
        ['Deployments', 5, 'neutral'],
        ['Failed rollouts', 1, 'warn']),
      deploymentChart('4 each on A and B', 'The same eight alerts now span two failed deployments. The change fail rate doubles to 2/5, or 40%.',
        ['Alerts', 8, 'neutral'],
        ['Deployments', 5, 'neutral'],
        ['Failed rollouts', 2, 'warn'])
    ]
  },
  '1.2-07': {
    prompt: 'Change the service restoration time',
    context: 'An earlier recovery took 25 minutes. Monitoring detected this outage at 08:10 and the ticket closed at 09:00.',
    options: [
      recoveryChart('08:25', 'Restoration took 15 minutes. Averaging 25 and 15 gives 20 minutes, even though the ticket stayed open longer.',
        ['Earlier outage', 25, 'neutral'],
        ['This outage', 15, 'neutral'],
        ['Mean recovery', 20, 'active']),
      recoveryChart('08:15', 'This service recovered in five minutes. The mean for both incidents falls to 15 minutes.',
        ['Earlier outage', 25, 'neutral'],
        ['This outage', 5, 'neutral'],
        ['Mean recovery', 15, 'active']),
      recoveryChart('08:55', 'Restoration took 45 minutes. The mean climbs to 35 minutes and excludes the final five minutes of ticket work.',
        ['Earlier outage', 25, 'neutral'],
        ['This outage', 45, 'neutral'],
        ['Mean recovery', 35, 'active'])
    ]
  },
  '1.3-01': {
    prompt: 'Preview the Welcome page after an edit',
    context: 'The page links to Help.md and shows a booking decision in a Mermaid block.',
    options: [
      list('Original page', 'The link finds its target beside the page. The graph TD diagram shows the booking check above its two outcomes.',
        ['Help link', 'Opens Help.md', 'active'],
        ['Booking check', 'Top of diagram', 'active'],
        ['Accept and reject', 'Two branches below', 'active']),
      list('Move Help.md', 'The old path breaks when Help.md moves into the guides folder. Update the target to guides/Help.md.',
        ['Help link', 'Target missing', 'warn'],
        ['Booking check', 'Top of diagram', 'active'],
        ['Accept and reject', 'Two branches below', 'active']),
      list('Use a plain code block', 'A plain code block displays the diagram source as text. The Help link outside the block still works.',
        ['Help link', 'Opens Help.md', 'active'],
        ['Booking check', 'Text only', 'quiet'],
        ['Accept and reject', 'Text only', 'quiet'])
    ]
  },
  '1.3-03': {
    prompt: 'Pick a JSON file for the release',
    context: 'Fares added GET /zones in build 42. A tester also saved one successful response.',
    options: [
      path('Current OpenAPI', 'The generated document describes the new route and response schema. It belongs with build 42.',
        ['Archive', 'obj/Fares.json · 42', 'neutral'],
        ['GET /zones', 'Operation listed', 'active'],
        ['Response shape', 'Schema available', 'active']),
      path('Previous OpenAPI', 'Build 41 describes an older API. Consumers using that file have no contract for the new route.',
        ['Archive', 'obj/Fares.json · 41', 'neutral'],
        ['GET /zones', 'Operation absent', 'warn'],
        ['Response shape', 'New schema missing', 'warn']),
      path('Example response', 'An example lets a reader inspect one set of values. It cannot describe every operation or all allowed values.',
        ['Archive', 'zones-sample.json', 'neutral'],
        ['GET /zones', 'No route declaration', 'quiet'],
        ['Response shape', 'One example', 'quiet'])
    ]
  },
  '1.3-04': {
    prompt: 'Move the endpoints of the Git range',
    context: 'History runs A → B → C → D. The spring tag points to A, summer to C and HEAD to D.',
    options: [
      list('spring..summer', 'The range excludes A and its ancestors. Git shortlog groups the two remaining subjects under Jo and Kai.',
        ['A · spring', 'Excluded', 'quiet'],
        ['B · new signs', 'Jo', 'active'],
        ['C · summer', 'Kai', 'active'],
        ['D · HEAD', 'Beyond summer', 'quiet']),
      list('spring..HEAD', 'Pointing the range at HEAD adds a third subject under Jo. It belongs to the work after summer.',
        ['A · spring', 'Excluded', 'quiet'],
        ['B · new signs', 'Jo', 'active'],
        ['C · summer', 'Kai', 'active'],
        ['D · HEAD', 'Jo', 'active']),
      list('summer..spring', 'Every commit reachable from spring is already reachable from summer. This reversed range leaves no subjects to group.',
        ['A · spring', 'Excluded', 'quiet'],
        ['B · new signs', 'Beyond spring', 'quiet'],
        ['C · summer', 'Beyond spring', 'quiet'],
        ['D · HEAD', 'Beyond spring', 'quiet'])
    ]
  },
  '1.3-06': {
    prompt: 'Choose which repositories to connect',
    context: 'The operator can administer all three repositories. The Azure Boards pilot covers maps alone.',
    options: [
      list('Select maps', 'The pilot can test a work item link from maps. The other repositories stay outside the new connection.',
        ['maps', 'Connected', 'active'],
        ['signs', 'Outside scope', 'quiet'],
        ['fares', 'Outside scope', 'quiet']),
      list('Select all', 'The connection now includes two extra repositories. Clear them from the selection to keep the pilot limited to maps.',
        ['maps', 'Connected', 'active'],
        ['signs', 'Extra connection', 'warn'],
        ['fares', 'Extra connection', 'warn']),
      list('Select signs', 'Selecting signs uses a valid permission. The maps team still has no connection to test.',
        ['maps', 'Missing connection', 'warn'],
        ['signs', 'Extra connection', 'warn'],
        ['fares', 'Outside scope', 'quiet'])
    ]
  },
  '1.3-07': {
    prompt: 'Widen the Teams channel subscription',
    context: 'Azure Boards sends creation events. Design and Fares sit under the same project.',
    options: [
      list('Design features', 'The only event that matches the area, type and creation filters is the new Design feature.',
        ['Design · new feature', 'Message sent', 'active'],
        ['Design · new bug', 'Filtered out', 'quiet'],
        ['Fares · new feature', 'Filtered out', 'quiet'],
        ['Design · feature edit', 'Filtered out', 'quiet']),
      list('All Design types', 'Removing the type filter brings in the new bug. The subscription still listens only for creation in Design.',
        ['Design · new feature', 'Message sent', 'active'],
        ['Design · new bug', 'Message sent', 'active'],
        ['Fares · new feature', 'Filtered out', 'quiet'],
        ['Design · feature edit', 'Filtered out', 'quiet']),
      list('Project features', 'Selecting the project as the area includes Fares. The feature filter still excludes the new bug.',
        ['Design · new feature', 'Message sent', 'active'],
        ['Design · new bug', 'Filtered out', 'quiet'],
        ['Fares · new feature', 'Message sent', 'active'],
        ['Design · feature edit', 'Filtered out', 'quiet'])
    ]
  },
  '2.2-02': {
    prompt: 'Restore an image in a fresh clone',
    context: 'The TIFF uses filter=fat. The remote store holds a 12 MB image and the local cache starts empty.',
    options: [
      path('After clone', 'The clone has a small reference. Your editor needs the image bytes from the separate store.',
        ['Git commit', 'Small reference', 'neutral'],
        ['Local extension', 'Inactive', 'quiet'],
        ['Object cache', 'Empty', 'quiet'],
        ['poster.tif', 'Placeholder', 'warn']),
      path('After git fat init', 'Initialization activates the filters in this clone. The image is still missing from the local cache.',
        ['Git commit', 'Small reference', 'neutral'],
        ['Local extension', 'Active', 'active'],
        ['Object cache', 'Empty', 'quiet'],
        ['poster.tif', 'Placeholder', 'warn']),
      path('Then git fat pull', 'With the extension active, a pull gets the object referenced by the current commit and restores the working file.',
        ['Git commit', 'Small reference', 'neutral'],
        ['Local extension', 'Active', 'active'],
        ['Object cache', '12 MB object', 'active'],
        ['poster.tif', 'Editable image', 'active'])
    ]
  },
  '2.2-03': {
    prompt: 'Change the folder selection',
    context: 'Scalar already maintains the repository. Git uses cone mode with art/covers selected.',
    options: [
      list('Keep covers', 'Cone mode includes files directly inside art and at the root. The icons folder stays outside the working tree.',
        ['README.md', 'Visible', 'active'],
        ['art/index.txt', 'Visible', 'active'],
        ['art/covers/snow.jpg', 'Visible', 'active'],
        ['art/icons/rail.svg', 'Hidden', 'quiet']),
      list('Add icons', 'Adding art/icons preserves the existing selection. Both design folders are now available in the working tree.',
        ['README.md', 'Visible', 'active'],
        ['art/index.txt', 'Visible', 'active'],
        ['art/covers/snow.jpg', 'Visible', 'active'],
        ['art/icons/rail.svg', 'Visible', 'active']),
      list('Set icons only', 'Selecting only art/icons hides the cover from the working tree. Its history stays intact.',
        ['README.md', 'Visible', 'active'],
        ['art/index.txt', 'Visible', 'active'],
        ['art/covers/snow.jpg', 'Hidden', 'quiet'],
        ['art/icons/rail.svg', 'Visible', 'active'])
    ]
  },
  '2.2-04': {
    prompt: 'Share the new station icon',
    context: 'The viewer pins icon commit A. Upstream now offers commit B with a new station icon.',
    options: [
      path('Upstream only', 'Upstream moved to B, while the parent still records A. A fresh recursive clone shows the old icon.',
        ['Upstream icons', 'B · new icon', 'neutral'],
        ['Local viewer', 'A · old icon', 'quiet'],
        ['Shared parent pin', 'A', 'quiet'],
        ['Fresh viewer clone', 'A · old icon', 'quiet']),
      path('Test B locally', 'You can test B locally. Teammates who clone the parent with its submodule still get A.',
        ['Upstream icons', 'B · new icon', 'neutral'],
        ['Local viewer', 'B · new icon', 'active'],
        ['Shared parent pin', 'A', 'quiet'],
        ['Fresh viewer clone', 'A · old icon', 'quiet']),
      path('Publish parent pin', 'The shared parent now records B. A fresh recursive clone gets the new icon automatically.',
        ['Upstream icons', 'B · new icon', 'neutral'],
        ['Local viewer', 'B · new icon', 'active'],
        ['Shared parent pin', 'B', 'active'],
        ['Fresh viewer clone', 'B · new icon', 'active'])
    ]
  },
  '2.2-05': {
    prompt: 'Change the group grant in maps',
    context: 'A reader inherits Read. All other grants are unset and the existing branch has no policies.',
    options: [
      list('Leave unset', 'The group’s inherited Read still permits a clone. The user lacks permission to push changes or create a branch.',
        ['Clone maps', 'Allowed', 'active'],
        ['Push to main', 'No grant', 'quiet'],
        ['Create branch', 'No grant', 'quiet']),
      list('Allow Contribute', 'The group can update main in maps. Creating a branch requires its own permission.',
        ['Clone maps', 'Allowed', 'active'],
        ['Push to main', 'Allowed', 'active'],
        ['Create branch', 'No grant', 'quiet']),
      list('Also allow branches', 'Granting Create branch here lets members start new branches in maps. Other repositories keep their settings.',
        ['Clone maps', 'Allowed', 'active'],
        ['Push to main', 'Allowed', 'active'],
        ['Create branch', 'Allowed', 'active'])
    ]
  },
  '2.2-08': {
    prompt: 'Check exposure after each cleanup step',
    context: 'A service password was committed yesterday. Today the file is untracked and ignored.',
    options: [
      list('After file cleanup', 'The rule helps prevent a new copy. Yesterday’s password still works, so revoke it at the issuer immediately.',
        ['Current revision', 'File absent', 'quiet'],
        ['Earlier revision', 'Password present', 'warn'],
        ['Old password', 'Still valid', 'warn']),
      list('After revocation', 'Revocation invalidates every copy of the old password. Now check whether policy also requires a history cleanup.',
        ['Current revision', 'File absent', 'quiet'],
        ['Earlier revision', 'Password present', 'warn'],
        ['Old password', 'Invalid', 'active']),
      list('Then clean history', 'The file is gone from the rewritten history. Other copies may still exist, which is why revocation matters.',
        ['Current revision', 'File absent', 'quiet'],
        ['Earlier revision', 'Cleaned in rewrite', 'active'],
        ['Old password', 'Invalid', 'active'])
    ]
  }
}

const security = {
  '4.1-01': {
    prompt: 'Rebuild the importer with a new identity setup',
    context: 'An Azure function app is deleted and recreated. Its replacement needs the same approved identity.',
    options: [
      path('System-assigned', 'Deleting the app removes its identity. The replacement gets a new principal that needs a fresh grant.',
        ['Before deletion', 'Function app identity A', 'neutral'],
        ['After deletion', 'Identity A removed', 'quiet'],
        ['Replacement', 'New identity B', 'warn']),
      path('User-assigned', 'The independent identity survives the rebuild. Attach it to the new app to reuse the approved principal.',
        ['Before deletion', 'Shared identity A', 'neutral'],
        ['After deletion', 'Identity A remains', 'active'],
        ['Replacement', 'Reattach identity A', 'active']),
      path('App certificate', 'The app registration survives. The new host needs secure access to the certificate and its private key.',
        ['Before deletion', 'App principal A', 'neutral'],
        ['After deletion', 'Principal A remains', 'active'],
        ['Replacement', 'Supply app credential', 'neutral'])
    ]
  },
  '4.1-03': {
    prompt: 'Adjust access for a documentation tool',
    context: 'A member can read two private repositories. The tool uses an approved fine-grained token to read the manual.',
    options: [
      list('Manual only', 'Contents read on the manual is enough. The token leaves fares outside its scope.',
        ['Read manual', 'Allowed', 'active'],
        ['Read fares', 'Out of scope', 'quiet'],
        ['Edit manual', 'Read only', 'quiet']),
      list('Both repositories', 'Adding fares extends the same read permission to another repository. The tool gains unnecessary access.',
        ['Read manual', 'Allowed', 'active'],
        ['Read fares', 'Extra access', 'warn'],
        ['Edit manual', 'Read only', 'quiet']),
      list('After expiry', 'The expired token cannot read either private repository. The member still has their original access.',
        ['Read manual', 'Token expired', 'quiet'],
        ['Read fares', 'Token expired', 'quiet'],
        ['Edit manual', 'Token expired', 'quiet'])
    ]
  },
  '4.1-05': {
    prompt: 'Refresh the timetable as the token changes',
    context: 'A viewer stores token A. Its Azure DevOps PAT grants Work Items read for one week.',
    options: [
      path('Before regeneration', 'The viewer sends a valid value for this organization and can read the timetable’s work items.',
        ['PAT value at issuer', 'A', 'neutral'],
        ['Viewer sends', 'A', 'neutral'],
        ['Board refresh', 'Items returned', 'active']),
      path('Regenerate', 'Regeneration immediately invalidates A. The viewer sends that old value, so its next request fails.',
        ['PAT value at issuer', 'B', 'neutral'],
        ['Viewer sends', 'A', 'warn'],
        ['Board refresh', 'Sign-in fails', 'warn']),
      path('Update the viewer', 'With the new value installed, the next refresh can read the same items. No broader scope is needed.',
        ['PAT value at issuer', 'B', 'neutral'],
        ['Viewer sends', 'B', 'active'],
        ['Board refresh', 'Items returned', 'active'])
    ]
  },
  '4.1-07': {
    prompt: 'Change the second group’s Read setting',
    context: 'An ordinary member belongs to two groups at the same repository scope. Only these grants apply.',
    options: [
      list('Not set', 'The second group makes no decision. The first group’s Allow is enough to read this repository.',
        ['Readers group', 'Allow', 'active'],
        ['Second group', 'Not set', 'quiet'],
        ['Effective Read', 'Allowed', 'active']),
      list('Allow', 'Both groups grant Read. Removing either Allow would leave the other grant in effect.',
        ['Readers group', 'Allow', 'active'],
        ['Second group', 'Allow', 'active'],
        ['Effective Read', 'Allowed', 'active']),
      list('Deny', 'The explicit denial wins at this scope. Clearing it restores the permission from Readers.',
        ['Readers group', 'Allow', 'active'],
        ['Second group', 'Deny', 'warn'],
        ['Effective Read', 'Denied', 'warn'])
    ]
  },
  '4.1-09': {
    prompt: 'Change the team’s areas and sprints',
    context: 'Signals is a child of Platform. Sales is a separate area. All three have work in Spring.',
    options: [
      list('Platform only', 'The area filter includes work directly under Platform. Spring sets the calendar without adding child areas.',
        ['Platform work', 'Included', 'active'],
        ['Signals work', 'Outside area', 'quiet'],
        ['Sales work', 'Outside area', 'quiet'],
        ['Team sprints', 'Spring', 'neutral']),
      list('Include children', 'Adding child areas brings Signals into scope. Sales stays separate and the calendar still has one sprint.',
        ['Platform work', 'Included', 'active'],
        ['Signals work', 'Included', 'active'],
        ['Sales work', 'Outside area', 'quiet'],
        ['Team sprints', 'Spring', 'neutral']),
      list('Also add Summer', 'Adding a second sprint extends the team’s planning calendar. The same two areas still define its work.',
        ['Platform work', 'Included', 'active'],
        ['Signals work', 'Included', 'active'],
        ['Sales work', 'Outside area', 'quiet'],
        ['Team sprints', 'Spring and Summer', 'neutral'])
    ]
  },
  '4.2-01': {
    prompt: 'Rotate a key and watch two clients refresh',
    context: 'Both clients start on payment key v1. One pins v1 and the other follows the latest key for new operations.',
    options: [
      list('Renew website TLS', 'The website uses a separate certificate. Both payment clients continue to use v1.',
        ['Latest payment key', 'v1', 'neutral'],
        ['Pinned client', 'v1', 'neutral'],
        ['Versionless client', 'v1', 'neutral']),
      list('Rotate payment key', 'Rotation creates v2. Both clients still hold v1 in this snapshot before their next refresh.',
        ['Latest payment key', 'v2', 'active'],
        ['Pinned client', 'v1', 'quiet'],
        ['Versionless client', 'v1 · cached', 'quiet']),
      list('Then refresh', 'The versionless client adopts v2 for new work. Store the exact key version used for older data.',
        ['Latest payment key', 'v2', 'active'],
        ['Pinned client', 'v1', 'quiet'],
        ['Versionless client', 'v2', 'active'])
    ]
  },
  '4.2-03': {
    prompt: 'Trace a blob read through two checks',
    context: 'The issuer and audience match. Storage is reachable, but the pipeline identity starts without blob access.',
    options: [
      path('Wrong subject', 'The subject fails the trust check. The job cannot get an access token, so it never asks storage for the blob.',
        ['Issuer and subject', 'Subject mismatch', 'warn'],
        ['Token exchange', 'Rejected', 'warn'],
        ['Blob read', 'Not attempted', 'quiet']),
      path('Match the subject', 'All three claims now match, so sign-in succeeds. The identity still lacks a blob read grant.',
        ['Issuer and subject', 'Match', 'active'],
        ['Token exchange', 'Succeeded', 'active'],
        ['Blob read', 'Access denied', 'warn']),
      path('Then grant read', 'Storage Blob Data Reader on this container lets the identity read the object. The trust rule stays the same.',
        ['Issuer and subject', 'Match', 'active'],
        ['Token exchange', 'Succeeded', 'active'],
        ['Blob read', 'Blob returned', 'active'])
    ]
  },
  '4.3-02': {
    prompt: 'Test which settings allow discovery',
    context: 'A subscription Contributor is also a Project Collection Administrator. The pilot has one organization.',
    options: [
      path('Stakeholder access', 'OAuth is enabled. Defender still needs an account with Basic or Basic + Test Plans to discover repositories.',
        ['Account access', 'Stakeholder', 'warn'],
        ['Third-party OAuth', 'On', 'active'],
        ['Discovery', 'Prerequisite missing', 'warn']),
      path('Basic with OAuth off', 'Basic meets the access requirement. The organization’s OAuth setting still blocks the integration.',
        ['Account access', 'Basic', 'active'],
        ['Third-party OAuth', 'Off', 'warn'],
        ['Discovery', 'Prerequisite missing', 'warn']),
      path('Basic with OAuth on', 'The pilot can connect. Allow up to eight hours after onboarding for repositories to appear in Inventory.',
        ['Account access', 'Basic', 'active'],
        ['Third-party OAuth', 'On', 'active'],
        ['Discovery', 'Ready to connect', 'active'])
    ]
  },
  '4.3-04': {
    prompt: 'Change the scans that support PR annotations',
    context: 'The default branch is main. A change targets release. Each validation build runs CodeQL.',
    options: [
      path('Scan main only', 'The PR scan runs. Without an earlier scan of release, the target comparison for annotations is missing.',
        ['Default · main', 'Scanned', 'active'],
        ['Target · release', 'No prior scan', 'warn'],
        ['PR validation', 'Scan runs', 'neutral'],
        ['PR annotations', 'Missing baseline', 'warn']),
      path('Scan both branches', 'The service can compare validation results against the prior scans. An annotation still needs a finding.',
        ['Default · main', 'Scanned', 'active'],
        ['Target · release', 'Scanned', 'active'],
        ['PR validation', 'Scan runs', 'active'],
        ['PR annotations', 'Comparison possible', 'active']),
      path('Both, no PR build', 'The two baselines are available. Without a scanning build for this change, the service has no new result to compare.',
        ['Default · main', 'Scanned', 'active'],
        ['Target · release', 'Scanned', 'active'],
        ['PR validation', 'No build', 'quiet'],
        ['PR annotations', 'No new result', 'quiet'])
    ]
  },
  '4.3-05': {
    prompt: 'Trace the image in the production pod',
    context: 'A finding belongs to revision R7. Defender maps that revision to image Blue. Image Gold came from R6.',
    options: [
      path('Gold is running', 'R7 reached the registry. This pod runs Gold from R6, so there is no deployment link from R7 to this pod.',
        ['Source finding', 'R7', 'neutral'],
        ['Built image', 'Blue', 'neutral'],
        ['Production pod', 'Gold · R6', 'quiet'],
        ['R7 in this pod', 'No matching image', 'quiet']),
      path('Blue is running', 'This pod runs the image built from R7. The deployment link is clear, and actual impact still needs investigation.',
        ['Source finding', 'R7', 'neutral'],
        ['Built image', 'Blue', 'neutral'],
        ['Production pod', 'Blue · R7', 'active'],
        ['R7 in this pod', 'Link confirmed', 'active']),
      path('Pod data missing', 'A registry record proves that Blue was built. Missing pod data leaves its current use unknown.',
        ['Source finding', 'R7', 'neutral'],
        ['Built image', 'Blue', 'neutral'],
        ['Production pod', 'No inventory', 'warn'],
        ['R7 in this pod', 'Unknown', 'warn'])
    ]
  },
  '4.3-07': {
    prompt: 'Move the compiler between containers',
    context: 'CodeQL runs in the tools container. Both build images contain Maven, Git and a JDK.',
    options: [
      path('Inside tools', 'CodeQL starts before the build in the same container. It can observe the Java compiler and analyze the source.',
        ['Initialize CodeQL', 'Tools container', 'neutral'],
        ['Compile with Maven', 'Tools container', 'active'],
        ['Analyze', 'Tools container', 'neutral'],
        ['Compiler trace', 'Visible', 'active']),
      path('In a second container', 'The build can succeed while the compiler runs outside the CodeQL trace. Analysis may see no source.',
        ['Initialize CodeQL', 'Tools container', 'neutral'],
        ['Compile with Maven', 'Build container', 'warn'],
        ['Analyze', 'Tools container', 'neutral'],
        ['Compiler trace', 'Missing', 'warn'])
    ]
  }
}

const projectChart = bars('count', 3)
const runnerChart = bars('min', 12)
const vmChart = bars('%', 100)
const visitChart = bars('count', 5)

const monitoring = {
  '5.1-01': {
    prompt: 'Change the alert measurement',
    context: 'Two rows report 2 and 3 failures. At five or more in one window, a Logic App creates an issue.',
    options: [
      path('Count rows', 'Each row represents one platform. Counting the rows gives the number of reporting platforms.',
        ['Measured value', '2 rows', 'neutral'],
        ['At least 5', 'Below threshold', 'quiet'],
        ['Logic App', 'No invocation', 'quiet']),
      path('Total failures', 'The counts add up to five. The alert fires and its action group invokes the Logic App.',
        ['Measured value', '5 failures', 'active'],
        ['At least 5', 'Threshold met', 'active'],
        ['Logic App', 'Issue created', 'active']),
      path('Maximum failures', 'The largest platform count is three. The two failures on the other platform drop out.',
        ['Measured value', '3 failures', 'neutral'],
        ['At least 5', 'Below threshold', 'quiet'],
        ['Logic App', 'No invocation', 'quiet'])
    ]
  },
  '5.1-03': {
    prompt: 'Route the VM’s guest counters',
    context: 'The agent already sends Windows events to Audit. A guest performance chart reads only the Production workspace.',
    options: [
      list('Events only', 'Events arriving in Audit show that the agent sends data. Guest counters need a collection rule too.',
        ['Audit · events', 'Arriving', 'active'],
        ['Audit · counters', 'None', 'quiet'],
        ['Production · counters', 'None', 'quiet'],
        ['Performance chart', 'Empty', 'warn']),
      list('Counters to Audit', 'The rule collects the right data in Audit. The Production chart still has no samples to draw.',
        ['Audit · events', 'Arriving', 'active'],
        ['Audit · counters', 'Arriving', 'active'],
        ['Production · counters', 'None', 'quiet'],
        ['Performance chart', 'Empty', 'warn']),
      list('Counters to Production', 'The chart can plot the Production samples. The original rule keeps sending events to Audit.',
        ['Audit · events', 'Arriving', 'active'],
        ['Audit · counters', 'None', 'quiet'],
        ['Production · counters', 'Arriving', 'active'],
        ['Performance chart', 'Data visible', 'active'])
    ]
  },
  '5.1-04': {
    prompt: 'Filter four ContainerLogV2 records',
    context: 'A fares pod and a worker pod each wrote to both streams. The rows show namespace and LogSource.',
    options: [
      list('Namespace fares', 'Filtering PodNamespace to fares keeps both streams from that namespace. The worker’s output drops out.',
        ['fares · stdout', 'Selected', 'active'],
        ['fares · stderr', 'Selected', 'active'],
        ['worker · stdout', 'Filtered out', 'quiet'],
        ['worker · stderr', 'Filtered out', 'quiet']),
      list('All stdout', 'Filtering LogSource to stdout keeps one record from each namespace. Both pods wrote ordinary output.',
        ['fares · stdout', 'Selected', 'active'],
        ['fares · stderr', 'Filtered out', 'quiet'],
        ['worker · stdout', 'Selected', 'active'],
        ['worker · stderr', 'Filtered out', 'quiet']),
      list('Fares and stdout', 'Requiring both fields to match isolates one record. Its namespace is fares and its stream is stdout.',
        ['fares · stdout', 'Selected', 'active'],
        ['fares · stderr', 'Filtered out', 'quiet'],
        ['worker · stdout', 'Filtered out', 'quiet'],
        ['worker · stderr', 'Filtered out', 'quiet'])
    ]
  },
  '5.1-06': {
    prompt: 'Test a port from the reporting VM',
    context: 'The database listens on TCP 1433. Both resources report healthy and the VM has a network interface.',
    options: [
      list('No test', 'Health reports status and Topology shows the interface. The path to the database port remains untested.',
        ['Resource Health', 'Both healthy', 'neutral'],
        ['Topology', 'Interface attached', 'neutral'],
        ['Connection Monitor', 'No result', 'quiet'],
        ['TCP 1433', 'Unknown', 'quiet']),
      list('Test TCP 443', 'The check failed on port 443. You still need a result for the listener on port 1433.',
        ['Resource Health', 'Both healthy', 'neutral'],
        ['Topology', 'Interface attached', 'neutral'],
        ['Connection Monitor', '443 failed', 'warn'],
        ['TCP 1433', 'Unknown', 'quiet']),
      list('Test TCP 1433', 'The VM reached the database listener. A database login would test a separate step.',
        ['Resource Health', 'Both healthy', 'neutral'],
        ['Topology', 'Interface attached', 'neutral'],
        ['Connection Monitor', '1433 passed', 'active'],
        ['TCP 1433', 'Reachable', 'active'])
    ]
  },
  '5.1-07': {
    prompt: 'Filter the chart by status and priority',
    context: 'The project has nine current issues across two iterations, plus one archived Spring P1 issue.',
    options: [
      projectChart('Ready only', 'Six current issues are Ready. Each iteration has three, with a different mix of priorities.',
        ['Spring · P1', 2, 'active'],
        ['Spring · P2', 1, 'neutral'],
        ['Summer · P1', 1, 'active'],
        ['Summer · P2', 2, 'neutral']),
      projectChart('Any status', 'Clearing the status filter restores three issues. The archived issue stays outside Insights.',
        ['Spring · P1', 3, 'active'],
        ['Spring · P2', 2, 'neutral'],
        ['Summer · P1', 2, 'active'],
        ['Summer · P2', 2, 'neutral']),
      projectChart('Ready P1 only', 'Filtering for both Ready and P1 leaves two issues in Spring and one in Summer. Both P2 groups fall to zero.',
        ['Spring · P1', 2, 'active'],
        ['Spring · P2', 0, 'quiet'],
        ['Summer · P1', 1, 'active'],
        ['Summer · P2', 0, 'quiet'])
    ]
  },
  '5.1-08': {
    prompt: 'Add four minutes to one part of a job',
    context: 'One job waits two minutes and runs for six. Feedback arrives as soon as the job finishes.',
    options: [
      runnerChart('Original run', 'Feedback takes eight minutes. The runner works for six, which is the raw usage.',
        ['Queue', 2, 'neutral'],
        ['Execution', 6, 'active'],
        ['Total wait', 8, 'neutral']),
      runnerChart('Longer queue', 'Feedback now takes 12 minutes. The runner still uses six minutes of execution time.',
        ['Queue', 6, 'warn'],
        ['Execution', 6, 'active'],
        ['Total wait', 12, 'neutral']),
      runnerChart('Longer execution', 'Feedback takes 12 minutes with ten minutes of execution. Check billing data for the actual cost.',
        ['Queue', 2, 'neutral'],
        ['Execution', 10, 'warn'],
        ['Total wait', 12, 'neutral'])
    ]
  },
  '5.1-09': {
    prompt: 'Change who starts the run and its result',
    context: 'Mira gets web updates for her own runs and has email off. The workflow messages the duty channel on failure.',
    options: [
      list('Mira succeeds', 'Mira’s personal setting covers successful runs too. The team’s failure condition stays false.',
        ['Mira · web', 'Success notice', 'active'],
        ['Mira · email', 'Off', 'quiet'],
        ['Duty channel', 'No message', 'quiet']),
      list('Mira fails', 'Both routes match. The workflow sends the team message independently of Mira’s personal settings.',
        ['Mira · web', 'Failure notice', 'active'],
        ['Mira · email', 'Off', 'quiet'],
        ['Duty channel', 'Failure message', 'active']),
      list('Jo fails', 'Jo triggered this run, so Mira’s personal setting does not cover it. The team still hears about the failure.',
        ['Mira · web', 'No personal notice', 'quiet'],
        ['Mira · email', 'Off', 'quiet'],
        ['Duty channel', 'Failure message', 'active'])
    ]
  },
  '5.1-10': {
    prompt: 'Choose who gets the packaging update',
    context: 'Mira and Jo are the whole team. Someone else edits a packaging work item assigned to Jo.',
    options: [
      list('Team members', 'The update matches the subscription. Individual delivery sends one copy to each team member.',
        ['Mira', '1 email', 'active'],
        ['Jo · assignee', '1 email', 'active'],
        ['Shared mailbox', 'No email', 'quiet']),
      list('Current assignee', 'Role-based delivery checks who is associated with the update. Only Jo is the assignee.',
        ['Mira', 'No email', 'quiet'],
        ['Jo · assignee', '1 email', 'active'],
        ['Shared mailbox', 'No email', 'quiet']),
      list('Custom address', 'The subscription sends one email to the packaging mailbox. Both members can check that inbox.',
        ['Mira', 'No email', 'quiet'],
        ['Jo · assignee', 'No email', 'quiet'],
        ['Shared mailbox', '1 email', 'active'])
    ]
  },
  '5.2-01': {
    prompt: 'Compare two workloads on the same VM',
    context: 'These samples use equal windows. Outbound data rate and disk IOPS are shown as percentages of known limits.',
    options: [
      vmChart('Baseline', 'The disk is 70% full. Its operation rate uses only 25% of the IOPS limit.',
        ['CPU used', 38, 'neutral'],
        ['Outbound rate', 20, 'neutral'],
        ['Disk space used', 70, 'neutral'],
        ['Disk IOPS', 25, 'neutral']),
      vmChart('Larger responses', 'Larger responses double the outbound rate. At 40% of the known limit, the network still has spare capacity.',
        ['CPU used', 38, 'neutral'],
        ['Outbound rate', 40, 'active'],
        ['Disk space used', 70, 'neutral'],
        ['Disk IOPS', 25, 'neutral']),
      vmChart('More disk reads', 'Disk activity approaches the IOPS limit while free space stays flat. Check disk latency and throttling next.',
        ['CPU used', 38, 'neutral'],
        ['Outbound rate', 20, 'neutral'],
        ['Disk space used', 70, 'neutral'],
        ['Disk IOPS', 98, 'warn'])
    ]
  },
  '5.2-02': {
    prompt: 'Split five map opens across sessions',
    context: 'One person opens a map twice and then three more times. The app uses anonymous browser IDs.',
    options: [
      visitChart('Same session', 'All five events share the same session and ID. Counting map opens measures interactions.',
        ['Browser IDs', 1, 'neutral'],
        ['Sessions', 1, 'neutral'],
        ['Map opens', 5, 'active']),
      visitChart('Return an hour later', 'The return visit starts a new session. The browser keeps its cookie, so both sessions share a user ID.',
        ['Browser IDs', 1, 'neutral'],
        ['Sessions', 2, 'active'],
        ['Map opens', 5, 'active']),
      visitChart('Switch browsers', 'A second browser has its own cookie and anonymous ID. One person now appears as two users.',
        ['Browser IDs', 2, 'active'],
        ['Sessions', 2, 'active'],
        ['Map opens', 5, 'active'])
    ]
  }
}

export const systems = {...teams, ...security, ...monitoring}
