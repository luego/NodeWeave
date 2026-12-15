<script lang="ts">
  import { ArrowRightToLine, ArrowRightFromLine, Calculator, Equal, Split, GitFork,
    Type, ChevronRight, FolderOpen, Blocks, Plus, Search } from '@lucide/svelte'

  let { hidden }: { hidden: boolean } = $props()
  const categories = [
    { name: 'Input', icon: ArrowRightToLine, items: ['Number', 'String', 'Boolean'] },
    { name: 'Math', icon: Calculator, items: ['Add', 'Subtract', 'Multiply', 'Divide'] },
    { name: 'Comparison', icon: Equal, items: ['Equal', 'Greater Than', 'Less Than'] },
    { name: 'Logic', icon: Split, items: ['AND', 'OR', 'NOT'] },
    { name: 'String', icon: Type, items: ['Concatenate', 'Length'] },
    { name: 'Conditional', icon: GitFork, items: ['Select'] },
    { name: 'Output', icon: ArrowRightFromLine, items: ['Display Result'] },
  ]
</script>

<aside {hidden} class="explorer" aria-label="Explorer">
  <details open class="programs">
    <summary class="heading"><ChevronRight class="arrow" size={14}/> Programs</summary>
    <div class="empty flex flex-col items-center gap-2">
      <FolderOpen size={29} strokeWidth={1.4}/> No programs yet
    </div>
  </details>
  <button class="add icon" disabled title="Program creation is unavailable" aria-label="New program"><Plus/></button>
  <h2 class="heading"><Blocks/> Node library</h2>
  <label class="search flex items-center gap-2"><Search size={15}/><input disabled placeholder="Search nodes…" aria-label="Search nodes"/></label>
  {#each categories as category}
    <details class="category">
      <summary style:--color={'var(--' + category.name.toLowerCase() + ')'}>
        <ChevronRight size={14} class="arrow"/>
        <category.icon size={17} color="var(--color)"/>
        {category.name}
        <span class="ml-auto text-xs">{category.items.length}</span>
      </summary>
      <ul aria-label="Planned nodes">
        {#each category.items as item}<li>{item}</li>{/each}
      </ul>
    </details>
  {/each}
</aside>
