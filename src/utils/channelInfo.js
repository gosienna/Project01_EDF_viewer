/**
 * Helpers for describing a channel beyond its label: transducer, units,
 * ranges and prefiltering, as stored in the EDF signal header.
 */

const clean = (value) => String(value ?? '').trim()

const formatNumber = (value) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  return Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(6)))
}

export const formatChannelRange = (min, max, unit = '') => {
  const lo = formatNumber(min)
  const hi = formatNumber(max)
  if (!lo && !hi) return ''
  return `${lo} … ${hi}${unit ? ` ${unit}` : ''}`
}

export function getChannelTransducer(channel) {
  return clean(channel?.transducer)
}

/**
 * Labels that appear on more than one channel. Channels carrying such a label
 * need their transducer shown next to the name to tell them apart.
 */
export function findDuplicateLabels(channels) {
  const counts = new Map()
  for (const channel of channels ?? []) {
    const key = clean(channel?.label).toLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return new Set([...counts].filter(([, count]) => count > 1).map(([key]) => key))
}

export function isDuplicateLabel(channel, duplicateLabels) {
  return Boolean(duplicateLabels?.has(clean(channel?.label).toLowerCase()))
}

/**
 * The label, plus the transducer in parentheses when the label alone is
 * ambiguous within the recording.
 */
export function getChannelDisplayName(channel, duplicateLabels) {
  const label = clean(channel?.label)
  const transducer = getChannelTransducer(channel)
  if (transducer && isDuplicateLabel(channel, duplicateLabels)) {
    return `${label} (${transducer})`
  }
  return label
}

/**
 * Header details of one channel as [{ name, value }] rows, skipping empty ones.
 */
export function getChannelDetails(channel) {
  if (!channel) return []
  const unit = clean(channel.physicalDimension)
  const isAnnotation = Boolean(channel.isAnnotationChannel)
  const rows = [
    { name: 'Transducer', value: getChannelTransducer(channel) },
    { name: 'Unit', value: unit },
    {
      name: 'Sample rate',
      value: Number(channel.sampleRate) > 0 ? `${formatNumber(channel.sampleRate)} Hz` : '',
    },
    { name: 'Physical range', value: isAnnotation ? '' : formatChannelRange(channel.physicalMin, channel.physicalMax, unit) },
    { name: 'Digital range', value: isAnnotation ? '' : formatChannelRange(channel.digitalMin, channel.digitalMax) },
    { name: 'Prefiltering', value: clean(channel.prefiltering) },
    {
      name: 'Source',
      value: channel.isImported ? 'Parquet import' : isAnnotation ? 'EDF+ annotations' : '',
    },
  ]
  return rows.filter((row) => row.value)
}
