# Saved Properties sponsor demo script

Audience: a sponsor who does not write code.
Branch: `feature/saved-properties`
This file is the talk track only. It is not the rehearsal notes and not a pull request. The rehearsal is recorded in a later step.

Sources this script agrees with: `docs/saved-properties/delivery-plan.md` (stage 1, the sponsor demo) and `docs/saved-properties/feature-brief.md` (what a signed-in investor can do). Every button word and heading below was copied from the six screen files in the click map on 2026-11-30.

## Who this is for

We will click through the private Saved list in the PREIshare app you already have, running from the feature branch. We will not tour code, and we will not ask you to read any.

## What not to claim

Say these limits out loud if the sponsor asks "is this a new site?"

- This is not a new website and not a new hosting project. It is the same PREIshare app.
- We did not add a second embedding column, and we did not add a new similarity function. More like this reuses the search this app already had.
- We did not add a second listings table. Saving points at the demo listings that search already uses.
- This script is not proof the change is merged, and it is not proof it is already on the public Production URL. Today the public site does not have Saved Properties. It arrives only after the pull request, the green check, a human review, and the merge.
- We will not show passwords, keys, or `.env` values.
- Hiding the Save button is not what keeps the list private. The database only hands each signed-in person their own shortlist rows.

## People in the demo

- Investor A: the test account that saves properties. Do not write the email or password here.
- Investor B: a different test account you already have. Used only to show B cannot see A's shortlist. Do not create a new account system or a new database.

## Before the sponsor arrives

- Run the app from `feature/saved-properties`. The public site does not have this feature yet.
- Sign out first, so the demo starts as a visitor.
- Pick one search to use, for example one of the "Try:" examples on the search page. It needs to return at least two results, so you can save two properties. Then Remove still leaves one row behind.

## Things this repo does differently from the sample script

These come from reading the files. Say them plainly if they come up.

- **The Save button is on each search result card, not on the sponsor listing card.** `src/components/listings/ListingCard.tsx` shows a sponsor's own listings, with title, status, address, summary and asking price, and it has no Save button. The brief keeps those listings out of scope. Do not click there looking for Save.
- **There is no Remove button on the Saved page yet.** Remove is the same button on the search results. It reads "Saved — Remove" once a property is saved. So we open More like this first, then go back to search to remove one.
- **The Saved link is in the dashboard menu.** Opening it leaves the dashboard frame and shows the Saved page on its own.

> **Update (branch `feature/saved-ui-gaps`, not yet on Production):** the two gaps above are being closed. `/saved` gets the same Save / "Saved — Remove" button on each row, `/saved` and `/search` open inside the dashboard frame with **Sign out** at the top, and the menu gains a **Search** link. The page title moves into the dashboard header ("Saved properties"). The script above stays as it was rehearsed; follow the new clicks only after the change is checked on the Production URL.
>
> **Update (2026-12-01):** merged as pull request #121 and checked on the Production URL (director-reported PASS, recorded in `production-verification.md`). Remove now works from `/saved`, and Sign out is at the top of `/saved` and `/search`.

## Click map

Every beat below appears in this table. Every path is a file that already exists on this branch.

| Beat | What you click | Words on screen | File this click maps to | Why this shows the list is private |
| --- | --- | --- | --- | --- |
| 1. Sign in as Investor A | While signed out, type `/saved` after the app address. You land on the existing login page. Fill Email and Password, then click **Log in**. | Login page heading "Log in"; button "Log in" (then "Logging in..."); after sign-in, "Signed in as" plus A's email | `src/routes/saved.tsx` (sends a visitor who is not signed in to the existing login page) | The shortlist is not a public page. Nobody sees it without signing in. |
| 2. Save from a result card | On the search page, run a search, then click **Save** on the first result card | "Save" → "Saving…" → "Saved — Remove" | `src/components/search/SearchResults.tsx` and `src/components/listings/SavePropertyButton.tsx` | The save belongs to this signed-in account, not a shared company list. |
| 3. Same control on another result | Click **Save** on a second result card. Do not look for Save on sponsor listing cards. | Same words: "Save" → "Saving…" → "Saved — Remove". Sponsor listing cards show no Save button. | `src/components/search/SearchResults.tsx`, `src/components/listings/SavePropertyButton.tsx`, and `src/components/listings/ListingCard.tsx` (no button, by design) | Search listings are shared by everyone. Only the shortlist row is private. |
| 4. Open Saved | Go to the dashboard and click **Saved** in the menu | Address ends in `/saved`. "Your shortlist", "Saved properties", "Only you can see this list." Both saved properties are listed. | `src/components/layout/navConfig.ts` and `src/routes/saved.tsx` | The page loads this account's rows from the sign-in. Nobody types a user id into the address. |
| 5. More like this | Point at the **More like this** block under a saved property | "More like this"; while waiting, "Looking for similar listings…"; if none, "No similar listings yet." | `src/components/saved/MoreLikeThis.tsx` | Suggestions are similar listings from the same search the app already had. They are not another investor's saves. |
| 6. Remove one | Go back to the search page, run the same search, and click **Saved — Remove** on one saved result. Then open **Saved** again. | "Saved — Remove" → "Removing…" → "Save". Saved now shows one property. | `src/components/listings/SavePropertyButton.tsx` (on `src/components/search/SearchResults.tsx`), then `src/routes/saved.tsx` | Only this account's row is removed. The listing stays in search for everyone. |
| 7. Investor B | On the dashboard, click **Sign out**. Log in as Investor B. Click **Saved** in the menu. | "Sign out" → "Signing out..."; B's Saved page does not show A's properties. With no saves, it reads "You have not saved any properties yet. Search for a listing and choose Save." | `src/components/layout/navConfig.ts` and `src/routes/saved.tsx` | Same app, different signed-in person. Each shortlist belongs to its own account. |

