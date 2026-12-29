import { collections, type Collection } from '@/lib/stamp-collection'
import styles from './stamp-picker.module.css'

export function StampPicker({ value, onChange }: { value: Collection; onChange: (name: Collection) => void }) {
  return (
    <div role="group" aria-label="Stamp collection" className={styles.choices}>
      {collections.map(name => (
        <button type="button" key={name} aria-pressed={value === name} onClick={() => onChange(name)}>
          {name}
        </button>
      ))}
    </div>
  )
}
