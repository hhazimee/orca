/** Fork: owner avatars repeat across projects and fail to load offline, so projects keep letter marks. */
export const FORK_GITHUB_AVATAR_ICONS = false

export function forkDropsGitHubAvatar(source: string): boolean {
  return !FORK_GITHUB_AVATAR_ICONS && source === 'github'
}
