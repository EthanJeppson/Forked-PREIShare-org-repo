# Saved Properties demo rehearsal

Written from my own rough notes, taken while I clicked. Where my notes don't say something, this log says "not noted" or "not observed". It never says "worked" for something I didn't write down.

## Where I rehearsed

- Date: 2026-11-30
- Branch: feature/saved-properties
- Script followed: docs/saved-properties/demo-script.md
- Place: local development server only (`npm run dev`)
- Local address I opened: http://localhost:3000
- This was not the Production URL and not a Preview URL.
- Test investor labels (no password): investor-a, investor-b

## Steps I followed

### Script step 1: Sign in as Investor A

- What the script told me to do: try `/saved` while signed out, land on the "Log in" page, then sign in as Investor A.
- What I did: signed in as investor-a.
- What I saw (heading, button, list, or error text): not noted. My note only says I signed in.
- Result: not observed. My notes do not record the words on screen after signing in. The signed-out redirect to the login page at the start of this step: not observed.

### Script step 2: Save a property from a result card

- What the script told me to do: search, then click Save on the first result card.
- What I did: saved a property from a search result card.
- What I saw (heading, button, list, or error text): not noted beyond "yes". I did not write down the button text.
- Result: not observed. My notes only say "yes"; they do not record the button words I saw.

### Script step 3: Same control on another result

- What the script told me to do: click Save on a second result card.
- What I did: saved a second result with the same control.
- What I saw (heading, button, list, or error text): not noted beyond "yes".
- Result: not observed. My notes only say "yes"; they do not record the button words I saw.

### Script step 4: Open Saved

- What the script told me to do: click Saved in the dashboard menu and see the "Saved properties" page with my saved properties.
- What I did: opened Saved.
- What I saw (heading, button, list, or error text): not noted beyond "yes". I did not write down the heading or how many rows.
- Result: not observed on the first pass. My notes only say "yes". On the second try (step 5 below) I saw the heading "Saved properties" and one saved row, "Four-bedroom house near a top-rated elementary".

### Script step 5: Open More like this

- What the script told me to do: point at the "More like this" block under a saved property on the Saved page.
- What I did: looked for More like this under the saved properties.
- What I saw (heading, button, list, or error text): nothing. There was no "More like this" button, and no "More like this" heading or list under the saved rows.
- Result: failed

### Script step 5, second try (same day, re-test with no code change)

- What I did: signed in as investor-a again on http://localhost:3000 and opened Saved. No code was changed between the first try and this one.
- What I saw: the "Saved properties" page with one saved row, "Four-bedroom house near a top-rated elementary" (Maple Ridge). Under it was the heading "More like this" and three listings: "Studio above a driving school · Harbor City", "Fully leased duplex near the university · College Hill", and "Vacant commercial lot zoned for retail · Prairie Bend".
- Result: worked. More like this is a heading with a short list, not a button. On the first try I was looking for a button. Why I saw nothing that time is not confirmed.

### Script step 6: Remove one

- What the script told me to do: go back to search and click "Saved — Remove" on one saved result, then open Saved again.
- What I did: removed one saved property.
- What I saw (heading, button, list, or error text): not noted beyond "yes". I did not write down the button text or what Saved showed afterwards.
- Result: not observed. My notes only say "yes"; they do not record the button words or what Saved showed afterwards.

### Script step 7: Second investor cannot see the first shortlist

- What the script told me to do: sign out, sign in as Investor B, open Saved.
- What I did: signed in as investor-b and looked at the shortlist.
- What I saw (heading, button, list, or error text): I could not see investor-a's saved properties. I did not note whether investor-b's list was empty or showed investor-b's own saves.
- Result: worked (investor-a's saves were not visible to investor-b)

### Signed-out visit to /saved

- What I did: opened `/saved` while signed out. Whether this was a private window: not noted.
- Where I landed: not noted.
- What I saw: I could not see investor-a's saved properties.
- Result: investor-a's list was not shown. Where the app sent me (the login page or somewhere else): not observed.

## Mismatches with the script

- **Script step 5, More like this:** the script says a "More like this" heading with up to three similar listings (or "Looking for similar listings…" / "No similar listings yet.") appears under each saved property. On the first try I saw nothing there: no heading, no list, no message. On the second try, with no code change, the heading and three similar listings showed. The first-try result stays recorded as failed. Before the real demo, I will point at the heading, not look for a button, and wait for "Looking for similar listings…" to finish.
- **Signed-out visit:** the script expects the app to send a signed-out visitor to the "Log in" page. I did not note where I landed, so this is not confirmed.
- No other mismatches noted. Steps 1, 2, 3, 4 and 6 are marked "not observed", because my notes do not record the words on screen for them. I will write those words down on the next rehearsal.

## Privacy note

- Second test account available: yes (investor-b)
- What I tried: signed in as investor-b and looked at the shortlist. Separately, I opened `/saved` while signed out.
- What I saw: investor-b did not see investor-a's saved properties. I did not note whether investor-b's shortlist was empty or held investor-b's own saves. Signed out, I also could not see investor-a's list.
- I did not note whether investor-b was in a private window or the same window after signing out. This is one local check in the browser, not a full proof of the database rule.

## What I will tell the sponsor

On my own computer, from the feature branch, I went through signing in, saving two properties from search, opening Saved and removing one, but I did not write down what the screen said for those steps, so I am not calling them confirmed yet. On a second look, Saved showed my saved property. A second investor could not see the first investor's saves. More like this did not show up on my first try. On a second try, with no code change, it showed three similar listings under a saved property, so I will rehearse that part once more before the demo. None of this is merged or on the public site.

## Honesty check

I wrote the facts from the screen first. These sentences match what I saw. I removed any sentence an agent added that I did not observe. No password, API key, or .env value is in this file.
