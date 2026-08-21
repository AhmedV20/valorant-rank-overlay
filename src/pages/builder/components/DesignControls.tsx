/** Design / icon pickers (theme + colors live in ThemeControls). */

import type { DesignId, IconStyle } from '../../../shared/overlay-config'
import { Chip, RowLabel } from './ui'

export default function DesignControls({
  design,
  icon,
  onDesign,
  onIcon,
}: {
  design: DesignId
  icon: IconStyle
  onDesign: (v: DesignId) => void
  onIcon: (v: IconStyle) => void
}) {
  return (
    <>
      <RowLabel>Layout design</RowLabel>
      <div className="opt-group">
        <Chip on={design === 1} onClick={() => onDesign(1)}>
          Design 1 · Wide
        </Chip>
        <Chip on={design === 2} onClick={() => onDesign(2)}>
          Design 2 · Card
        </Chip>
        <Chip on={design === 3} onClick={() => onDesign(3)}>
          Design 3 · Bar
        </Chip>
        <Chip on={design === 4} onClick={() => onDesign(4)}>
          Design 4 · Custom
        </Chip>
      </div>

      <RowLabel>Rank icon</RowLabel>
      <div className="opt-group">
        <Chip on={icon === 'real'} onClick={() => onIcon('real')}>
          Real Valorant icon
        </Chip>
        <Chip on={icon === 'svg'} onClick={() => onIcon('svg')}>
          Minimal SVG
        </Chip>
      </div>
    </>
  )
}
