/** Rank badge rendering: real Valorant tier PNG with an SVG fallback. */

const RANK_COLORS: Record<string, [string, string]> = {
  Iron: ['#5b5a58', '#3a3937'],
  Bronze: ['#a9713f', '#7a4d28'],
  Silver: ['#c9d3d6', '#8fa0a5'],
  Gold: ['#f2c94c', '#b98a12'],
  Platinum: ['#3dc7c0', '#1f8b86'],
  Diamond: ['#c86bff', '#8a2be2'],
  Ascendant: ['#3dffa0', '#0fae6c'],
  Immortal: ['#ff2f3d', '#7a0d16'],
  Radiant: ['#fff6b0', '#f2d233'],
  Unranked: ['#8a8a8a', '#4d4d4d'],
}

function rankBase(tier: string | null | undefined): string {
  if (!tier) return 'Unranked'
  const base = tier.split(' ')[0]
  return RANK_COLORS[base] ? base : 'Unranked'
}

export function svgBadge(tier: string | null | undefined, size = 50): string {
  const [c1, c2] = RANK_COLORS[rankBase(tier)]
  return `<svg width="${size}" height="${size}" viewBox="0 0 52 52">
    <defs><linearGradient id="rg${size}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient></defs>
    <polygon points="26,3 46,15 46,37 26,49 6,37 6,15" fill="url(#rg${size})" stroke="rgba(255,255,255,0.25)" stroke-width="1"/>
    <polygon points="26,11 39,18.5 39,33.5 26,41 13,33.5 13,18.5" fill="rgba(0,0,0,0.28)"/>
  </svg>`
}

export function setBadge(
  el: HTMLElement | null,
  tier: string | null | undefined,
  iconUrl: string | undefined,
  size: number,
  useReal: boolean,
): void {
  if (!el) return
  if (useReal && iconUrl) {
    const img = document.createElement('img')
    img.className = 'rank-img'
    img.style.width = img.style.height = `${size}px`
    img.src = iconUrl
    img.alt = tier ?? 'rank'
    img.onerror = () => {
      el.innerHTML = svgBadge(tier, size)
    }
    el.replaceChildren(img)
  } else {
    el.innerHTML = svgBadge(tier, size)
  }
}
