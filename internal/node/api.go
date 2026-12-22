package node

import (
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/internal/block"
	"github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/internal/codec"
	"github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/internal/security"
	"github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/internal/storage"
	"github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/internal/transaction"
)

const safeStorageFailureMessage = "storage failure: the node stopped to protect data integrity"

type API struct {
	n              *Node
	rateMu         sync.Mutex
	rates          map[string]*security.TokenBucket
	maxRateEntries int
	mineNext       func() (*block.Block, error)
}

func (n *Node) ServeAPI() *http.Server {
	mux := http.NewServeMux()
	a := &API{n: n, rates: make(map[string]*security.TokenBucket), maxRateEntries: 4096}
	mux.HandleFunc("/health", a.health)
	mux.HandleFunc("/status", a.status)
	mux.HandleFunc("/peers", a.peers)
	mux.HandleFunc("/chain", a.chain)
	mux.HandleFunc("/blocks/", a.block)
	mux.HandleFunc("/transactions", a.transactions)
	mux.HandleFunc("/mine", a.withAuth(a.mine))
	mux.HandleFunc("/shutdown", a.withAuth(a.shutdown))
	return &http.Server{
		Addr: n.cfg.APIListenAddress, Handler: securityHeaders(mux),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}
}

// withAuth gates a mutating handler behind a bearer token. Fail-closed: if no
// token is configured, the route is disabled rather than left open. This is
// deliberate — binding the API to loopback is not treated as a substitute
// for authentication, since a shared/multi-tenant host or a forwarded port
// can still expose a loopback-bound service to other callers.
func (a *API) withAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !a.requireAuth(w, r) {
			return
		}
		next(w, r)
	}
}

