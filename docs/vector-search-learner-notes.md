# Vector search learner notes (PREIshare)

Builds on `docs/semantic-search-requirements.md` (the example queries and success criteria) and `docs/embeddings-learner-notes.md` (my definition: "An embedding is a list of numbers assigned to text"). This file stays conceptual. It contains no schema and no SQL. The real database design and search function come in later steps and will be judged against section 7.

> ✏️ **Draft.** Sections marked ✏️ must be rewritten in my own words before merging. Delete each ✏️ line once that section sounds like me.

## 1. My plain-language definition

> ✏️ Rewrite in your own words.

Vector similarity ranking means: turn the buyer's search phrase into an embedding (one more list of numbers), compare it with the embedding already saved for each sample listing, give each listing a score for how close its meaning is, and show the closest listings first. Only the best few (the top-K) are shown, not every listing.

If every embedding were a dot on a big "map of meaning," the buyer's query becomes a new dot, and search picks the listing dots nearest to it.

## 2. How a search runs (steps I can explain)

1. A buyer types a natural-language query, for example query 1 from the brief: "quiet cabin near water with good rental upside."
2. **Generation (outside the database):** the app sends the query text to the **same embedding model** that was used for the listings and gets back a **query embedding**.
3. **Compare:** the query embedding is compared with the **stored embeddings** of the sample listings (storage, inside the database).
4. **Score:** each listing gets a **distance or similarity score** for how close its meaning is to the query.
5. **Rank and cut:** listings are sorted best match first, and only the **top-K** are kept (K = 5 to try first).

```text
[Buyer query text]
        |
        v  (generation, same model as the listings)
[Query embedding] ----compare----> [Stored sample-listing embeddings]
        |
        v
[A score for each listing] -> [Sort best-first] -> [Top-K listings shown]
```

The listings were embedded once, ahead of time. Only the query is embedded at search time.

## 3. Keyword search vs vector search (same query)

**Example query (query 1 in the brief):** "quiet cabin near water with good rental upside"

**Listing it should find (sample listing A):** "secluded retreat on the shoreline, strong vacation-rental history"

| Approach | What it asks | What happens with listing A |
| --- | --- | --- |
| Keyword | "Do the buyer's exact words appear in the text?" | Misses it. Listing A has no "cabin," "water," or "upside," so it never shows up. |
| Vector (semantic) | "Is the meaning nearby?" | Finds it. "Secluded" ≈ "quiet," "shoreline" ≈ "near water," "vacation-rental history" ≈ "rental upside," so listing A ranks near the top. |

Vector search can still miss when a listing's description is empty, misleading, or was never embedded. It ranks only what was embedded, and only as well as the text describes the property.

> ✏️ **My takeaway** (rewrite in your own words): PREIshare needs vector ranking because buyers describe *intent* in their own words, and every listing describes the same kind of home in different words. Keyword search only works when both sides happen to pick the same words.

## 4. Worked ranking examples (no real math required)

> ✏️ The blurbs below are a starting draft. Replace or edit them so they're listings you invented and can defend out loud.

### Example A: clear winner

Query (query 2 in the brief): "family-friendly home close to good schools"

| Listing blurb (short) | Expected rank | Why |
| --- | --- | --- |
| "4-bedroom house on a quiet cul-de-sac, two blocks from a top-rated elementary, big fenced yard" | 1 (best) | Same intent: room for kids, a calm street, a great school nearby. It never says "family-friendly" or "schools." |
| "3-bedroom townhouse near a community college, on a busy main road" | 2 (partial) | Some overlap (a home with bedrooms near education), but a college and a busy road don't match "family." |
| "Studio above a driving school, steps from bars and the bus station" | 3 (low) | **Keyword trap:** contains "school" and keyword search might rank it high, but the meaning (nightlife studio) is far from a family home. |
| "Industrial warehouse with loading dock and high ceilings" | 4 (lowest) | Unrelated meaning. |

What keyword search would do: the driving-school studio contains "school," so it can beat the cul-de-sac house, which has no matching words. Vector search should put the cul-de-sac house first.

### Example B: different words, same intent

Query: "cabin by the lake"

