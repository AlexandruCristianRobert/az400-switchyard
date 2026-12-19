// Each variant has a known trace. We never interpret user YAML or execute a command.
const processDocs='https://learn.microsoft.com/en-us/azure/devops/pipelines/process/'
export const timingSources=[
  ['variables','Define and reference pipeline variables'],
  ['runs','How a pipeline run processes YAML and tasks'],
  ['set-variables-scripts','Set variables in scripts and pass job outputs'],
  ['expressions','Expressions and the dependencies context']
].map(([page,label])=>({label,url:processDocs+page+'?view=azure-devops'}))

const template='${{ variables.cover }}'
const macro='$(cover)'
const update="echo '##vso[task.setvariable variable=cover]snow'"
const pair=(a,b)=>"echo '"+a+" / "+b+"'"
const cover=['variables:','  cover: pine']
const option=(label,feedback)=>({label,feedback})

// One logging command, two reads. Split the script or change the final read.
function local({split=false,live=false}={}) {
  const reading=split?'snow':'pine'
  const firstSlot=live?macro:'pine'
  const lastSlot=live?'snow':'pine'
  const lines=[
    ...cover,
    'steps:',
    '- bash: |',
    '    '+update,
    (split?'- bash: ':'    ')+"echo '$(cover)'",
    '- bash: '+pair(live?macro:template,macro)
  ]
  return {
    yaml:lines.join('\n'),
    values:[pair(firstSlot,macro),reading,lastSlot+' / snow']
  }
}

// Two ordinary jobs in one stage. Each change affects a different binding.
function handoff({freeze=false,own=false}={}) {
  const exported=freeze?'pine':'snow'
  const issued=own?'pine':exported
  const mapping=own?'variables.cover':"dependencies.Proof.outputs['pick.tone']"
  const lines=[
    ...cover,
    'jobs:',
    '- job: Proof',
    '  steps:',
    '  - bash: '+update,
    "  - bash: echo '##vso[task.setvariable variable=tone;isOutput=true]"+(freeze?template:macro)+"'",
    '    name: pick',
    '- job: Print',
    '  dependsOn: Proof',
    '  variables:',
    '    issued: $[ '+mapping+' ]',
    '  steps:',
    '  - bash: '+pair(macro,'$(issued)')
  ]
  return {
    yaml:lines.join('\n'),
    values:['tone = '+exported,'issued = '+issued,'pine / '+issued]
  }
}

