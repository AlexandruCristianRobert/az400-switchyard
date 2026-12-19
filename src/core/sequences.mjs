// The first two blocks introduce a failure and let the learner change it.
// Ordering is pedagogical. The number in each row is the packing priority
// when a busy day cannot contain every activity. Lower numbers fit first.
const pack=(kind,ids,priority)=>ids.split(' ').map(id=>[kind+'/'+id,priority])
const lessons=(ids,priority=5)=>pack('brief',ids,priority)
const practice=(ids,priority=4)=>pack('lab',ids,priority)
const review=(ids,priority=6)=>ids.split(' ').map(id=>['peer/peer-'+id,priority])
export const sequences={
  flow:{
    aims:['Trace a dependency','Compare Azure and GitHub','Keep the evidence'],
    work:[
      [['incident/3.4',0],['lab/join',1],['assemble/jobs',2]],
      [['timing',2],['lab/gh-needs',3],['paired',3],['incident/3.2',3],['compare/condition',2],['lab/results',2]],
      [...practice('gh-status cleanup'),...lessons('3.2-04'),...review('3.2-a')]
    ],
    revisit:'3.4-b'
  },
  runner:{
    aims:['Choose the right worker','Fix the queue','Explain the next run'],
    work:[
      [['incident/3.3',0],['lab/trigger',1],['assemble/workflow',2],['compare/capacity',2]],
      [['lab/gh-filters',3],['incident/3.8',3],['lab/parallel',2],...lessons('3.3-03 3.3-04'),...review('3.8-b')],
      [...practice('guard strict gh-env'),...lessons('3.3-01 3.8-05 3.8-06'),...review('3.3-b')]
    ],
    revisit:'3.3-a'
  },
  launch:{
    aims:['Test a safe rollout','Practise a slot swap','Decide when to roll back'],
    work:[
      [['incident/3.5',0],['lab/ring',3],['rollout',1]],
      [['assemble/rollout',3],['slot',2],['compare/rollout',2],['incident/3.6',3],...lessons('3.6-03')],
      [['lab/rollback',3],['lab/dispatch',4],...lessons('3.5-06 3.6-04 3.2-01'),...review('3.6-a')]
    ],
    revisit:'3.6-b'
  },
  config:{
    aims:['Trace one artifact','Read the infrastructure plan','Check the release inputs'],
    work:[
      [['incident/3.1',0],['lab/artifact',1],...lessons('3.1-01 3.1-04')],
      [['incident/3.9',2],['assemble/bicep',2],['compare/infrastructure',2],['incident/3.7',3],...lessons('3.7-04 3.7-05')],
      [...practice('parameter output gh-output'),...lessons('3.6-02 3.4-08'),...review('3.9-b')]
    ],
    revisit:'3.1-b'
  },
  access:{
    aims:['Limit permissions','Connect without a secret','Check the boundary'],
    work:[
      [['incident/4.1',0],['lab/gh-token',1],['compare/identity',2],...lessons('4.1-07 4.1-05')],
      [['incident/4.2',2],['assemble/identity',2],['lab/gh-oidc',2],...lessons('4.2-03 4.2-01'),['lab/approval',3]],
      [['lab/gh-review',3],...lessons('3.4-07 4.1-01 4.1-03 4.1-09'),...review('4.2-a')]
    ],
    revisit:'4.1-b'
  },
  source:{
    aims:['Choose a branching policy','Recover shared work','Protect the release'],
    work:[
      [['incident/2.1',0],['assemble/git',1],...review('2.1-b',2),...lessons('2.2-05')],
      [['incident/2.2',2],['compare/git',2],...lessons('2.2-02 2.2-03 2.2-04 2.2-08'),...review('2.2-a')],
      [...practice('signal stages',3),...review('2.1-a 3.4-a')]
    ],
    revisit:'2.2-b'
  },
  teams:{
    aims:['Link work to delivery','Measure time in the queue','Share the evidence'],
    work:[
      [['incident/1.1',0],['assemble/flow',1],...lessons('1.1-02'),...review('1.1-a')],
      [['incident/1.2',2],['compare/metrics',2],...lessons('1.2-03 1.2-04 1.2-05 1.2-06 1.2-07')],
      [['incident/1.3',3],...lessons('1.3-01 1.3-03 1.3-04 1.3-06 1.3-07'),...review('1.3-a')]
    ],
    revisit:'1.2-a'
  },
  signals:{
    aims:['Find the security gap','Read the operational signals','Trace a slow request'],
    work:[
      [['incident/4.3',0],...lessons('4.3-04 4.3-07 4.3-02 4.3-05',3)],
      [['incident/5.1',2],...lessons('5.1-01 5.1-03 5.1-04 5.1-06 5.1-07 5.1-08 5.1-09 5.1-10')],
      [['incident/5.2',3],['assemble/kql',1],['compare/signal',2],...lessons('5.2-01 5.2-02',4),...review('5.2-b')]
    ],
    revisit:'5.1-b'
  }
}
