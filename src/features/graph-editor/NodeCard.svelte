<script lang="ts">
  import { categoryOf, type NodeData } from '../../models/node'
  import { categoryIcons } from '../node-library/icons'
  import { size } from './edit'

  let { data, selected }: { data: NodeData; selected: boolean } = $props()
  const category = $derived(categoryOf(data.kind))
  const Icon = $derived(categoryIcons[category])
</script>

<div class="card" class:selected style:--color={'var(--' + category.toLowerCase() + ')'}
  style:width={size.width + 'px'} style:height={size.height + 'px'}>
  <div class="flex items-center gap-2"><Icon size={16}/>{data.kind}</div>
  <strong class="truncate block">{data.label.trim() || data.kind}</strong>
  <small class="truncate block">{data.notes.trim() || category}</small>
</div>

<style>
  .card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
    overflow: hidden; color: var(--text); text-align: left;
  }
  .card > div {
    background: color-mix(in srgb, var(--color) 16%, var(--chrome));
    height: 31px; color: var(--color); padding: 0 12px; font-weight: 600; font-size: 12px;
  }
  .selected { outline: 2px solid var(--highlight); outline-offset: 2px }
  strong { margin: 6px 12px 0; font-size: 14px }
  small { margin: 0 12px; font-size: 12px; color: var(--muted) }
</style>
