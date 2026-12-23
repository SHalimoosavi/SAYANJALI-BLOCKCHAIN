# V3 genesis reviewer expected outputs — dummy profile

Separate from the [input brief](V3_GENESIS_REVIEW_BRIEF.md). These are calculated proposal outputs, not independently verified results. They supersede the earlier descriptor-and-nonce vector for this genesis profile only; do not alter PR #57's existing transaction vectors.

G: `4d80e929836309d92ec132b9b6be815bfe8685d4215f6b19d6f841ab7371641c`

N: `80e885033ea565d16501e87e1bd8dc93ea3607dce408495349ee2777d1bda90e`

Expected GenesisSupply: 300; MiningIssued: 0. Changing only the name changes N but not G. A changed valid payload changes G and N. Initial nonce is implicit zero; custody descriptors are excluded. Outside reviewer reproduction remains pending.
