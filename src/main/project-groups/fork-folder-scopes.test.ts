import { describe, expect, it } from 'vitest'
import type { ProjectGroup } from '../../shared/project/groups/project-group-types'
import { createProjectGroup } from '../../shared/project/groups/project-groups'
import { createNestedProjectGroupResolver } from './nested-repo-import'

describe('createNestedProjectGroupResolver', () => {
  it('groups folders holding 2+ repos, lifts lone repos and skips single-group wrappers', () => {
    const root = '/Users/x/Development'
    const repoPaths = [
      `${root}/ClaudeUsage`,
      `${root}/glow-power/apps/a`,
      `${root}/glow-power/apps/b`,
      `${root}/glow-power/docs/kg`,
      `${root}/anchor/site`,
      `${root}/clients/acme/web`,
      `${root}/clients/acme/api`
    ]
    const created: ProjectGroup[] = []
    const resolver = createNestedProjectGroupResolver({
      parentPath: root,
      groupName: '',
      mode: 'group',
      repoPaths,
      createGroup: (input) => {
        const group = createProjectGroup({ ...input, tabOrder: created.length })
        created.push(group)
        return group
      }
    })

    const chain = (path: string): string[] => {
      const names: string[] = []
      for (
        let g: ProjectGroup | undefined = resolver.getGroupForRepo(path);
        g;
        g = created.find((c) => c.id === g?.parentGroupId)
      ) {
        names.unshift(g.name)
      }
      return names
    }

    expect(chain(`${root}/ClaudeUsage`)).toEqual(['Development'])
    expect(chain(`${root}/glow-power/apps/a`)).toEqual(['Development', 'glow-power', 'apps'])
    expect(chain(`${root}/glow-power/docs/kg`)).toEqual(['Development', 'glow-power'])
    expect(chain(`${root}/anchor/site`)).toEqual(['Development'])
    expect(chain(`${root}/clients/acme/web`)).toEqual(['Development', 'clients/acme'])
  })
})
