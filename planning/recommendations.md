# BandLords recommendations at launch

**Founder review draft**

## Confirmed behaviour

- Show a daily band and song. Taste comes first by default, with proximity favouring artists who are similarly relevant.
- Offer a **Local first** setting that prioritises discovery in the fan’s selected scene. Label a nationwide pick when suitable local matches are limited.
- Prioritise Indian rock and metal artists. Give a short reason for a pick and display trivia only when there is a checked source.
- Ask fans for location, preferred genres, and favourite artists during skippable onboarding. Use their artist choices as explicit taste signals.

## Proposed ranking and daily behaviour

1. **Choose candidates.** Use published Indian catalogue entries. For the daily song, start with tracks that have a usable official Spotify or YouTube link. A band can be eligible for the band slot based on its published profile and available metadata.
2. **Rank by preference.** Start with a content-based ranking using preferred genres, favourite artists or music, and optional vocal style, languages, and heaviness where the catalogue has reliable tags. In the default mode, use place to favour closely matched candidates. In **Local first**, try the selected city and a broader nearby pool before searching across India. Keep a taste relevance threshold so a weak local match can give way to a better nationwide pick. Tune thresholds and scoring once the seed catalogue can be evaluated.
3. **Consider diversity and freshness.** Avoid repeating a band or song too soon when enough candidates exist. Use emerging artists and new releases as signals within relevant candidates. The two daily slots can feature different artists.
4. **Publish stable picks.** Propose a single midnight boundary in India Standard Time for launch. Save the day’s selections when first shown. Taste and locality changes can affect live discovery immediately and the next daily picks. Replace a current pick if its record is withdrawn or the song loses all eligible listening links.
5. **Explain the result.** Build reasons from verified catalogue attributes and active preference signals. If local matches are limited, show a nationwide fallback reason. Editorial picks can fill gaps for guests and users with little preference data. Attach a source to each displayed trivia item.

## Launch acceptance and evaluation

| Scenario | Expected behaviour |
| --- | --- |
| Stronger taste match with a city selected | Default ranking chooses the stronger match. Proximity favours the closer candidate when taste relevance is similar. |
| Local first with suitable local candidates | Prioritise eligible local candidates that meet the relevance threshold. |
| Local first with a thin catalogue | Return a relevant Indian pick and label the wider search. |
| Guest or no preference signals | Show an editorial or catalogue-based pick with a factual reason. |
| A fan skips favourite artists | Continue using their available city and genre preferences. |
| Fan refreshes Home or returns later the same day | Keep the same eligible band and song for that day. |
| Trivia lacks verified evidence | Show the pick and its recommendation reason. Omit the trivia block. |

Before launch, compare relevance, diversity, repeat rate, geographic fallback frequency, and link coverage on sample taste profiles and cities. After launch, proposed feedback signals include saves, follows, listening-link clicks, and explicit feedback. Review interaction retention and privacy settings before enabling behavioural learning.

Start with a content-based ranking baseline. The handoff’s scoring weights are hypotheses for comparison. Embeddings, collaborative filtering, and natural-language search remain candidates for later evaluation.
