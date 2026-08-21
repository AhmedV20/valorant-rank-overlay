/** Centered instructions popup (opened from the floating help button). */

import { DESIGN_SIZES, type DesignId } from '../../../shared/overlay-config'

const DESIGN_LABELS: Record<DesignId, string> = {
  1: 'Design 1 · Wide',
  2: 'Design 2 · Card',
  3: 'Design 3 · Bar',
  4: 'Design 4 · Custom',
}

export default function InstructionsModal({ design, onClose }: { design: DesignId; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="How to add the overlay to OBS"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <h3>
          <span className="live-dot" /> Add it to OBS — 30 seconds
        </h3>
        <ol className="modal-steps">
          <li>
            Copy the <strong>overlay URL</strong> at the bottom of the dashboard.
          </li>
          <li>
            In OBS: <strong>Sources → + → Browser</strong>, give it a name, press OK.
          </li>
          <li>
            Paste the URL into the <strong>URL</strong> field.
          </li>
          <li>
            Set <strong>Width × Height</strong> for your design — see the table below.
          </li>
          <li>
            Press OK — the background is transparent by default (unless you picked{' '}
            <strong>Solid</strong> in the design options).
          </li>
        </ol>

        <table className="size-table">
          <thead>
            <tr>
              <th>Design</th>
              <th>Width × Height</th>
            </tr>
          </thead>
          <tbody>
            {([1, 2, 3, 4] as DesignId[]).map((d) => (
              <tr key={d} className={d === design ? 'current' : ''}>
                <td>{DESIGN_LABELS[d]}</td>
                <td>
                  {DESIGN_SIZES[d].width} × {DESIGN_SIZES[d].height}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="modal-notes">
          <p>
            <strong>No refresh needed.</strong> The overlay refreshes its data by itself — just
            leave it running during your whole stream.
          </p>
          <p>
            <strong>Design 4 · Custom:</strong> drag the blocks in the preview, resize them with the
            corner dots, remove them with the × — your OBS link updates live.
          </p>
          <p>
            Works in Streamlabs Desktop and any browser-source software. Data from the{' '}
            <a href="https://henrikdev.xyz" target="_blank" rel="noreferrer">
              Henrik Dev API
            </a>
            . Not affiliated with Riot Games.
          </p>
        </div>
      </div>
    </div>
  )
}
