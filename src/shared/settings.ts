export const locationIds = [
  'installation',
  'launcher',
  'runtime',
  'workspace',
  'projects',
  'session',
  'history',
  'preferences',
  'project',
  'activeRuns',
] as const
export type LocationId = (typeof locationIds)[number]
export interface LocationInfo {
  id: LocationId
  path: string
  exists: boolean
}
export interface SettingsInfo {
  version: string
  cacheBytes: number | null
  locations: LocationInfo[]
}
export interface SettingsApi {
  inspect(projectId: string | null): Promise<SettingsInfo>
  reveal(request: { id: LocationId; projectId: string | null }): Promise<void>
  clearCache(): Promise<number | null>
}
