# Show prompts with their current wording

An entry points to its prompt rather than keeping a copy of it, so rewording a prompt changes what every entry that uses it shows. Prompts are meant to be reused, and this way fixing a typo fixes it everywhere and all the answers to a prompt can be read together. The cost is that the wording an entry was originally written in response to is not kept, and can't be recovered later.

## Considered Options

- **Copy the wording onto each entry**: stays true to what was asked at the time, but fixes don't reach older entries, and entries that share a prompt can end up showing different versions of it.
- **Keep every version of a prompt**: does both, but is a lot to store and explain for a personal journal.

## Consequences

- The form for editing a prompt says how many entries will show the new wording. Asking a different question should be a new prompt.
- A prompt with entries can't be deleted, as they would lose their context. It can be archived instead, which keeps it on its entries but stops offering it for new ones.
