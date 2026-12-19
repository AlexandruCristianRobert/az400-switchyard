import {setup,configure,preview,cancel,swap,probe,project} from './engine.mjs'

export const slotBrief='The booking team is changing flexible fares. This Windows App Service code app runs on Premium. Staging access is restricted. App Service Authentication is off on both slots.'
export const slotSources=[
  {label:'App Service slot swaps and preview',url:'https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots'},
  {label:'Azure CLI commands for swaps',url:'https://learn.microsoft.com/en-us/cli/azure/webapp/deployment/slot?view=azure-cli-latest#az-webapp-deployment-slot-swap'},
  {label:'App Service managed identities',url:'https://learn.microsoft.com/en-us/azure/app-service/overview-managed-identity'},
  {label:'Safe deployment and recovery',url:'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments'}
]
export const slotNotes=[
  'TICKET_DB and FARE_MODE are ordinary app settings. The first is a database alias. The second selects the fare calculation for a build. A sticky setting has a different saved value in each slot here.',
  'The board shows effective app settings and the managed identity assigned to each slot. Seeing an alias does not grant data access. The staging probe has read access here. The sandbox allows a simulated sale through either alias so a routing mistake leaves a trace.',
  'The app uses its own access controls. Azure’s built-in site authentication would prevent swap with preview if enabled on either slot. No customer traffic is split to staging.',
  'All commands are illustrations with placeholders. No Azure operations run. The incident tracks a batch of flex receipts within a larger checkout window. All numbers and thresholds are fictional. Real releases need workload-specific gates and recovery plans.'
]

const observe=(state,phase,event,title,rows,status)=>({
  ...state,phase,event,command:'',signal:{title,rows,status}
})
const initial=setup()
const pinned=configure(initial,'db')
const paused=preview(pinned)
const failed=probe(paused)
const cancelled=cancel(failed)
const fixed=probe(preview({...cancelled,staging:{...cancelled.staging,build:'v43'}}))
const promoted=swap(fixed)
const trouble=observe({...promoted,receipts:{live:176,test:0}},
  'Regression detected','A full checkout window is in. Production still responds to health probes.',
  'Live checkout · v43',[
    ['Checkouts','1,200'],['Failures','42'],['v41 compatibility','Verified'],['Flex receipts','176']
  ],'bad')
const restored=swap(trouble)
const recovery=observe(restored,
  'Checking recovery','A fresh window covers only requests served after the switch.',
  'Live checkout · v41',[
    ['Checkouts','1,200'],['Failures','3'],['v43 flex receipts','176 still recorded']
  ],'good')
const checked=observe(recovery,
  'Service restored','The team verified the live build, checkout rate and persisted receipts.',
  'Incident follow-up',[
    ['v41 failure rate','0.25%'],['Preserved receipts','176'],['Action','Reconcile sales']
  ],'good')
const alternate=observe(trouble,
  'Alternate incident','Imagine the same regression, this time after a breaking schema change.',
  'Compatibility report',[
    ['v41 requires','fare_total'],['Live schema','Column removed'],['v43 receipts','176']
  ],'bad')
const held=observe(alternate,
  'Recovery escalated','The team contains the incident and starts the data recovery plan before rerouting customers.',
  'Required before a swap',[
    ['Restore compatibility','Pending'],['Test old build','Pending'],['Retain sales','Required']
  ],'neutral')