export const lessons=[
  {
    title:'One job',
    file:'ticket-cover.yml',
    intro:'Switchyard prints souvenir tickets. A Bash task changes the cover from pine to snow. Predict which design appears on the proof.',
    primer:{
      title:'How do I read these lines?',
      text:[
        'A job runs steps in order. Each `- bash:` starts a task. The vertical bar keeps the indented lines together in one script. An `echo` normally prints text.',
        'Azure builds the plan before any task starts. It replaces `${{ variables.cover }}` with the value written in the YAML. That piece of text is now fixed.',
        'The agent fills in every `$(cover)` in a script just before running that task. It recognises `##vso[task.setvariable …]` as an instruction to update the value for later tasks.'
      ]
    },
    base:local(),
    steps:[
      {
        title:'Build the plan',label:'Final script in the plan',lines:[2,7],
        prompt:'Before any task runs, what does the last script look like?',
        correct:1,
        choices:[
          option(pair('pine','pine'),'Only the template has been filled in. The macro stays in the plan until the agent prepares this task.'),
          option(pair('pine',macro),'The template takes pine from the YAML. The macro is still waiting for this task to start.'),
          option(pair('pine','snow'),'The change to snow needs a running task. The plan is built before that update can happen.')
        ],
        effect:'The first slot is fixed at `pine`. The second slot is still `$(cover)`.'
      },
      {
        title:'Run the first task',label:'First printed line',lines:[4,5,6],
        prompt:'What does the echo just after the update print?',
        correct:2,
        choices:[
          option('snow','Both commands are in one task. Its entire script was prepared before the update ran.'),
          option('$(cover)','The macro has a value. The agent fills it in before Bash sees the single quotes.'),
          option('pine','The agent handed Bash a script that already said `echo \'pine\'`. A logging command cannot rewrite that script.')
        ],
        effect:'The first task prints `pine`. The agent now has `snow` for the next task.'
      },
      {
        title:'Run the next task',label:'Final printed line',lines:[7],
        prompt:'Which pair appears on the proof?',
        correct:0,
        choices:[
          option('pine / snow','The template kept the original design. The agent now fills the remaining macro with snow.'),
          option('snow / snow','Only the second slot is a macro. The first became plain text when Azure built the plan.'),
          option('pine / pine','The new Bash task gets its own macro expansion. It sees the change made by the first task.')
        ],
        effect:'Bash receives `echo \'pine / snow\'`. Two references to one variable can show different values.'
      }
    ],
    compare:{
      prompt:'How could you make both designs agree?',
      instruction:'Try an edit. Watch which line changes first and which value survives.',
      variants:[
        {
          label:'Move the first read to its own task',
          changed:[6],...local({split:true}),
          why:'A new task reads `snow` immediately. The final template still says `pine`, so the two designs on the proof still disagree.'
        },
        {
          label:'Use two macros in the final script',
          changed:[7],...local({live:true}),
          why:'Both slots now wait for the final task. It starts after the update, so both designs are `snow`.'
        }
      ]
    }
  },
  {
    title:'Two jobs',
    file:'ticket-print.yml',
    intro:'Proof chooses a cover. Print runs in a separate job in the same stage. Trace the value that reaches the printer.',
    primer:{
      title:'How does an output cross jobs?',
      text:[
        'An ordinary `task.setvariable` update stays in its job. A named step can publish a value with `isOutput=true`. A later task in that same job reads a named output as `$(stepName.variableName)`.',
        'In another job, `dependsOn` identifies the producer. A runtime expression like `$[ dependencies.A.outputs[\'send.colour\'] ]` reads the output of step `send` in job `A` when Azure prepares the consumer job.',
        'The runtime expression must fill the entire value of that variable definition. Give the value a local name, then read it with a macro in the consumer task.'
      ]
    },
    base:handoff(),
    steps:[
      {
        title:'Publish from Proof',label:'Output of pick',lines:[6,7,8],
        prompt:'What value does the step named pick publish?',
        correct:2,
        choices:[
          option('tone = pine','The update runs in the task before pick. The macro in pick can already see that change.'),
          option('tone = $(cover)','The agent expands this macro before running the script, even inside the logging command.'),
          option('tone = snow','The first task sets cover to snow. The next task reads it and publishes it as the output tone.')
        ],
        effect:'The producer is `Proof`. Its named step `pick` publishes the key `pick.tone`. A later task in this job would read `$(pick.tone)`.'
      },
      {
        title:'Prepare Print',label:'Variable in Print',lines:[9,10,11,12],
        prompt:'When Proof finishes, what does the runtime expression assign in Print?',
        correct:0,
        choices:[
          option('issued = snow','Print depends on Proof, so this job can look up the output by job, step and variable.'),
          option('issued = pine','Pine is the root value of cover. This expression reads the published key pick.tone instead.'),
          option('issued = $(cover)','The producer already expanded its macro. The runtime lookup returns the published text.')
        ],
        effect:'`$[ … ]` fills the whole value of `issued`. The agent can use that local name in the next script.'
      },
      {
        title:'Print the ticket',label:'Printed line',lines:[2,14],
        prompt:'Which pair does the Print task send to the printer?',
        correct:1,
        choices:[
          option('snow / snow','Proof changed its local cover. A job dependency does not copy every variable into Print.'),
          option('pine / snow','Print still has the root cover, pine. Its new variable issued contains the exported design, snow.'),
          option('pine / pine','Only cover takes its root value. The alias issued was filled from the output of Proof.')
        ],
        effect:'The alias `issued` carries the change across jobs. The ordinary update to `cover` stays in Proof.'
      }
    ],
    compare:{
      prompt:'Why might the printer show pine twice?',
      instruction:'Try each edit. Both change the final line, but the first difference occurs at a different point.',
      variants:[
        {
          label:'Publish the template value in Proof',
          changed:[7],...handoff({freeze:true}),
          why:'The first difference is in `pick`. Azure fixed its template at `pine` before the update. Print faithfully reads the older design.'
        },
        {
          label:'Read the local cover in Print',
          changed:[12],...handoff({own:true}),
          why:'Proof still exports `snow`. The first difference is the lookup in Print. It now reads its own `cover` value, `pine`, and ignores the output.'
        }
      ]
    }
  }
]

