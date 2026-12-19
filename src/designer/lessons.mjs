import {designFor} from './draft.mjs'

export const sources={
  azure:{label:'Azure Pipelines conditions',url:'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops'},
  github:{label:'GitHub Actions dependencies',url:'https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds'},
  capacity:{label:'Azure parallel jobs',url:'https://learn.microsoft.com/en-us/azure/devops/pipelines/licensing/concurrent-jobs?view=azure-devops'}
}

const rows={
  join:{
    platform:'azure',selected:'Bundle',slots:2,
    setup:[['Seats',3],['Fares',5],['Bundle',2,['Seats']],['Ship',2,['Bundle']]],
    intro:'A ticket bundle can leave the station while fare tests are still running. Select Bundle and make both test jobs direct prerequisites. Keep the tests independent.',
    aim:'Require both Seats and Fares to pass before bundling. Only a good bundle may ship.',
    tip:'Select Bundle. In “Wait for”, keep Seats checked and add Fares. Inspect the new start time before checking.',
    example:[['Seats'],['Fares'],['Bundle','Seats','Fares'],['Ship','Bundle']],
    lesson:'The first available worker cannot run Bundle until both tests finish. With two slots it starts at minute 5, when the slower Fares test finishes.',
    prompt:'A new fare suite takes 8 minutes. Seats still takes 3. Two slots are free. When can Bundle start?',
    options:['At minute 3','At minute 8','At minute 11'],correct:1,
    reason:'Both tests start at minute 0. Bundle waits for the slower test, so it starts at minute 8. Adding durations would assume one slot.',
    recall:'Seats passes at minute 3. Fares fails at minute 5. What stops this ticket bundle from shipping?',
    rule:'Bundle directly needs both successes. A failed Fares job skips Bundle, so Ship cannot run through its normal dependency either.'
  },
  parallel:{
    platform:'github',selected:'API',slots:2,
    setup:[['Compile',3],['Unit',4,['Compile']],['API',6,['Unit']],['Publish',2,['API']]],
    intro:'The journey planner takes 15 minutes to publish. Both test jobs need Compile, but neither uses the other’s output. Rewire the tests and make Publish wait for both.',
    aim:'Finish in 11 minutes on two runners. A failure in either test must prevent publication.',
    tip:'Make API depend directly on Compile instead of Unit. Then add Unit alongside API in the Publish job.',
    example:[['Compile'],['Unit','Compile'],['API','Compile'],['Publish','Unit','API']],
    lesson:'The two test jobs use separate runners after minute 3. The six-minute API test determines when publishing starts.',
    prompt:'What happens if a third runner becomes available, with the same jobs and durations?',
    options:['The run still takes 11 minutes','It now takes 9 minutes','It drops to 6 minutes'],correct:0,
    reason:'Compile → API → Publish takes 3 + 6 + 2 minutes. More runners cannot shorten that chain.',
    recall:'Which dependency would turn the two independent checks into a 15-minute serial run?',
    rule:'Making API wait for Unit after Compile puts both tests on the same path. Publish must wait for that entire chain.'
  },
  capacity:{
    platform:'azure',selected:'Regional',slots:1,
    setup:[['Prepare',1],['Local',2,['Prepare']],['Express',7,['Prepare']],['Regional',3,['Prepare']],['Finish',1,['Local','Express','Regional']]],
    intro:'A timetable build must finish in 9 minutes. Keep the dependencies and declaration order unchanged. Change the number of parallel slots and watch how long Regional queues.',
    aim:'Find the fewest parallel slots that meet the deadline. Each slot runs one job at a time.',
    tip:'The longest test takes seven minutes. Could one worker finish both short tests while the other handles Express?',
    targetSlots:2,
    example:[['Prepare'],['Local','Prepare'],['Express','Prepare'],['Regional','Prepare'],['Finish','Local','Express','Regional']],
    lesson:'After Prepare, Local and Express start at minute 1. Regional uses the slot freed at minute 3. Express finishes last at minute 8. Finish needs another minute.',
    prompt:'With the same two slots, Express now takes only 3 minutes. How long does the run take?',
    options:['5 minutes','10 minutes','7 minutes'],correct:2,
    reason:'Local and Express start at minute 1. Regional waits until minute 3 and finishes at minute 6. Finish ends at minute 7.',
    recall:'Two workers are idle at the start. Why does Regional have a queue even though it depends only on Prepare?',
    rule:'At minute 1 three tests are ready for two slots. This model dispatches Local and Express first by declaration order. Regional waits two minutes.'
  },
  cleanup:{
    platform:'github',selected:'Ship',slots:2,fail:'Unit',
    setup:[['Build',2],['Unit',3,['Build']],['Smoke',4,['Build']],['Ship',2,['Unit','Smoke'],true],['Report',1,['Unit','Smoke']]],
    intro:'A failed test still lets a release through, and the job that should explain the failure disappears. Keep the current dependencies. Change only the run conditions of Ship and Report.',
    aim:'Ship only after both tests pass. Report must run after the tests finish, even if a test fails.',
    tip:'Select Ship and choose “All passed”. Then select Report and choose “Always”. Both jobs must still wait for both tests.',
    example:[['Build'],['Unit','Build'],['Smoke','Build'],['Ship','Unit','Smoke'],['Report','Unit','Smoke']],
    always:['Report'],
    lesson:'The dependency list controls what the job waits for. The condition controls whether it runs after that wait. Keep the override on reporting only.',
    prompt:'Smoke still passes at minute 6. Unit now runs longer and fails at minute 8. When does Report start?',
    options:['Never, because Unit failed','At minute 6','At minute 8'],correct:2,
    reason:'Always changes the success requirement. Report must still wait for both tests, so it starts when Unit finishes at minute 8.',
    recall:'Which two controls let reporting survive a failed test while keeping a release blocked?',
    rule:'Both jobs wait for the test jobs. Report uses always(). Ship keeps the default requirement that its prerequisites succeeded.'
  },
  create:{
    platform:'azure',selected:'Ship',slots:2,
    setup:[['Build',3],['Ship',2,['Build']]],add:{Test:5,Scan:4,Report:1},
    intro:'Design a release for the new refund service. Add Test, Scan and Report. Make Test and Scan start together after Build. Ship needs both tests. Report follows Ship even when Ship is skipped.',
    aim:'Keep two slots. The healthy path must finish in 11 minutes. A failed scan must stop shipping and still produce a report.',
    tip:'Add each missing job from the list. Give both tests Build as their only dependency. Replace the direct Build link in Ship with Test and Scan. Make Report wait for Ship and run Always.',
    example:[['Build'],['Test','Build'],['Scan','Build'],['Ship','Test','Scan'],['Report','Ship']],
    always:['Report'],
    lesson:'A release waits on the checks that protect it. The reporting job has a different purpose, so it remains eligible even if Ship is skipped.',
    prompt:'Scan fails at minute 7 and Test passes at minute 8. In this model, what result do you expect at minute 9?',
    options:['Ship skipped and Report finished','Ship running and Report waiting','Both Ship and Report skipped'],correct:0,
    reason:'The model resolves Ship after both prerequisites finish. It skips Ship at minute 8. Report uses always(), runs for one minute and finishes at minute 9.',
    recall:'If Ship itself fails after both tests pass, what should still be eligible and which setting allows it?',
    rule:'Report waits on Ship and uses always(). Its only purpose here is to record the outcome, so a failed shipment still produces a report.'
  },
  free:{
    id:'free',platform:'github',selected:'Package',slots:2,
    setup:[['Build',3],['Unit',5,['Build']],['Scan',4,['Build']],['Package',2,['Unit','Scan']],['Summary',1,['Package'],true]],
    title:'Free design',
    intro:'Connect up to eight jobs, adjust their durations and inject a failure. Edit the same dependency graph in Azure Pipelines or GitHub Actions YAML.',
    aim:'Use sample names only. The graph is saved in this browser. No scripts run and no cloud resources are created.'
  }
}

export function blueprint(id) {
  if(!Object.hasOwn(rows,id))return null
  const lesson={...designFor(id),...rows[id]}
  const minutes=Object.fromEntries(lesson.setup.map(([id,n])=>[id,n]))
  const durations={...minutes,...lesson.add}
  const jobs=lesson.setup.map(([id,,needs=[],always=false])=>({id,needs:needs.slice(),always}))
  const initial={platform:lesson.platform,jobs,minutes,slots:lesson.slots,fail:lesson.fail||null,
    checked:false,attempts:0,help:0,answer:null}
  const solution=lesson.example&&{...initial,minutes:durations,slots:lesson.targetSlots||lesson.slots,
    jobs:lesson.example.map(([id,...needs])=>({id,needs,always:!!lesson.always?.includes(id)}))}
  return {...lesson,durations,initial,solution}
}