## Talk track

Order: sign in, save two, open Saved, More like this, remove one, then Investor B. More like this comes before Remove, so the block is still on screen with a saved property under it.

### 1. Sign in as Investor A

Say: "First I'll try to open the Saved page without signing in, the way a stranger would."
Click: type `/saved` after the app's address. The app sends you to its existing login page, titled "Log in". Enter Investor A's email and password (don't read them aloud), then click **Log in**.
You should see: the dashboard, with "Signed in as" and Investor A's email at the top.
Privacy, in sponsor words: someone who is not signed in does not get a shortlist. The app sent them to log in instead.

### 2. Save a property from a result card

Say: "Investor A is looking for properties. I'll search, then save one I like."
Click: open the search page (address ends in `/search`), pick one of the "Try:" examples or type a phrase, then click **Search**. On the first result card, click **Save**.
You should see: the button briefly reads "Saving…", then "Saved — Remove".
Privacy, in sponsor words: this save is for Investor A only. It is not a shared company list.

### 3. Show the same control on another result

Say: "Every result has the same Save button. Search shows listings that everyone can see. Saving one doesn't hide it from anyone. It just adds it to my own list."
Click: **Save** on a second result card. It changes to "Saved — Remove" the same way.
If asked about the sponsor listing cards in the dashboard: "Those are sponsors' own listings. Saving is for the search listings, so those cards have no Save button."
Privacy, in sponsor words: we did not make the listing private. We added it to this investor's shortlist.

### 4. Open Saved

Say: "Now let's open Investor A's shortlist from the menu."
Click: go to the dashboard and click **Saved** in the menu. The address ends in `/saved`.
You should see: "Your shortlist", the title "Saved properties", the line "Only you can see this list.", and the two properties A just saved. Nothing on the page asks for a user id.
Privacy, in sponsor words: this page shows this account's list, based on who is signed in, not on anything typed in the address.

### 5. Open More like this

Say: "Under each saved property, the app suggests a few similar listings. It uses the same meaning-based search the app already had. Nothing new was added for this."
Point: the **More like this** block under a saved property.
You should see: the heading "More like this", then up to three similar listings. If it is still working, it says "Looking for similar listings…". If nothing is close enough, it says "No similar listings yet." Read out only what is on screen. Do not invent results.
Privacy, in sponsor words: these suggestions come from the shared listings, not from another investor's saved list. We did not add a second embedding column.

### 6. Remove one

Say: "We opened More like this first, while both properties were still saved. Now I'll take one off A's list. That doesn't delete the listing for anyone else. The Saved page doesn't have its own Remove button yet, so I'll do it from search."
Click: go back to the search page and run the same search. The saved results now read **Saved — Remove**. Click it on one of them. Then click **Saved** in the dashboard menu again.
You should see: the button goes "Removing…" then back to "Save". The listing is still in the search results. The Saved page now shows one property.
Privacy, in sponsor words: only this account's row changed. The listing is still there for everyone else.

### 7. Second investor cannot see the first shortlist

Say: "Now the important part: same app, a different person signed in."
Click: on the dashboard, click **Sign out**. Log in as Investor B. Click **Saved** in the menu.
You should see: Investor A's saved property is not there. If B has saved nothing, the page says "You have not saved any properties yet. Search for a listing and choose Save." If B has saves of their own, those are B's, not A's.
Privacy, in sponsor words: this is the proof. We didn't hide a button to make this work. Each shortlist belongs to the signed-in account, and the database only ever hands B the rows that belong to B.

Learner note (not for the sponsor): this is the per-account database rule, Row Level Security on the shortlist table. The server also reads who you are from the sign-in, never from the browser.

## Read-aloud check

- I can say this without opening a code file.
- Every beat maps to a path in the click map.
- No password, key, or `.env` value is in this file.
- I did not claim a new website, a new hosting project, a second embedding column, a new similarity function, or a finished Production deploy.
