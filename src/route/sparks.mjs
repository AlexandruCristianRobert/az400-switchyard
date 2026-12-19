// An optional two-way experiment at the start of each session. The last
// number points at the correct option when the corresponding input is set.
export const sparks={
  flow:{
    title:'When can Package start?',sub:'Two agents are available. Both tests start together.',
    nodes:['Fares','Tickets','Package'],a:3,b:5,
    code:['dependsOn: Fares','dependsOn: [Fares, Tickets]'],choices:['Minute 3','Minute 5'],answers:[0,1],
    why:['Fares finishes at minute 3. Package can use its free agent while Tickets is still running.','Package needs both jobs. The later one finishes at minute 5, so the two tests still run in parallel.'],link:'lab/join',action:'Edit this pipeline'
  },
  runner:{
    title:'Which job is waiting?',sub:'One Linux agent and one Windows agent are free. The first job needs Linux.',
    code:['Job 2 requires macOS','Job 2 requires Windows'],choices:['Job 2','Neither'],answers:[0,1],
    why:['A Windows agent cannot satisfy a macOS demand, even with a spare parallel slot.','The jobs can use separate compatible agents, assuming two parallel slots.'],link:'guide/3.3'
  },
  launch:{
    title:'Would you expand this canary?',sub:'Expand only at or below 1% failed purchases in the new version.',
    code:['New: 7 failures in 500 requests','New: 7 failures in 1,000 requests'],choices:['Expand','Hold'],answers:[1,0],
    why:['7 divided by 500 is 1.4%. Healthy stable traffic could hide this failure.','7 divided by 1,000 is 0.7%. The new version meets this particular gate.'],link:'rollout',action:'Try a rollout'
  },
  config:{
    title:'Which copy reaches production?',sub:'A container was tested at digest 9ac. The latest tag now resolves to b71.',
    code:['image: fares:latest','image: fares@sha256:9ac…'],choices:['9ac','b71'],answers:[1,0],
    why:['An image tag can move. A fresh pull resolves the current tag.','A pinned digest names a specific image. Here the digest is abbreviated for display.'],link:'guide/3.1'
  },
  access:{
    title:'Can this identity read a blob?',sub:'The identity uses Microsoft Entra ID. No other access grants or deny assignments apply.',
    code:['Container role: Reader','Container role: Storage Blob Data Reader'],choices:['Yes','No'],answers:[1,0],
    why:['Reader lets the identity inspect the resource through the control plane. It does not grant blob data access.','The data role includes permission to read blob contents inside that container.'],link:'guide/4.1'
  },
  source:{
    title:'Can this pull request merge?',sub:'Two approvals are required. No bypass or other checks apply.',
    code:['Approvals: 2, both dismissed','Approvals: 2, both current'],choices:['Yes','No'],answers:[1,0],
    why:['Dismissed reviews no longer contribute. Request fresh approvals on the change.','Both valid approvals count toward the required two.'],link:'guide/2.1'
  },
  teams:{
    title:'How long did delivery take?',sub:'The ticket opened Monday at 09:00, work began Wednesday at 09:00 and ended Friday at 09:00.',
    code:['Measure lead time','Measure cycle time'],choices:['2 days','4 days'],answers:[1,0],
    why:['Lead time includes the two days the work spent waiting.','Cycle time begins when the team starts active work.'],link:'guide/1.2'
  },
  signals:{
    title:'Which table would you query?',sub:'Use application-scoped Application Insights queries for this API.',
    code:['Inbound checkout requests','Outbound calls to the fare service'],choices:['requests','dependencies'],answers:[0,1],
    why:['The requests table holds inbound server requests.','Calls from the app to another service are dependencies.'],link:'guide/5.2'
  },
  repair:{
    title:'Will the release run?',sub:'The previous step failed. This step runs in the same job.',
    code:["condition: succeededOrFailed()","condition: succeeded()"],choices:['Run','Skip'],answers:[0,1],
    why:['This condition allows a failure. The run has not been canceled.','The previous failure makes the success test false.'],link:'trace',action:'Compare the two engines'
  }
}
