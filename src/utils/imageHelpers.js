/**
 * Compresses and resizes an uploaded image File into a JPEG/PNG Data URL
 * so it can be reliably stored in localStorage and rendered immediately.
 */
export function resizeImageToDataUrl(file, maxWidth = 900, maxHeight = 700, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WEBP).'))
      return
    }

    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image size must be under 8 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image format.'))
      img.onload = () => {
        let { width, height } = img
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        resolve(canvas.toDataURL(outputType, quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Generates clean, crisp offline-safe SVG Data URLs for seeded campus items
 * so item photographs always render reliably with realistic visual context.
 */
export function createItemSvgDataUrl({ label, sublabel, accent = '#1f4283', bg = '#e8eef8', iconType = 'box' }) {
  const iconPaths = {
    laptop:
      '<rect x="175" y="105" width="250" height="155" rx="12" fill="#0f2547" stroke="#ffffff" stroke-width="4"/><rect x="190" y="120" width="220" height="122" rx="6" fill="#dbe6f6"/><path d="M145 268 h310 l-18 22 H163 z" fill="#1f4283"/>',
    card:
      '<rect x="180" y="118" width="240" height="154" rx="14" fill="#ffffff" stroke="#0f2547" stroke-width="5"/><rect x="180" y="118" width="240" height="44" rx="10" fill="#0f2547"/><circle cx="232" cy="212" r="24" fill="#dbe6f6" stroke="#1f4283" stroke-width="3"/><rect x="275" y="192" width="115" height="14" rx="5" fill="#1f4283"/><rect x="275" y="218" width="85" height="11" rx="5" fill="#93b5e3"/>',
    keys:
      '<circle cx="240" cy="185" r="46" fill="none" stroke="#0f2547" stroke-width="12"/><circle cx="240" cy="185" r="18" fill="#dbe6f6"/><path d="M278 185 h125 v24 h-26 v-12 h-22 v16 h-24 v-16 h-53" fill="#1f4283"/><rect x="185" y="220" width="54" height="32" rx="8" fill="#2563eb"/>',
    backpack:
      '<rect x="210" y="110" width="180" height="190" rx="34" fill="#0f2547"/><path d="M258 110 c0-26 84-26 84 0" fill="none" stroke="#1f4283" stroke-width="12"/><rect x="235" y="185" width="130" height="82" rx="14" fill="#1f4283" stroke="#93b5e3" stroke-width="3"/><line x1="252" y1="212" x2="348" y2="212" stroke="#dbe6f6" stroke-width="5" stroke-linecap="round"/>',
    bottle:
      '<rect x="255" y="88" width="90" height="28" rx="6" fill="#0f2547"/><rect x="240" y="118" width="120" height="182" rx="26" fill="#1f4283"/><rect x="240" y="165" width="120" height="65" fill="#dbe6f6"/><rect x="262" y="188" width="76" height="16" rx="6" fill="#0f2547"/>',
    headphones:
      '<path d="M205 205 v-20 a95 95 0 0 1 190 0 v20" fill="none" stroke="#0f2547" stroke-width="16" stroke-linecap="round"/><rect x="182" y="190" width="44" height="82" rx="18" fill="#1f4283"/><rect x="374" y="190" width="44" height="82" rx="18" fill="#1f4283"/>',
    book:
      '<rect x="198" y="102" width="204" height="196" rx="12" fill="#0f2547"/><rect x="220" y="102" width="16" height="196" fill="#2563eb"/><rect x="258" y="140" width="110" height="18" rx="5" fill="#ffffff"/><rect x="258" y="172" width="84" height="12" rx="4" fill="#93b5e3"/>',
    glasses:
      '<rect x="172" y="162" width="102" height="68" rx="18" fill="#dbe6f6" stroke="#0f2547" stroke-width="10"/><rect x="326" y="162" width="102" height="68" rx="18" fill="#dbe6f6" stroke="#0f2547" stroke-width="10"/><path d="M274 190 q26-16 52 0" fill="none" stroke="#0f2547" stroke-width="10"/>',
    box:
      '<rect x="200" y="112" width="200" height="176" rx="18" fill="#1f4283"/><path d="M200 162 h200" stroke="#ffffff" stroke-width="6"/><rect x="272" y="146" width="56" height="32" rx="6" fill="#dbe6f6"/>',
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <rect width="600" height="400" fill="url(#g)"/>
    <circle cx="520" cy="70" r="90" fill="${accent}" opacity="0.08"/>
    <circle cx="80" cy="340" r="110" fill="${accent}" opacity="0.07"/>
    ${iconPaths[iconType] || iconPaths.box}
    <text x="300" y="344" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="21" font-weight="700" fill="#0f2547">${escapeXml(label)}</text>
    <text x="300" y="370" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14" font-weight="500" fill="#475569">${escapeXml(sublabel)}</text>
  </svg>`

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
