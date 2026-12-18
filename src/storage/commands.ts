import { commandsSchema, type Command } from '../shared/tasks'
import { assertAcyclicDependencies } from './dependency-graph'
import type { Workspace } from './model'
export function validateCommands(ids: string[], commands: Command[]) {
  const keys = commands.map((c) => c.profileId)
  if (
    new Set(keys).size !== keys.length ||
    keys.some((id) => !ids.includes(id))
  )
    throw new Error('Invalid task profile')
  assertAcyclicDependencies(
    keys,
    commands.flatMap((c) =>
      c.dependencies.map((prerequisiteTaskId) => ({
        taskId: c.profileId,
        prerequisiteTaskId,
      })),
    ),
  )
}
const key = (id: string) => 'terminal.commands.' + id
export function readCommands(data: Workspace, id: string) {
  const row = data.otherState.find((r) => r.key === key(id))
  if (row && row.version !== 1) throw new Error('Unsupported task version')
  return commandsSchema.parse(row?.value ?? [])
}
export function writeCommands(
  data: Workspace,
  id: string,
  commands: Command[],
) {
  data.otherState = data.otherState.filter((r) => r.key !== key(id))
  if (commands.length)
    data.otherState.push({ key: key(id), version: 1, value: commands })
}
