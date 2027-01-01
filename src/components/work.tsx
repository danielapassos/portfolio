import { SiHashnode, SiOpenai, SiReebok, SiShopify } from 'react-icons/si'
import { Contact } from './contact'
import styles from './work.module.css'

// Compact company marks, printed in one ink.
const hype = <svg viewBox="0 0 24 24" fill="currentColor">
  <path d="M3 2h6v4c0 3-2 4-6 5h13V2h6v20h-6V12H3c4 1 6 2 6 5v5H3v-8c0-1-.5-1.6-2-1.7v-1.6c1.5-.1 2-.7 2-1.7Z" />
</svg>
const livepeer = <svg viewBox="0 0 24 24" fill="currentColor">
  <path d="M2 0h4v4H2zM2 10h4v4H2zM2 20h4v4H2zM10 5h4v4h-4zM10 15h4v4h-4zM18 10h4v4h-4z" />
</svg>
const niftify = <svg viewBox="0 0 24 24" fill="currentColor">
  <path d="M2 1.5h5l15 19V22.5h-5l-15-19zm14 0h6v11l-6-7zM2 11.5l6 7v4H2z" />
</svg>
const moment = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d="M10.5 1.6a10.5 10.5 0 0 0 0 20.8m3 0a10.5 10.5 0 0 0 0-20.8M8.6 15.5v-7l3.4 5 3.4-5v7" />
</svg>

const jobs = [
  ['OpenAI', 'Developer and Builder Engagement Lead', <SiOpenai key="openai" />],
  ['Shopify', 'Senior Developer Marketer', <SiShopify key="shopify" />],
  ['Hype Partners', 'Head of Developer Relations', hype],
  ['Hashnode', 'Head of Developer Relations', <SiHashnode key="hashnode" />],
  ['Livepeer', 'Developer Education Lead', livepeer],
  ['Niftify', 'Product Marketing Manager', niftify],
  ['Moment', 'Marketing Manager', moment],
  ['Reebok CrossFit', 'Content Strategist', <SiReebok key="reebok" />],
] as const

export const experience = jobs.map(([company, title]) => ({ company, title }))

export function Work() {
  return (
    <>
      <section className="content-width index-group" id="work" aria-labelledby="work-title">
        <h2 id="work-title">Work</h2>
        <ul className={styles.companies}>
          {jobs.map(([name, title, logo]) => (
            <li key={name} aria-current={name === 'OpenAI' ? 'true' : undefined}>
              <span className={styles.logo} aria-hidden="true">{logo}</span>
              <div>{name}<span className={styles.title}>{title}</span></div>
            </li>
          ))}
        </ul>
      </section>
      <section className="content-width index-group" id="elsewhere" aria-labelledby="elsewhere-title">
        <h2 id="elsewhere-title">Elsewhere</h2>
        <Contact />
      </section>
    </>
  )
}
