/** Archive is a cutoff: activity after the archive time brings the chat back. */
export function isForkChatArchived(
  thread: { paneKey: string; latestTimestamp: number },
  archivedAt: Readonly<Record<string, number>>
): boolean {
  const at = archivedAt[thread.paneKey]
  return at !== undefined && thread.latestTimestamp <= at
}