// New names and scripts for the independent check. The blanks are literal placeholders.
export const transfers=[
  {
    title:'Journey planner',file:'planner.yml',lines:[5,6,7],
    prompt:'Which two lines of ordinary output appear, in order?',
    yaml:[
      'variables:',
      '  batch: early',
      'steps:',
      '- bash: |',
      "    echo '##vso[task.setvariable variable=batch]late'",
      "    echo '$(batch)'",
      "- bash: echo '$(batch) / ${{ variables.batch }}'"
    ].join('\n'),
    correct:1,
    choices:[
      option('late\nlate / early','The first read shares the writer’s task. It was already filled in before the update ran.'),
      option('early\nlate / early','The first task starts with early. The next macro sees late, but the template was fixed at early before either task.'),
      option('early\nlate / late','The second task gets a fresh macro value. Its template slot was already filled with early during planning.')
    ],
    rule:'Mark the task boundaries before tracing macros.'
  },
  {
    title:'Pass artwork',file:'artwork.yml',lines:[2,3,4,5],
    prompt:'Which macro fills the blank so the next task in this job prints winter?',
    yaml:[
      'steps:',
      "- bash: echo '##vso[task.setvariable variable=edition;isOutput=true]winter'",
      '  name: choose',
      '  displayName: Publish',
      "- bash: echo '___'"
    ].join('\n'),
    correct:2,
    choices:[
      option('$(edition)','This bare name fits an ordinary same-job variable. The writer explicitly set isOutput=true.'),
      option('$(Publish.edition)','Publish is the display label. The output key uses the step identifier in the name field.'),
      option('$(choose.edition)','A later task in this job reads the named output by combining step name choose and variable name edition.')
    ],
    rule:'For a same-job output marked isOutput=true, read $(step.variable).'
  },
  {
    title:'Station guide',file:'guide.yml',lines:[4,5,7,9,11],
    prompt:'What replaces the blank so Upload prints guide/atlas?',
    yaml:[
      'jobs:',
      '- job: Tag',
      '  steps:',
      "  - bash: echo '##vso[task.setvariable variable=slug;isOutput=true]atlas'",
      '    name: save',
      '- job: Upload',
      '  dependsOn: Tag',
      '  variables:',
      '    folder: ___',
      '  steps:',
      "  - bash: echo 'guide/$(folder)'"
    ].join('\n'),
    correct:0,
    choices:[
      option("$[ dependencies.Tag.outputs['save.slug'] ]",'Upload depends on Tag. Its runtime lookup reads the named output into folder, then the task inserts that value after guide/.'),
      option("$[ dependencies.Tag.outputs['slug'] ]",'The key needs the step name as well as the variable. The named step in Tag is save.'),
      option("$(dependencies.Tag.outputs['save.slug'])",'A macro reads a variable by name before a task. It cannot perform a dependency lookup for a job variable.')
    ],
    rule:'Map job outputs with a whole runtime expression, then use the local macro.'
  }
]
