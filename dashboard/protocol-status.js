const ROOT = "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN";
export const capabilities = Object.freeze([
  { name: "Go PoW validation", state: "IMPLEMENTED", scope: "Legacy / transitional research track; not the production consensus target.", evidence: `${ROOT}/blob/main/internal/consensus/pow.go` },
  { name: "Difficulty adjustment", state: "IMPLEMENTED", scope: "Go deterministic difficulty calculation exists; production launch approval is separate.", evidence: `${ROOT}/blob/main/internal/consensus/difficulty.go` },
  { name: "Block and chain validation", state: "IMPLEMENTED", scope: "Go chain acceptance and validation paths exist.", evidence: `${ROOT}/blob/main/internal/chain/chain.go` },
  { name: "Persistent block storage", state: "IMPLEMENTED", scope: "Journal-backed Go storage and recovery tests exist.", evidence: `${ROOT}/blob/main/internal/storage/storage.go` },
  { name: "P2P wire framing", state: "IMPLEMENTED", scope: "Versioned bounded message framing and codec are present.", evidence: `${ROOT}/blob/main/internal/p2p/wire.go` },
  { name: "Authenticated peer runtime", state: "PARTIALLY IMPLEMENTED", scope: "Handshake, identity and peer runtime components exist; production deployment hardening remains.", evidence: `${ROOT}/blob/main/internal/p2pnode/network.go` },
  { name: "Production block synchronization", state: "NOT IMPLEMENTED", scope: "The protocol gap register says production synchronization is not implemented in the node.", evidence: `${ROOT}/blob/main/docs/PROTOCOL_GAPS.md#networking-gaps` },
  { name: "Mempool", state: "IMPLEMENTED", scope: "Go mempool components exist; full operational production validation remains separate.", evidence: `${ROOT}/tree/main/internal/mempool` },
  { name: "Node API", state: "IMPLEMENTED", scope: "Go node API implementation exists; deployment controls remain launch gates.", evidence: `${ROOT}/blob/main/internal/node/api.go` },
  { name: "Wallet and signing", state: "IMPLEMENTED", scope: "Go wallet and cryptographic packages exist; custody and audit readiness are not implied.", evidence: `${ROOT}/tree/main/internal/wallet` },
  { name: "PoS consensus", state: "PROPOSED", scope: "Specified as a future architecture; no production runtime implementation verified.", evidence: `${ROOT}/PROJECT_STATUS.md` },
  { name: "BFT finality", state: "PROPOSED", scope: "Target architecture only; not shipped as production finality.", evidence: `${ROOT}/PROJECT_STATUS.md` },
  { name: "Validator lifecycle / staking / slashing", state: "NOT IMPLEMENTED", scope: "Specified concepts are not an executed validator or staking runtime.", evidence: `${ROOT}/PROJECT_STATUS.md` },
  { name: "Governance execution", state: "NOT IMPLEMENTED", scope: "Governance semantics are documented; execution is not implemented.", evidence: `${ROOT}/PROJECT_STATUS.md` },
  { name: "Smart-contract runtime", state: "NOT IMPLEMENTED", scope: "No shipped runtime verified in the current repository.", evidence: `${ROOT}/PROJECT_STATUS.md` },
  { name: "Explorer UI", state: "NOT VERIFIED", scope: "No explorer application was found in the inspected main tree.", evidence: `${ROOT}/tree/main` },
  { name: "Mainnet deployment infrastructure", state: "NOT IMPLEMENTED", scope: "Repository documentation lists production infrastructure and independent review as outstanding gates.", evidence: `${ROOT}/README.md` }
]);
