# Store entry dates as written, without a timezone

An entry date is something the author chooses, not a measured instant, so an entry written for 09:00 on 1 October stays on 1 October wherever it is read. We store it as a local date-time string (`2026-10-01T09:00`) with no offset, and never convert it between timezones. When the row was saved is recorded separately in `createdAt`.

## Considered Options

- **An instant, shown in the reader's timezone**: entries would move between days and months as the author travels, and every query would need to know the reader's timezone.
- **A `DateTime` column holding the written time as if it were UTC**: keeps the column type, but any reader that forgets the convention shifts the time without an error.

## Consequences

- The date column is deliberately a string. Do not change it to `DateTime`.
- Whether an entry falls in a month or on a date is a prefix match on the string.
- Working out what day it is _now_ for the reader is a separate problem that this does not solve.
