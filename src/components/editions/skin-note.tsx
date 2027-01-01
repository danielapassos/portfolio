import localFont from 'next/font/local'
import css from './skin-note.module.css'

const inter = localFont({ src: '../../app/fonts/Inter.woff2', weight: '400', display: 'swap' })

export function SkinNote({ display = 'page' }: { display?: 'page' | 'terminal' }) {
  return (
    <p className={inter.className + ' ' + css.note} data-skin-note={display}>
      Refresh page to test another skin for this site :)
    </p>
  )
}
