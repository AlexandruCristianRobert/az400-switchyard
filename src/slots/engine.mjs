// The saved settings and the values visible in a running process differ during preview.
// Keeping them separate makes cancel a projection change, never a rewrite of the database.
const live='tickets-live', test='tickets-test'
const mode=build=>build==='v41'?'classic':'flex'
const command=action=>'az webapp deployment slot swap --resource-group <group> --name <app> --slot staging --target-slot production --action '+action
const signal=(title,rows,status='neutral')=>({title,rows,status})
const clean=build=>({build,db:test,flag:mode(build),identity:'id-stage',traffic:'0%'})
const released=()=>({build:'v41',db:live,flag:mode('v41'),identity:'id-live',traffic:'100%'})

export function setup(build='v42',stickyDb=false) {
  return {
    production:released(),staging:clean(build),
    sticky:{db:stickyDb,flag:false},preview:false,receipts:{live:0,test:0},
    phase:'Staged',event:build+' is ready in staging. Customers still reach v41.',
    command:'',signal:signal('Release contract',[
      ['TICKET_DB','By environment'],['FARE_MODE','By build'],['Live build','v41']
    ])
  }
}

export function project(state) {
  const {preview,sticky,staging,production}=state
  const effective={...staging}
  if(preview) for(const key of ['db','flag']) {
    if(sticky[key]) effective[key]=production[key]
  }
  return {...state,staging:effective}
}

export function configure(state,key) {
  if(state.preview||!['db','flag'].includes(key)) return state
  const sticky={...state.sticky,[key]:!state.sticky[key]}
  const setting=key==='db'?'TICKET_DB':'FARE_MODE'
  const describe=flag=>flag?'Stays with slot':'Follows build'
  return {...state,sticky,command:'',
    event:setting+(sticky[key]?' now stays with its slot.':' now moves with the app content.'),
    signal:signal('After a completed swap',[
      ['TICKET_DB',describe(sticky.db)],['FARE_MODE',describe(sticky.flag)]
    ])
  }
}

export function preview(state) {
  if(state.preview) return state
  return {...state,preview:true,phase:'Preview paused',command:command('preview'),
    event:'Staging now runs with production’s slot-specific app settings. The traffic route is unchanged.',
    signal:signal('Preview window',[
      ['Validation host','Staging'],['Customer host','Production'],['Write checks','Prohibited']
    ])
  }
}

export function cancel(state) {
  if(!state.preview) return state
  return {...state,preview:false,phase:'Preview cancelled',command:command('reset'),
    event:'Staging has its saved configuration again. Production kept serving '+state.production.build+'.',
    signal:signal('Cancellation confirmed',[
      ['Staging database',state.staging.db],['Live build',state.production.build],['Pending swap','None']
    ],'good')
  }
}

export function swap(state) {
  // Read the saved values, not the temporary preview. Identities and host routes stay put.
  const move=(slot,other)=>({
    ...slot,build:other.build,
    db:state.sticky.db?slot.db:other.db,flag:state.sticky.flag?slot.flag:other.flag
  })
  const production=move(state.production,state.staging)
  const staging=move(state.staging,state.production)
  return {...state,production,staging,preview:false,command:command('swap'),
    phase:production.build==='v41'?'Swapped back':'Promoted',
    event:production.build+' now serves customers. '+staging.build+' is in staging.',
    signal:signal('Swap complete',[
      ['Production',production.build],['Staging',staging.build],['Next check','Live telemetry']
    ])
  }
}

export function probe(state) {
  if(!state.preview) return state
  const {build,db,flag}=project(state).staging
  const wrongDb=db!==live,wrongMode=flag!==mode(build)
  const price=wrongDb?'Test fixture':wrongMode?'Wrong mode':build==='v42'?'€46':'€24'
  const ok=price==='€24'
  return {...state,command:'',
    event:'A read-only check on staging requested the fare for the agreed test journey.',
    signal:signal('Staging checks',[
      ['GET /health','200 OK'],['Expected fare','€24'],['GET /quote',price]
    ],ok?'good':'bad')
  }
}

function sale(state) {
  const db=state.production.db
  const key=db===live?'live':'test'
  const receipts={...state.receipts,[key]:state.receipts[key]+1}
  return {...state,receipts,command:'',
    event:'A simulated sale through production left one receipt in '+db+'.',
    signal:signal('Receipts by database',[
      [live,String(receipts.live)],[test,String(receipts.test)]
    ],key==='live'?'good':'bad')
  }
}

function caution(board) {
  const {production:p,staging:s,preview,sticky}=board
  if(p.db!==live) return 'Production points at the test database. Simulated sales will land there. Inspect both values before changing stickiness.'
  if(p.flag!==mode(p.build)) return p.build+' expects '+mode(p.build)+'. The production fare mode was left behind.'
  if(preview) {
    if(s.db!==live) return 'Staging still sees the test database. Completing this swap would send the test alias to production.'
    if(s.flag!==mode(s.build)) return 'The candidate inherited the production fare mode. Completing this swap would pair the wrong setting with the new build.'
    return 'Staging can see the live database alias. Use a read-only probe. Sales in this experiment go through production.'
  }
  if(s.db===live) return 'Staging points at the live database. Review the saved settings before trying another swap.'
  if(!sticky.db) return 'The database alias will travel with the app. Preview the effect before swapping.'
  if(sticky.flag) return 'The fare mode will stay put while the build moves. Check whether the candidate can run with that mode.'
  return ''
}

