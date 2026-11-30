import { MediaVisual } from './MediaVisual'

/** 详情信息行：左标签右值，空值显示「—」 */
export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-body">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="tabular text-right text-foreground">{value || '—'}</span>
    </div>
  )
}

/** 证件照片：有图显示缩略图，无图显示占位说明 */
export function PhotoTile({ src, label }: { src?: string; label: string }) {
  return (
    <div className="space-y-1.5">
      {src ? (
        <MediaVisual src={src} alt={label} className="h-28 w-full rounded-md" />
      ) : (
        <div className="flex h-28 items-center justify-center rounded-md bg-surface-2 text-caption text-subtle-foreground">
          暂无照片
        </div>
      )}
      <p className="text-center text-caption text-muted-foreground">{label}</p>
    </div>
  )
}
