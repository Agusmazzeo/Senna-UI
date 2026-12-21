import type { CatalogFeature, FeatureDetail } from '@/types/vehicle'

interface Props {
  catalogFeatures?: CatalogFeature[]
  featuresDetail?: FeatureDetail[]
}

function groupByCategory<T extends { category?: string }>(items: T[]): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const key = item.category ?? 'General'
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})
}

export function FeaturesPanel({ catalogFeatures = [], featuresDetail = [] }: Props) {
  const hasCatalog = catalogFeatures.length > 0
  const hasDetail  = featuresDetail.length > 0

  if (!hasCatalog && !hasDetail) {
    return (
      <div className="border-2 border-dashed border-border rounded-2xl h-32 flex items-center justify-center text-xs font-mono uppercase tracking-widest text-text-muted">
        Sin equipamiento registrado
      </div>
    )
  }

  const catalogGroups  = groupByCategory(catalogFeatures)
  const detailGroups   = groupByCategory(featuresDetail)

  return (
    <div className="space-y-5">
      {/* ── Catalog features (standard equipment) ── */}
      {hasCatalog && (
        <div>
          {/* Section header */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Equipamiento de catálogo
            </span>
            <span className="text-xs font-mono text-text-muted ml-auto">{catalogFeatures.length} ítems</span>
          </div>

          <div className="space-y-3">
            {Object.entries(catalogGroups).map(([category, items]) => (
              <div key={category} className="bg-surface rounded-2xl border border-border overflow-hidden">
                <div
                  className="px-4 py-2.5 border-b border-border"
                  style={{ backgroundColor: '#F8F9FA' }}
                >
                  <span className="text-xs font-semibold text-text-secondary">{category}</span>
                </div>
                <div className="p-3 flex flex-wrap gap-2">
                  {items.map((f) => (
                    <span
                      key={f.id}
                      className="text-xs font-medium px-2.5 py-1 rounded-full border"
                      style={{
                        backgroundColor: '#E0F2FE',
                        borderColor: 'rgba(14,165,233,0.25)',
                        color: '#0284C7',
                      }}
                      title={f.label !== f.name ? f.label : undefined}
                    >
                      {f.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── User-added features ── */}
      {hasDetail && (
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#10B981' }} />
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Características adicionales
            </span>
            <span className="text-xs font-mono text-text-muted ml-auto">{featuresDetail.length} ítems</span>
          </div>

          <div className="space-y-3">
            {Object.entries(detailGroups).map(([category, items]) => (
              <div key={category} className="bg-surface rounded-2xl border border-border overflow-hidden">
                <div className="px-4 py-2.5 border-b border-border" style={{ backgroundColor: '#F8F9FA' }}>
                  <span className="text-xs font-semibold text-text-secondary">{category}</span>
                </div>
                <div className="p-3 flex flex-wrap gap-2">
                  {items.map((f) => (
                    <span
                      key={f.id}
                      className="text-xs font-medium px-2.5 py-1 rounded-full border"
                      style={{
                        backgroundColor: '#F0FDF4',
                        borderColor: '#BBF7D0',
                        color: '#15803D',
                      }}
                    >
                      {f.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