const controlsFor=state=>[
  {key:'db',title:'Keep TICKET_DB with its slot',pressed:state.sticky.db,disabled:state.preview},
  {key:'flag',title:'Keep FARE_MODE with its slot',pressed:state.sticky.flag,disabled:state.preview},
  {key:'preview',title:'Start preview',disabled:state.preview},
  {key:'probe',title:'Check staging',disabled:!state.preview},
  {key:'cancel',title:'Cancel preview',disabled:!state.preview},
  {key:'swap',title:state.preview?'Complete swap':state.production.build==='v41'?'Swap directly':'Swap back',disabled:false},
  {key:'sale',title:'Simulate a sale',disabled:false},
  {key:'restart',title:'Reset experiment',disabled:false}
]

// These discoveries can happen in any order. They are local to the experiment and earn no study credit.
const goals=[
  {id:'check',title:'Quote a fare without selling a ticket',
    task:'Get a €24 quote from v43 in preview while passengers still reach v41.'},
  {id:'mode',title:'Catch a misleading health check',
    task:'Make the staging health check pass but the quote fail because v43 sees classic.'},
  {id:'ledger',title:'Find the receipt that stayed behind',
    task:'Send a simulated sale to tickets-test. Restore the original builds, settings and stickiness without erasing the receipt.'},
  {id:'ship',title:'Promote a verified candidate',
    task:'Promote v43 after a successful quote in the same preview. Keep live sales on tickets-live.'}
]
function discoveries(box,state,key) {
  const achieved=new Set(box.achieved)
  const {production:p,staging:s,sticky}=project(state)
  const candidate=p.build==='v41'&&s.build==='v43'
  const ready=key==='probe'&&candidate&&state.signal.status==='good'
  if(ready) achieved.add('check')
  if(key==='probe'&&candidate&&s.db===live&&s.flag==='classic') achieved.add('mode')
  if(!state.preview&&candidate&&p.db===live&&s.db===test&&p.flag==='classic'&&s.flag==='flex'&&
      sticky.db&&!sticky.flag&&state.receipts.test>0) achieved.add('ledger')
  if(key==='swap'&&box.verified&&p.build==='v43'&&p.db===live) achieved.add('ship')
  return {achieved:[...achieved],verified:state.preview&&(box.verified||ready)}
}

// Give one move at a time, even when the learner has accidentally pinned the wrong values.
function nextMove({state,verified},goal) {
  const {production:p,sticky,receipts}=state
  const original=p.build==='v41'&&p.db===live&&p.flag==='classic'
  const divert=goal==='ledger'&&receipts.test===0
  const keep=(db,flag)=>{
    if(sticky.db!==db) return ['db',db?'Keep the database alias in its current slot.':'Let the database alias move on the next swap.']
    if(sticky.flag!==flag) return ['flag',flag?'Keep the current fare mode in its slot.':'Let the fare mode move with the build.']
    return null
  }
  const settings=keep(!divert,goal==='mode')
  if(state.preview) {
    if(!original||settings||goal==='ledger') return ['cancel','Restore staging’s saved values so you can change the next swap.']
    if(goal==='ship'&&verified) return ['swap','The correct quote was verified in this preview.']
    return ['probe',goal==='mode'?'Compare the health status with the actual fare calculation.':'Test the price through the staging endpoint.']
  }
  if(divert&&p.db===test) return ['sale','Production points at the test alias. Watch which receipt counter changes.']
  if(p.build==='v43') {
    // On the return swap, retain the values v41 needs only if they are already in production.
    return keep(p.db===live,p.flag==='classic')||['swap','This returns v41 to the live alias and classic fare mode.']
  }
  if(!original) return ['swap','Put v41 back in staging so you can realign the settings on the return swap.']
  if(settings) return settings
  return divert?['swap','Both settings will move to production in this simulated release.']:
    ['preview','Pause with the target settings applied before customers switch builds.']
}

// The sandbox deliberately allows unsafe configurations so that their consequences can be observed.
export function newSandbox() {
  const state=setup('v43',true)
  return {state,log:[state.event],achieved:[],verified:false}
}
export function stepSandbox(box,key) {
  const previous=box.state
  if(!controlsFor(previous).some(c=>c.key===key&&!c.disabled)) return box
  if(key==='restart') return newSandbox()
  const operation={preview,probe,cancel,swap,sale}
  const state=key==='db'||key==='flag'?configure(previous,key):operation[key](previous)
  return {state,log:[state.event,...box.log.slice(0,5)],...discoveries(box,state,key)}
}
export function sandboxView(box) {
  const {state,log,achieved}=box
  const board=project(state)
  const controls=controlsFor(state)
  const progress=goals.map(goal=>{
    if(achieved.includes(goal.id)) return {...goal,done:true,hint:''}
    const [action,reason]=nextMove(box,goal.id)
    const control=controls.find(c=>c.key===action)
    const hint=(control.pressed?'Clear':'Select')+' “'+control.title+'”. '+reason
    return {...goal,done:false,action,hint}
  })
  return {board,controls,log,warning:caution(board),goals:progress}
}
