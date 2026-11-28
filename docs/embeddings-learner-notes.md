# Embeddings learner notes (PREIshare)

How these notes were made: I finished the warm-up sentence and answered a 5-question quiz before writing anything. The quoted lines are my own answers. Where the quiz corrected me, the correction is written down next to my answer, so the mistake is easy to spot again in later code reviews. Companion to `docs/semantic-search-requirements.md`.

## Plain-language definition

My warm-up sentence:

> An embedding turns property text into **a usable vector (a list of numbers)** so that similar meanings are **close together**.

- "Text" here means a whole sample listing description or a buyer's whole search phrase. The model reads all of it and makes **one** list for it, not a score for each keyword.
- An embedding is **not** a keyword index, **not** a summary, and **not** a score. It's only the list of numbers. The "how close are these two?" number is worked out later, by comparing two lists (Step 3).
- My first try at the second blank was "given a mathematical relationship score, to allow for prediction." That was wrong in two ways: nothing is predicted, and the score isn't part of the embedding.

## Tiny intuition (not real model output)

A made-up embedding only 3 numbers long, just to picture "near" vs "far":

- "lakefront cabin, quiet, strong Airbnb history" → [0.9, 0.8, 0.1]
- "waterfront cottage, peaceful, good short-term rental" → [0.88, 0.82, 0.12] (close to the cabin)
- "downtown loft near nightlife and offices" → [0.1, 0.2, 0.95] (far from the cabin)

Real embeddings are much longer (often hundreds or thousands of numbers), and no single number means anything a person can read on its own. The idea is the same, though: similar meaning gives similar number patterns.

## PREIshare examples from our requirements

- **Buyer query** (query 1 in the brief): "quiet cabin near water with good rental upside"
- **Listing A, should be close:** sample listing A, the waterfront getaway: "secluded retreat on the shoreline, strong vacation-rental history." It shares almost no words with the query.
- **Listing B, should be far:** sample listing C, the city condo: "downtown condo, steps from cafés and nightlife."
- **Why A is closer, in my words:**

  > "Quiet cabin near water is the same thing as a secluded retreat on the shoreline."

  Correction from the quiz: this works because the model turns each *whole* description into one list based on meaning. It does **not** work by giving matching keywords similar scores.

- **Shared word, different meaning:** a downtown loft ("city views, steps from nightlife and offices") and the lakeside retreat ("shoreline views, strong vacation-rental history") both say "views." My answer:

  > "We would want these two instances of views to not be closely related, because the intention behind each search is very different."

  Correction: they *won't* be close, and nobody arranges that. The overall meanings differ, so one shared word barely pulls their lists together. Shared words don't make two lists close, and different words don't keep them apart.

## Generation vs storage (do not mix these up)

My answer:

> "Our text is sent to an outside service which returns a list of numbers (outside database), and later our storage saves that list to be used later with searching."

| Stage | What happens | Where |
| --- | --- | --- |
| Generation | App code sends text to an embedding model (an outside service); a list of numbers comes back. | App side, outside the database (later: a TypeScript module) |
| Storage | That list is saved next to its **sample listing**. | Database (later: Supabase PostgreSQL + pgvector, an add-on that lets Postgres hold these lists) |

Everyday comparison: generation is the photo shop printing your photo, and storage is putting the print in the album. The album can't print, and the shop doesn't keep your album.

At search time, the buyer's query goes through **generation** too, and its list is then compared with the lists already in **storage**. How that comparison becomes a ranked list is Step 3.

PREIshare note: per the requirements brief, embeddings belong with the separate **sample listings**, not with sponsors' private `property_listings`. The exact storage design is decided in the data-model step.

## Misconceptions to watch for when reviewing agent code later

1. **Keyword thinking:** assuming a match needs shared words, or that the model scores individual keywords. (I made this mistake in question 1.)
2. **"The embedding is a score":** treating the list itself as the closeness number, or reading one number in the list as meaningful. (This was the drift in my warm-up.)
3. **"The sentence is stored inside the vector":** my answer was "No, the numbers represent meaning, not the original text." So if the app needs to show a description, that text must be saved separately as text.
4. **Mixing models or list lengths:** my answer was "The lists are different lengths, so they can't be compared." Deeper rule: even with equal lengths, each model has its own private "scorecard," so every listing and every query must be embedded by the **same model**. Changing models means making new embeddings for every saved listing.
5. **Confusing "create the embedding" with "save it to the database":** these are separate steps in separate places (see the table above). Check which one a piece of code is actually doing.

## What I can explain to a teammate in 60 seconds

> Embedding is a method used to assign a list of numbers to text. These numbers represent intention. This array is saved in databases, which are used with search engines to find terms whose meaning is close to the users search. For example, if a user searches for lakefront cabin, shoreline cottage is a close match that might pop up. City loft, on the other hand, would not be closely related.

## Open questions before similarity ranking (Step 3)

- How do we turn "closeness" between two lists into an ordered list of properties, best first?
- What does a "close enough" match look like? Should weak matches be hidden, or should every listing always be ranked?
- What happens if two different embedding models end up mixed in one table, and how would we notice?
- Which embedding model and list length will we use? (This is an open question in the requirements brief, decided in the data-model step.)
