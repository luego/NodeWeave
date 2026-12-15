import { ArrowRightToLine, ArrowRightFromLine, Calculator, Equal, Split, GitFork, Type } from '@lucide/svelte'
import type { Category } from '../../models/node'

export const categoryIcons = {
  Input: ArrowRightToLine, Math: Calculator, Comparison: Equal, Logic: Split,
  String: Type, Conditional: GitFork, Output: ArrowRightFromLine,
} satisfies Record<Category, typeof Type>