// requireAuth checks the Authorization: Bearer <token> header using a
// constant-time comparison (reusing the Phase 6.5 security primitive) and
// writes an error response and returns false if the check fails.
func (a *API) requireAuth(w http.ResponseWriter, r *http.Request) bool {
	if !a.allowMutationRequest(r) {
		writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "mutating API rate limit exceeded"})
		return false
	}
	token := a.n.cfg.APIAuthToken
	if token == "" {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "mutating API access is disabled: no api_auth_token configured"})
		return false
	}
	const prefix = "Bearer "
	h := r.Header.Get("Authorization")
	if !strings.HasPrefix(h, prefix) {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "missing bearer token"})
		return false
	}
	supplied := strings.TrimPrefix(h, prefix)
	if !security.ConstantTimeTokenEqual(token, supplied) {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid bearer token"})
		return false
	}
	return true
}
func (a *API) allowMutationRequest(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil || host == "" {
		host = r.RemoteAddr
	}
	a.rateMu.Lock()
	defer a.rateMu.Unlock()
	b := a.rates[host]
	if b == nil {
		if len(a.rates) >= a.maxRateEntries {
			for key := range a.rates {
				delete(a.rates, key)
				break
			}
		}
		b, _ = security.NewTokenBucket(20, 40, time.Now())
		a.rates[host] = b
	}
	return b.Allow(time.Now(), 1)
}

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
func (a *API) health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(405)
		return
	}
	if !a.n.Healthy() {
		writeJSON(w, http.StatusServiceUnavailable, map[string]any{"ok": false, "error": safeStorageFailureMessage})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "protocol_version": a.n.chain.ProtocolVersion()})
}
func (a *API) status(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(405)
		return
	}
	if !a.n.Healthy() {
		status := a.n.Status()
		status["healthy"] = false
		status["failure_reason"] = safeStorageFailureMessage
		writeJSON(w, http.StatusServiceUnavailable, status)
		return
	}
	writeJSON(w, 200, a.n.Status())
}
func (a *API) peers(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(405)
		return
	}
	ps := a.n.net.Peers()
	out := make([]map[string]any, 0, len(ps))
	for _, p := range ps {
		out = append(out, map[string]any{"node_id": p.ID, "address": p.Address, "inbound": p.Inbound, "capabilities": p.Capabilities})
	}
	writeJSON(w, 200, out)
}
func (a *API) chain(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(405)
		return
	}
	c := a.n.chain
	writeJSON(w, 200, map[string]any{"height": c.Height(), "tip_hash": c.TipHash(), "chain_work": c.Work().String(), "supply_base_units": c.Supply()})
}
func (a *API) block(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(405)
		return
	}
	h := strings.TrimPrefix(r.URL.Path, "/blocks/")
	b, e := a.n.chain.GetBlock(h)
	if e != nil {
		writeJSON(w, 404, map[string]string{"error": "not found"})
		return
	}
	raw, e := codec.BlockBytes(b)
	if e != nil {
		writeJSON(w, 500, map[string]string{"error": "serialization failure"})
		return
	}
	var obj any
	_ = json.Unmarshal(raw, &obj)
	writeJSON(w, 200, obj)
}
func (a *API) transactions(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost {
		if !a.n.Healthy() {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": safeStorageFailureMessage})
			return
		}
		if !a.requireAuth(w, r) {
			return
		}
		var tx transaction.Transaction
		r.Body = http.MaxBytesReader(w, r.Body, 64*1024)
		if e := decodeStrictJSON(r.Body, &tx); e != nil {
			writeJSON(w, 400, map[string]string{"error": "invalid transaction"})
			return
		}
		if e := a.n.SubmitTransaction(tx); e != nil {
			if errors.Is(e, storage.ErrStoreFailed) || !a.n.Healthy() {
				writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": safeStorageFailureMessage})
			} else {
				writeJSON(w, 400, map[string]string{"error": e.Error()})
			}
			return
		}
		a.n.net.BroadcastTransaction(tx)
		if a.n.chain.UsesV2Rules() {
			writeJSON(w, 202, map[string]any{"accepted": true, "version": 2, "tx_id": tx.TxID})
		} else {
			writeJSON(w, 202, map[string]any{"accepted": true, "version": 1, "tx_hash": tx.TxHash})
		}
		return
	}
	if r.Method == http.MethodGet {
		if a.n.chain.UsesV2Rules() {
			writeJSON(w, 200, map[string]any{"count": a.n.v2pool.Len(), "version": 2})
		} else {
			writeJSON(w, 200, map[string]any{"count": a.n.pool.Len(), "version": 1})
		}
		return
	}
	w.WriteHeader(405)
}
func (a *API) mine(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(405)
		return
	}
	if !a.n.Healthy() {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": safeStorageFailureMessage})
		return
	}
	// The reward always goes to this node's own identity address. A
	// caller-supplied receiver parameter was removed entirely: even
	// behind authentication, redirecting a node's mining reward to an
	// arbitrary address is not a use case this project defines, and the
	// smaller surface (no redirection at all) is safer than authenticating
	// a redirection feature nobody asked for.
	receiver := a.n.id.Address
	var txs []transaction.Transaction
	if a.n.chain.UsesV2Rules() {
		if a.n.v2pool == nil {
			writeJSON(w, 500, map[string]string{"error": "V2 mempool unavailable"})
			return
		}
		txs = a.n.v2pool.List(500)
	} else {
		txs = a.n.pool.List(500)
	}
	var b *block.Block
	var e error
	if a.mineNext != nil {
		b, e = a.mineNext()
	} else {
		b, e = MineNextWithBootstrap(a.n.chain, receiver, txs, a.n.clock, a.n.peerMedian, a.n.cfg.V3SoloBootstrapMining, a.n.cfg.V3SoloBootstrapClockSanitySeconds)
	}
	if e != nil {
		if a.n.chain.ProtocolVersion() >= 3 {
			a.n.log.Warn("V3 mining refused", "reason", e.Error())
		}
		writeJSON(w, 400, map[string]string{"error": e.Error()})
		return
	}
	ok, reason, e := a.n.AcceptBlock(b)
	if e != nil || !ok {
		if errors.Is(e, storage.ErrStoreFailed) || !a.n.Healthy() {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": safeStorageFailureMessage})
		} else if e != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "block acceptance failed"})
		} else {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": errText(reason)})
		}
		return
	}
	ids := make([]string, 0)
	for _, active := range a.n.chain.ChainCopy() {
		for _, tx := range active.Transactions {
			ids = append(ids, tx.IdentityHash())
		}
	}
	if a.n.chain.UsesV2Rules() {
		a.n.v2pool.RemoveIDs(ids)
	} else {
		a.n.pool.RemoveHashes(ids)
	}
	a.n.net.BroadcastBlock(b)
	writeJSON(w, 201, map[string]any{"accepted": true, "hash": b.Hash, "height": b.Index, "nonce": b.Nonce, "difficulty": b.Difficulty})
}
func (a *API) shutdown(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(405)
		return
	}
	if !a.n.Healthy() {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": safeStorageFailureMessage})
		return
	}
	writeJSON(w, 202, map[string]any{"stopping": true})
	go a.n.Stop()
}
func decodeStrictJSON(r io.Reader, dst any) error {
	decoder := json.NewDecoder(r)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		return err
	}
	var trailing any
	if err := decoder.Decode(&trailing); err != io.EOF {
		if err == nil {
			return errors.New("request body must contain exactly one JSON value")
		}
		return err
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func errText(reason string) string {
	if reason != "" {
		return reason
	}
	return "operation failed"
}

// APIUsesTLS reports whether the configured API must be served over HTTPS.
func (n *Node) APIUsesTLS() bool { return n.cfg.APIUseTLS }
