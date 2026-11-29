# 0001: Share artwork in the URL hash

## Status

Accepted.

## Context

The editor should work with no server. A user should be able to share a drawing with a link, and the link should reproduce the same artwork.

## Decision

Encode the artwork in `location.hash`. The address bar always holds the current drawing, and "Share link" copies it. Nothing leaves the browser.

## Consequences

- Sharing works offline, on the static demo, and with the API down.
- The hash is not sent to the server, so the server never sees hash-only drawings.
- URL length limits the size of a drawing. A 64×64 drawing with a few colors fits easily. The run-length format (see 0003) keeps blank and simple drawings short.
- Some browsers and chat apps shorten long URLs. This is why the API offers saved artworks with a short id as well (see 0004).