| Listing blurb (short) | Expected rank | Why |
| --- | --- | --- |
| "Rustic woodland retreat on the water with a private dock" | 1 (best) | Same idea: a small, simple getaway right on the water. No "cabin," no "lake." |
| "Downtown loft with lake views, rooftop bar, walk to offices" | lower | **Keyword trap:** it shares "lake," but it's a city loft, not a getaway. |

Why vector search should win: the retreat matches the *meaning* (rustic getaway + water). Why keyword search may fail: the retreat shares no exact words with the query, while the loft shares one ("lake") and could wrongly come out on top.

## 5. Top-K and scores (what I will check later)

- **Top-K:** return only the K nearest listings. I'll try K = 5 first. The brief's pass/fail checks look at the top 3, so K must be at least 3. Showing every listing would bury the good matches and look like no ranking happened.
- **Distance score:** *smaller* means closer (more similar). Sort smallest first.
- **Similarity score:** *larger* means closer (more similar). Sort largest first.
- **I will check which kind of score our search returns before trusting its sort order.** Sorting a distance largest-first would put the *worst* matches on top.
- A score only means something compared with other scores from the **same search**. A score of 0.8 on one query can't be compared with 0.8 on another query.
- A score alone isn't enough to debug a result. Each result should show the sample listing's id, a readable label or snippet, and the score. The brief also requires a visible score or rank number on every result.

## 6. What good ranking is *not*

- Not alphabetical order of titles.
- Not "newest listing first," unless we add that later as a separate product rule.
- Not keyword matching (for example a SQL `ILIKE` text match) dressed up and called semantic.
- Not comparing embeddings made by different models or with different list lengths (apples to oranges; see misconception 4 in my embeddings notes).
- Not returning sponsors' private `property_listings` rows. Per the brief, search covers only the sample set.

## 7. Assessment questions for a future match_properties-style function

> ✏️ Read each question out loud. Rewrite or cut any you can't explain, and add your own.

I will reject agent output later unless I can answer YES to every one of these:

1. **Same model:** is the query embedded with the **same model** (and so the same list length) as the sample listings? The app does the generation, and the function receives the query's list of numbers.
2. **Compares stored vectors:** does it compare the query embedding with the **stored listing embeddings**, not with the raw description text?
3. **Sort direction:** does it put the best match first, sorting a distance smallest-first or a similarity largest-first? Can I name which kind of score it returns?
4. **Top-K:** does it take a limit (K) and return no more than K rows? Does it work for K = 3, which the brief's top-3 checks need?
5. **Useful return fields:** does each row include at least the sample listing's id, a readable label or snippet, and the score, so I can explain why it appeared?
6. **No silent mixing:** does it avoid comparing embeddings from different models or list lengths, and would a mismatch fail loudly instead of returning nonsense?
7. **Meaning beats keywords:** on the sample data, does the different-words match (listing A for query 1) rank **above** a keyword-only distractor such as the "lake views" loft?
8. **Right data only:** does it search only the sample set, and never sponsors' private `property_listings`?
9. **Missing embeddings:** are listings that have no embedding left out, rather than crashing the search or showing up as top matches?
10. **Repeatable:** does the same query on unchanged data return the same top results in the same order (a success criterion in the brief)?

## 8. Link back to requirements

Example queries from `docs/semantic-search-requirements.md` that this ranking must satisfy:

- Query 1: "quiet cabin near water with good rental upside" → listing A in the top 3, farmland (D) not #1.
- Query 2: "family-friendly home close to good schools" → listing B in the top 3.
- Query 5 (control): "large acreage for growing crops" → farmland (D) ranked #1.

Success criteria this ranking model supports:

- "Running a natural-language query returns a list ordered from best to worst match, with a visible score or rank number on every result."
- "Queries 1–5 in the table above each meet their pass/fail check."
- "For query 1, a plain keyword search … does **not** return listing A, while semantic search does."
- "Running the same query twice on unchanged data returns the same top 3 in the same order."

## 9. Open questions for later steps

- Which distance measure will our pgvector setup use (for example cosine)? Name only for now. Does it report a distance or a similarity?
- What default K should the first search endpoint use: 5, or something else? (It must be at least 3.)
- What minimum fields should the first search page show next to each result?
- Should weak matches below some score be hidden, or is every listing always ranked? (Also an open question in the brief.)
- When two listings tie on score, what decides their order, so results stay repeatable?
