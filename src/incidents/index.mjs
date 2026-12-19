import { traceability } from './traceability.mjs'
import { metrics } from './metrics.mjs'
import { communication } from './communication.mjs'
import { branches } from './branches.mjs'
import { repositories } from './repositories.mjs'
import { packages } from './packages.mjs'
import { testing } from './testing.mjs'
import { agents } from './agents.mjs'
import { authoring } from './authoring.mjs'
import { rollout } from './rollout.mjs'
import { deployment } from './deployment.mjs'
import { infrastructure } from './infrastructure.mjs'
import { maintenance } from './maintenance.mjs'
import { bicep } from './bicep.mjs'
import { identity } from './identity.mjs'
import { federation } from './federation.mjs'
import { scanning } from './scanning.mjs'
import { monitoring } from './monitoring.mjs'
import { telemetry } from './telemetry.mjs'

export const incidents = [
  traceability,
  metrics,
  communication,
  branches,
  repositories,
  packages,
  testing,
  agents,
  authoring,
  rollout,
  deployment,
  infrastructure,
  maintenance,
  bicep,
  identity,
  federation,
  scanning,
  monitoring,
  telemetry,
]
