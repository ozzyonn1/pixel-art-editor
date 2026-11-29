# 0004: API pixel format, storage and migrations

## Status

Accepted.

## Context

The API stores artworks and returns them by id. It must reject invalid input before it reaches the database, and the schema must change only through reviewed migrations.

## Decision

- **Pixel data**: base64url of one byte per cell, row-major. Byte `0` is transparent and byte `n` is `palette[n − 1]`. The API decodes only canonical base64url and checks that the decoded length equals `width × height` and that no byte exceeds the palette length. The DTO runs these checks, so invalid data never reaches the service.
- **Grid sizes**: `width` and `height` must each be 16, 32 or 64, checked in the DTO and again by a `CHECK` constraint in PostgreSQL.
- **Storage**: a `uuid` primary key, `smallint` sizes, the palette as `jsonb`, the pixels as `text`, and `timestamptz` for creation time.
- **Schema changes**: migrations only. `synchronize` is off. The app runs pending migrations at startup, so a fresh database needs no manual step.
- **Errors**: `400` for invalid bodies and malformed ids, `404` for an unknown artwork.

## Consequences

- Clients see one clear validation message per problem, including the expected length.
- The database can be used directly without trusting the API for grid sizes.
- Storing one byte per cell is simpler to validate than run-length data. Compression would save space in the database, which is not a concern at this scale.
- A future format change needs a new migration and an API version, not an in-place rewrite.
