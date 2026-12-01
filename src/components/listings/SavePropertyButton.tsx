import { useRef, useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import {
  removeSavedProperty,
  saveProperty,
} from '../../server/saved-properties'

export type SavePropertyButtonProps = {
  /** The sample_listings id this button saves or removes. */
  propertyId: string
  /** Whether this property is already on the signed-in investor's shortlist. */
  initiallySaved: boolean
}

const FAILURE_MESSAGE =
  'We could not update your shortlist. Nothing was changed. Please try again.'
const SIGN_IN_MESSAGE =
  'Please sign in to use your shortlist. Nothing was changed.'

/**
 * Save or remove one property on the signed-in investor's shortlist.
 *
 * It sends only the property id. The server functions in
 * src/server/saved-properties.ts decide who the investor is from the session,
 * and Row Level Security keeps each shortlist private; this button never
 * chooses a user. The label changes only after the server says the save or
 * remove worked. On any failure the label stays as it was and a plain
 * sentence appears next to the button.
 */
export function SavePropertyButton({
  propertyId,
  initiallySaved,
}: SavePropertyButtonProps) {
  const saveFn = useServerFn(saveProperty)
  const removeFn = useServerFn(removeSavedProperty)
  const [saved, setSaved] = useState(initiallySaved)
  const [pending, setPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  // Blocks a second click that lands before React re-renders the disabled button.
  const inFlight = useRef(false)

  async function handleClick() {
    if (inFlight.current || !propertyId) return
    inFlight.current = true
    setPending(true)
    setErrorMessage('')
    try {
      if (saved) {
        const result = await removeFn({ data: { propertyId } })
        if (result.ok) {
          // removed: false means it was already gone; either way it is not saved now.
          setSaved(false)
        } else {
          setErrorMessage(
            result.code === 'unauthenticated' ? SIGN_IN_MESSAGE : FAILURE_MESSAGE,
          )
        }
      } else {
        const result = await saveFn({ data: { propertyId } })
        if (result.ok) {
          setSaved(true)
        } else {
          setErrorMessage(
            result.code === 'unauthenticated' ? SIGN_IN_MESSAGE : FAILURE_MESSAGE,
          )
        }
      }
    } catch (caught) {
      // Network or server crash: log for developers, show only the plain sentence.
      console.error('Could not update the shortlist', caught)
      setErrorMessage(FAILURE_MESSAGE)
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  let label = saved ? 'Saved — Remove' : 'Save'
  if (pending) label = saved ? 'Removing…' : 'Saving…'

  return (
    <div className="grid justify-items-start gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
        aria-busy={pending}
        className="h-10 rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-4 text-sm font-semibold text-[var(--lagoon-deep)] disabled:opacity-60"
      >
        {label}
      </button>
      {errorMessage ? (
        <p
          role="alert"
          className="m-0 rounded-lg border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm font-semibold text-[var(--sea-ink)]"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
