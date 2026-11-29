export function childrenOf(main) {
  return main?.children || main?.subcategories || main?.subCategories || []
}

export function categorySelection(categories, ids) {
  const main = categories.find((item) => ids.includes(String(item.id)) || childrenOf(item).some((child) => ids.includes(String(child.id))))
  return { mainId: main ? String(main.id) : '', subIds: childrenOf(main).filter((child) => ids.includes(String(child.id))).map((child) => String(child.id)) }
}

export default function CategorySelection({ categories = [], ids = [], onChange, emptyLabel = 'All categories' }) {
  const { mainId, subIds } = categorySelection(categories, ids)
  const main = categories.find((item) => String(item.id) === mainId)
  return <div className="space-y-3">
    <label className="block space-y-2 text-sm text-chalk-300"><span className="block">Main category</span>
      <select className="input-field w-full" value={mainId} onChange={(event) => onChange(event.target.value ? [event.target.value] : [])}>
        <option value="">{emptyLabel}</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    {main && childrenOf(main).length > 0 && <fieldset><legend className="text-sm text-chalk-300">Subcategories</legend>
      <p className="mt-1 text-xs text-chalk-400">Choose any subcategories. Filters match all selected subcategories.</p>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">{childrenOf(main).map((item) => {
        const id = String(item.id); const checked = subIds.includes(id)
        return <label key={id} className="flex items-center gap-2 text-sm text-chalk-200"><input type="checkbox" checked={checked} disabled={!checked && subIds.length >= 49} onChange={() => onChange([mainId, ...(checked ? subIds.filter((value) => value !== id) : [...subIds, id])])} />{item.name}</label>
      })}</div>
    </fieldset>}
  </div>
}
