import { z } from 'zod'
const clean = z
  .string()
  .max(4096)
  .regex(/^[^\0\r\n]*$/)
export const commandSchema = z.strictObject({
  profileId: z.uuid(),
  executable: clean.trim().min(1),
  args: z
    .array(clean)
    .max(128)
    .refine(
      (args) =>
        !args.some((arg) =>
          /^(?:--?)?(?:token|password|api[_-]?key|authorization|secret)(?:$|[=: ])/i.test(
            arg,
          ),
        ),
    ),
  cwd: clean,
  dependencies: z.array(z.uuid()).max(100),
  ready: z.enum(['started', 'success', 'delay', 'tcp', 'http']),
  delay: z.int().min(1).max(3600),
  port: z.int().min(1).max(65535),
  route: clean.regex(/^\//),
  timeout: z.int().min(1).max(86400),
  retries: z.int().min(0).max(5),
  restart: z.enum(['never', 'failure', 'always']),
})
export const commandsSchema = z.array(commandSchema).max(100)
export const taskRequest = z.strictObject({
  projectId: z.uuid(),
  commands: commandsSchema,
})
export const runRequest = taskRequest.extend({
  target: z.uuid().optional(),
  language: z.enum(['zh', 'en']),
})
export const stopRequest = z.strictObject({
  projectId: z.uuid(),
  runId: z.uuid(),
  profileId: z.uuid().optional(),
})
export type Command = z.infer<typeof commandSchema>
export type Phase =
  | 'pending'
  | 'starting'
  | 'waiting'
  | 'ready'
  | 'retrying'
  | 'succeeded'
  | 'failed'
  | 'blocked'
  | 'stopping'
  | 'stopped'
export interface Progress {
  profileId: string
  phase: Phase
  attempt: number
  reason?: string
  pid?: number | null
  output?: string
}
export interface TaskStatus {
  runId: string
  running: boolean
  items: Progress[]
}
export interface TaskApi {
  active(): Promise<string[]>
  load(projectId: string): Promise<Command[]>
  save(request: z.infer<typeof taskRequest>): Promise<void>
  run(request: z.infer<typeof runRequest>): Promise<void>
  stop(request: z.infer<typeof stopRequest>): Promise<void>
  status(projectId: string): Promise<TaskStatus | null>
}
