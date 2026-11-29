import { parseServerDate } from '../../utils/notificationHelpers'

export function dateTime(value) {
  const date = parseServerDate(value)
  return date ? date.toLocaleString() : 'No due date'
}
