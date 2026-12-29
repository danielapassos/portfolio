import JsBarcode from 'jsbarcode'
import type { readingReceipt } from '@/lib/posts'

export type Reading = typeof readingReceipt[number]
export type Ticket = ReturnType<typeof ticket>

const two = (n: number) => String(n).padStart(2, '0')
const months = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')

// The static ticket is issued when the page is rendered. The printer stamps
// a fresh copy in San Francisco time when the reader reaches the paper.
export function ticket(items: Reading[], now = new Date()) {
  const { day, month, year, hour, minute } = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map(part => [part.type, part.value])
  )
  const total = items.reduce((sum, item) => sum + item.minutes, 0)
  const serial = 'DB-' + year.slice(2) + month + day + '-' + two(items.length) + two(total)
  const barcode = { encodings: [] as { data: string }[] }
  JsBarcode(barcode, serial, { format: 'CODE128', displayValue: false })

  return {
    order: hour + minute,
    shortDate: day + '/' + month + '/' + year + '   SF   ' + hour + ':' + minute,
    stamp: day + ' ' + months[+month - 1] + ' ' + year + '   ' +
      two(+hour % 12 || 12) + ':' + minute + (+hour > 11 ? 'PM' : 'AM'),
    total,
    serial,
    bars: barcode.encodings.map(part => part.data).join(''),
  }
}