function field(prompt,choices,correct,hints) {
  return {prompt,choices,correct,hints}
}
function scene(id,title,board,note,fields,after,explain,advance) {
  return {id,title,board:project(board),note,fields,after:project(after),explain,advance}
}
export const slotSteps=[
  scene('settings','Keep live sales in the right database',initial,
    'TICKET_DB must stay with its environment. FARE_MODE must follow the release, with classic for v41 and flex for v42. Neither setting is sticky yet.',
    [
      field('Which names should be marked as deployment slot settings?',[
        'FARE_MODE only','TICKET_DB only','Both names'
      ],1,[
        'That would keep the old fare calculation in production while moving the test database there.',
        '',
        'The alias should stay put. The fare calculation must travel with the app it belongs to.'
      ]),
      field('If you swapped now, before making that change, what would v42 get in production?',[
        'tickets-test and flex','tickets-live and flex','tickets-test and classic'
      ],0,[
        '',
        'A name such as TICKET_DB has no special treatment. It currently travels with v42.',
        'Both ordinary settings move with the build until you mark one as slot specific.'
      ])
    ],pinned,
    'An ordinary app setting follows the content. Making TICKET_DB sticky keeps the environment’s saved alias in place after a swap. FARE_MODE can still travel with the release.',
    'Prepare the preview'),
  scene('preview','Predict what staging will read',pinned,
    'The release owner wants to validate v42 under production settings before any passenger reaches it. Keep production online throughout.',
    [
      field('How should the operation begin?',[
        'Preview from production to staging',
        'Swap directly from staging to production',
        'Preview from staging to production'
      ],2,[
        'App Service prepares the source. Keep production as the target so the live app continues serving.',
        'A direct swap has no pause for your checks under target settings.',
        ''
      ]),
      field('Which values should the candidate see during the pause?',[
        'tickets-test and flex','tickets-live and classic','tickets-live and flex'
      ],2,[
        'During preview the source temporarily receives the target’s sticky app settings.',
        'FARE_MODE is free to move with v42. It keeps its flex value.',
        ''
      ])
    ],paused,
    'Preview temporarily applies the target’s slot-specific app settings to the source. Both slots can now see the live alias. The production route still serves v41.',
    'Choose a safe probe'),
  scene('probe','Test a fare without selling a ticket',paused,
    'The acceptance check must quote the agreed journey at €24 with no reservation, payment or cancellation. The team has verified read access.',
    [
      field('Which probe tests v42 under the required conditions?',[
        'GET /quote on staging',
        'GET /quote on production',
        'Book and then cancel on staging'
      ],0,[
        '',
        'Production still serves v41. A successful response there says little about v42.',
        'A cancellation still creates side effects. The candidate can reach the live alias.'
      ]),
      field('Why does zero customer traffic to staging still require care?',[
        'The preview routes each live request to both slots.',
        'Direct requests to staging can reach live data.',
        'The staged build inherits production’s managed identity.'
      ],1,[
        'The customer route has not switched or been duplicated. A separate staging endpoint is accessible to the team.',
        '',
        'Managed identities stay assigned to their slots. Which database a request reaches also depends on the active settings and permissions.'
      ])
    ],failed,
    'The staging hostname still reaches v42. It can read the live fare fixture even with zero customer traffic. A healthy process can still return the wrong price.',
    'Read the check results'),
  scene('cancel','Handle a failed preview',failed,
    'The release policy requires both a healthy process and the exact expected quote. The candidate is paused before the route switch.',
    [
      field('Which Azure CLI action fits this result?',[
        '--action reset','--action swap','--action preview'
      ],0,[
        '',
        'Completing the swap would expose the incorrect fare to customers.',
        'A preview is already paused. The failed check calls for cancelling it.'
      ]),
      field('What should be true after the safe action?',[
        'Staging runs v41 against tickets-test.',
        'Staging runs v42 against tickets-live.',
        'Staging runs v42 against tickets-test.'
      ],2,[
        'Cancelling does not exchange builds. The candidate remains in staging.',
        'The preview temporarily applied the live alias. Cancelling restores the staging setting.',
        ''
      ])
    ],cancelled,
    'Reset cancels a pending preview and reapplies staging’s saved configuration. No customer route changed. A later rollback after promotion needs another swap.',
    'Check the corrected build'),
  scene('complete','Bring the corrected build live',fixed,
    'The pipeline deployed v43 to staging and started a fresh preview. The release owner has approved promotion if the health and quote checks pass. The previous build must remain available.',
    [
      field('Which action finishes this pending operation?',[
        '--action preview','--action swap','--action reset'
      ],1,[
        'The preview is already running. A second preview does not complete it.',
        '',
        'Reset cancels the paused operation and leaves v41 live.'
      ]),
      field('Which build, mode and identity assignment will production have?',[
        'v43 · flex · id-stage','v43 · classic · id-live','v43 · flex · id-live'
      ],2,[
        'A managed identity remains assigned to its slot. It does not accompany the build.',
        'Only TICKET_DB was made sticky. The fare mode travels with v43.',
        ''
      ])
    ],promoted,
    'Completing the swap moves v43 and flex to production. The slot keeps its own managed identity and live alias. Staging now holds v41 and classic for a possible reversal.',
    'Inspect live checkouts'),
  scene('rollback','Decide whether to reverse the release',trouble,
    'Policy calls for restoring v41 when failures exceed 1% in a full 1,200-checkout window and v41 still supports the live schema. Staging has been protected from further deployments.',
    [
      field('Which conclusion follows from this window?',[
        '0.35% failed. Keep v43 live.',
        '3.5% failed. The rollback gate is met.',
        'The health probe passes. Defer the gate.'
      ],1,[
        'Convert the fraction to a percentage by multiplying 42 ÷ 1,200 by 100.',
        '',
        'A process can respond while passengers fail to check out. The policy uses checkout failures.'
      ]),
      field('How can you restore the previous build using the existing slots?',[
        'Swap staging into production again',
        'Run --action reset on the previous swap',
        'Change FARE_MODE back to classic on v43'
      ],0,[
        '',
        'Reset only cancels a pending preview. The previous swap is complete.',
        'Changing configuration would leave the failing v43 code live. Staging still holds v41.'
      ])
    ],restored,
    'The observed rate is 3.5%. Staging holds the previous build and its database compatibility is verified. Swapping the pair again restores v41. Verify live behavior after the switch.',
    'Verify the recovery'),
  scene('verify','Check what the rollback actually fixed',recovery,
    'Support needs evidence that checkout recovered across all fares. Finance is tracking a batch of flexible tickets sold while v43 was live.',
    [
      field('Which evidence best confirms service recovery against the policy?',[
        'The swap command returned successfully.',
        'The staging health endpoint is healthy.',
        'Live v41 failed 3 of 1,200 checkouts.'
      ],2,[
        'A successful operation confirms the switch. Passenger outcomes still need a separate check.',
        'Staging now holds v43. The service objective concerns real checkouts on the live build.',
        ''
      ]),
      field('What should finance do with the 176 flex receipts?',[
        'Reconcile them in the live database',
        'Find them in staging beside v43',
        'Recreate them because the swap erased them'
      ],0,[
        '',
        'The database is external. Its stored receipts do not travel with app content.',
        'A swap changes the running build and some configuration. It does not undo committed transactions.'
      ])
    ],checked,
    'The new window shows 0.25% checkout failures, inside policy. The 176 receipts are still in the live database. Reconcile them through the business process.',
    'Change one constraint'),
  scene('transfer','What if the old build cannot read the data?',alternate,
    'Rewind to the incident and change one fact. A migration removed a column required by v41. Orders already exist under the new schema. Preserve customer purchases.',
    [
      field('What is the safe recovery plan now?',[
        'Swap back immediately and reset the preview',
        'Contain impact and restore compatibility or deploy a tested fix',
        'Point v41 at the test database and swap it live'
      ],1,[
        'The old build still requires a missing column. A slot operation cannot restore it.',
        '',
        'A test database does not contain the live purchase history. The data change needs its own recovery path.'
      ]),
      field('What would preserve a rollback window in the next release?',[
        'Drop the old column alongside the first v43 deployment',
        'Keep both shapes compatible until v41 leaves the rollback window',
        'Mark the database alias sticky before dropping the column'
      ],1,[
        'Removing the old column immediately would break the fallback build.',
        '',
        'A sticky alias controls which database the app reaches. It cannot change that database’s schema.'
      ])
    ],held,
    'Keep both application versions compatible with the database throughout the rollback window. Add the new shape first, transition data and clients, then remove the old shape after the fallback is retired.',
    'Review the release')
]

export const finalBoard=project(checked)
