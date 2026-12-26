import os,io,math,base64,shutil,subprocess,zipfile,glob,re,collections,xml.dom.minidom,tempfile
from pathlib import Path
from xml.sax.saxutils import escape
import cairosvg
from PIL import Image
# Generate into a new temporary directory; never delete the checked-in package.
PACKAGE = Path(__file__).resolve().parents[1]
LOGO = str(PACKAGE / 'assets/logo/sayanjali-nexus-logo-original.jpg')
R = os.path.join(tempfile.mkdtemp(prefix='sayanjali-assets-'), 'SAYANJALI-BLOCKCHAIN-ASSETS')
os.makedirs(R, exist_ok=True)
BG,BG2,PANEL,GOLD,WHITE,GREY,CYAN='#08112A','#10204A','#132248','#D4A84B','#F4F7FB','#A7B4CC','#57C7E3'
FONT="Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
CAT=[]
def P(p):
    f=os.path.join(R,p);os.makedirs(os.path.dirname(f),exist_ok=True);return f
def write(p,s): open(P(p),'w').write(s)
def T(x,y,s,size=20,fill=WHITE,a='start',w=400):
    return f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}">{escape(s)}</text>'
def rect(x,y,w,h,fill=PANEL,stroke=GOLD,r=10,sw=1.5,dash=False):
    d=' stroke-dasharray="8 6"' if dash else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>'
def line(x1,y1,x2,y2,c=CYAN,sw=2,arrow=True):
    s=f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{sw}"/>'
    if arrow:
        a=math.atan2(y2-y1,x2-x1)
        pts=[(x2,y2)]+[(x2-11*math.cos(a+d),y2-11*math.sin(a+d)) for d in(.45,-.45)]
        s+=f'<polygon points="{" ".join(f"{px:.1f},{py:.1f}" for px,py in pts)}" fill="{c}"/>'
    return s
def svg(w,h,body,title,bg=True):
    g=f'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{BG}"/><stop offset="1" stop-color="{BG2}"/></linearGradient></defs><rect width="{w}" height="{h}" rx="14" fill="url(#bg)"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{escape(title)}"><title>{escape(title)}</title>{g}{body}</svg>'
def emit(folder,name,s,desc,png=True):
    write(f'assets/{folder}/{name}.svg',s);CAT.append((f'assets/{folder}/{name}.svg',desc))
    if png:
        p=f'assets/{folder}/{name}.png';cairosvg.svg2png(bytestring=s.encode(),write_to=P(p))
        Image.open(P(p)).save(P(p),optimize=True);CAT.append((p,desc+' (PNG)'))
# logo, untouched
os.makedirs(P('assets/logo/x')[:-2],exist_ok=True);shutil.copy(LOGO,P('assets/logo/sayanjali-nexus-logo-original.jpg'))
CAT.append(('assets/logo/sayanjali-nexus-logo-original.jpg','Official company logo, byte-for-byte copy (100×100)'))
B64=base64.b64encode(open(LOGO,'rb').read()).decode()
def logo(x,y): return rect(x,y,116,116,'#FFFFFF',GOLD,14,2)+f'<image x="{x+8}" y="{y+8}" width="100" height="100" href="data:image/jpeg;base64,{B64}"/>'
def motif(x0,y0,cols,rows,step,op=.22):
    pts=[[(x0+i*step+(j%2)*step/2,y0+j*step*.8) for i in range(cols)] for j in range(rows)];s=''
    for j,r in enumerate(pts):
        for i,(x,y) in enumerate(r):
            if i+1<cols:s+=f'<path d="M{x} {y}L{r[i+1][0]} {r[i+1][1]}" stroke="{CYAN}" stroke-width="1"/>'
            if j+1<rows:s+=f'<path d="M{x} {y}L{pts[j+1][i][0]} {pts[j+1][i][1]}" stroke="{CYAN}" stroke-width="1"/>'
            s+=f'<circle cx="{x}" cy="{y}" r="3.5" fill="{GOLD}"/>'
    return f'<g opacity="{op}">{s}</g>'
def chain(x,y,n,s=64,gap=34):
    o=''
    for i in range(n):
        bx=x+i*(s+gap);o+=rect(bx,y,s,s,PANEL,GOLD,8,2)
        o+=f'<path d="M{bx+14} {y+20}h{s-28}M{bx+14} {y+32}h{s-28}M{bx+14} {y+44}h{(s-28)/2}" stroke="{GREY}" stroke-width="3"/>'
        if i:o+=line(bx-gap,y+s/2,bx,y+s/2,GOLD,3)
    return o
NAME='SAYANJALI BLOCKCHAIN';STATUS='In active development. Not production-ready or mainnet-ready.'
# heroes
emit('banners','readme-banner',svg(1280,360,motif(860,40,6,6,72)+logo(60,56)+T(60,238,NAME,60,WHITE,w=700)+T(60,282,'A Layer-1 blockchain: Go node and Python reference implementation',24,GREY)+T(60,326,STATUS,20,GOLD,w=600),NAME),'Primary README banner')
emit('banners','project-identity-wide',svg(1280,240,motif(900,30,6,4,70,.18)+logo(48,62)+T(200,112,NAME,46,w=700)+T(200,152,'SAYANJALI NEXUS PRIVATE LIMITED',22,GOLD)+T(200,186,'Native asset: SYJ. Test coins have no value.',19,GREY),NAME),'Wide identity graphic')
emit('banners','logo-lockup',svg(640,160,logo(22,22)+T(160,74,'SAYANJALI',34,w=700)+T(160,116,'BLOCKCHAIN',34,GOLD,w=700),NAME),'Logo integration lockup')
emit('banners','project-overview',svg(1200,440,T(48,64,'Project overview',34,w=700)+''.join(rect(48+i*376,100,352,230)+T(72+i*376,146,h,25,GOLD,w=600)+''.join(T(72+i*376,192+k*36,t,19) for k,t in enumerate(v)) for i,(h,v) in enumerate([('Go node',['cmd/syjd node command','Proof of work, mempool','Peer-to-peer and node API']),('Python reference',['Blockchain and wallet','Mining and networking','API and command line']),('Still design only',['Cosmos SDK and CometBFT','BFT finality','Staking and contracts'])]))+chain(400,350,5,56,30),'Project overview'),'Implemented vs design-only overview')
emit('social-preview','github-social-preview',svg(1280,640,motif(820,60,6,9,76)+logo(80,100)+T(80,310,'SAYANJALI',84,w=700)+T(80,400,'BLOCKCHAIN',84,GOLD,w=700)+T(80,466,'Layer-1 project in active development',30,GREY)+T(80,510,'Not production-ready or mainnet-ready',26,WHITE)+chain(80,540,6,56,30),NAME),'GitHub social preview, 1280×640')
emit('social-preview','project-identity-card',svg(600,340,logo(32,32)+T(32,200,NAME,34,w=700)+T(32,236,'SAYANJALI NEXUS PRIVATE LIMITED',18,GOLD)+T(32,270,'Founder and Managing Director: Syed Ali Hasan Moosavi',17,GREY)+T(32,308,'Native asset: SYJ',17),NAME),'Project identity card')
# diagrams
def flow(name,title,steps,note,cols=3,folder='diagrams',desc=None,arrows=True):
    bw,bh,g,m=336,112,48,48;rows=math.ceil(len(steps)/cols)
    W=m*2+cols*bw+(cols-1)*g;H=120+rows*bh+(rows-1)*g+70
    pos=[]
    for i in range(len(steps)):
        r,c=divmod(i,cols)
        if arrows and r%2:c=cols-1-c
        pos.append((m+c*(bw+g),110+r*(bh+g)))
    o=T(m,66,title,32,w=700)
    for i,((x,y),(h,sub,*d)) in enumerate(zip(pos,steps)):
        if i and arrows:
            px,py=pos[i-1]
            if py==y:o+=line(px+bw,y+bh/2,x,y+bh/2) if x>px else line(px,y+bh/2,x+bw,y+bh/2)
            else:o+=line(px+bw/2,py+bh,x+bw/2,y)
        o+=rect(x,y,bw,bh,dash=bool(d),stroke=GREY if d else GOLD)+T(x+18,y+40,h,22,GOLD,w=600)
        for k,l in enumerate(sub.split('|')):o+=T(x+18,y+70+k*24,l,18)
    o+=T(m,H-30,note,18,GREY)
    emit(folder,name,svg(W,H,o,title),desc or title+'. '+note)
flow('high-level-architecture','High-level architecture',[('Command line','cmd/syjd|cmd/syj-genesis'),('Node layer','internal/node|API, p2pnode, identity'),('Chain layer','internal/chain|consensus, block, transaction'),('State and supply','state, statecommitment|tokenomics, genesis'),('Local storage','internal/storage|ledger journal'),('Proposed only','Cosmos SDK + CometBFT|Not shipped',1)],'Go packages on main. Dashed box is design only and is not connected.',arrows=False)
flow('node-architecture','Go node architecture',[('Node API','HTTP routes for status, chain,|transactions and mining'),('Node','internal/node|wires the parts together'),('P2P network','internal/p2pnode|block and transaction relay'),('Mempool','internal/mempool|pending transactions'),('Chain','validate, accept,|select the active tip'),('Storage','internal/storage|blocks, tip, checkpoints')],'Grouping of components, not a call sequence.',arrows=False)
flow('transaction-lifecycle','Transaction to block',[('1. Sign','secp256k1 signature|from the sender'),('2. Submit','Node API or|peer message'),('3. Mempool','Validated and held|as pending'),('4. Mine','Proof of work over|a candidate block'),('5. Validate','Full block checks|before acceptance'),('6. Store and relay','Saved; tip updates if|accumulated work is higher')],'Conceptual summary. Details differ between protocol versions.')
flow('block-structure','Block structure',[('index','Height of the block'),('previous_hash','Link to the parent block'),('timestamp','Checked by protocol rules'),('merkle_root','Commits to transactions'),('difficulty','Must equal required value'),('nonce','Searched during mining'),('transactions','List carried by the block'),('hash','Block identifier')],'Fields from internal/block. No state root is in the block header.',2,arrows=False)
flow('block-validation','Block validation',[('Position','Index follows parent;|previous hash matches'),('Timestamp','Rules for the active|protocol version'),('Reward','Issuance must remain'),('Difficulty','Equals the required|next difficulty'),('Proof of work','Hash satisfies|that difficulty'),('Transactions and state','Both must validate')],'Order follows the chain validation code. Any failure rejects the block.')
flow('consensus-mining','Proof-of-work mining',[('Required difficulty','Retarget every 10 blocks|30 s target in current code'),('Assemble block','Pending transactions|plus mining reward'),('Search nonce','Until the hash meets|the difficulty'),('Accept','Same validation as|any other block')],'Current code uses proof of work. BFT finality is not implemented.',2)
flow('chain-selection','Chain validation and selection',[('Receive block','Find its stored|parent branch'),('Validate','Against that branch|and its state'),('Save','Persisted before it|can become the tip'),('Compare work','Higher accumulated work|becomes active')],'Selection uses accumulated work, not block count. No deterministic finality.',2)
flow('state-storage','State and storage',[('Ledger journal','Append-only file in the|node data directory'),('Block and tip records','Written by|internal/storage'),('State replay','Balances derived from|the accepted chain'),('Checkpoints','Saved at intervals;|not in the block header')],'Authenticated state trees are design work, not active.',2,arrows=False)
flow('p2p-network','Peer-to-peer networking',[('Handshake','HELLO, HELLO_ACK,|HELLO_FINISH'),('Discovery','GET_PEERS, PEERS'),('Synchronisation','GET_HEADERS, HEADERS,|GET_BLOCKS, BLOCKS'),('Propagation','NEW_BLOCK,|NEW_TRANSACTION'),('Framing','Binary SYJP frames with|size limits'),('Refusal','REJECT message')],'Go wire protocol message types. No node counts or topology implied.',arrows=False)
flow('developer-workflow','Developer workflow',[('Clone','Get the repository'),('Build and test','go test ./...'),('Branch','Keep the change focused'),('Pull request','See CONTRIBUTING.md'),('CI checks','GitHub Actions'),('Owner approval','Required for consensus,|monetary or genesis changes')],'Summary of the documented contribution path.')
# infographics
flow('how-it-works','How the blockchain works',[('Wallets sign','Keys authorise transfers'),('Nodes collect','Transactions wait in|the mempool'),('Miners work','Proof of work seals|a block'),('Blocks link','Each block holds its|parent’s hash')],'Conceptual explanation for new readers.',2,'infographics')
flow('codebase-overview','Repository overview',[('cmd/','syjd, syj-genesis and|verification tools'),('internal/','Go node packages'),('pkg/protocol/','Constants and types'),('blockchain/','Python reference|implementation'),('api/ and cli/','Python API and|command line'),('docs/ and .github/','Documentation and|CI workflows')],'Main directories only.',folder='infographics',arrows=False)
flow('testing-verification','Testing and verification',[('Tests','go test ./... and|python -m pytest -q'),('Race detector','go test -race ./...'),('Static checks','go vet, staticcheck'),('Security scans','govulncheck, gosec'),('Builds','Default, Windows|and macOS'),('Module hygiene','go mod tidy|with no diff')],'Steps defined in production-validation.yml. This graphic does not report results.',folder='infographics',arrows=False)
flow('roadmap','Roadmap (no dates implied)',[('Documentation','Improve docs and local|reproducibility'),('Hardening','Strengthen the existing|Go implementation'),('Compatibility evidence','Label historical, built|and proposed behaviour'),('Design review','Future architecture passes|owner approval gates')],'From the README roadmap. Parallel directions, none marked complete.',2,'infographics',arrows=False)
flow('protocol-versions','Protocol versions',[('V1','Historical compatibility|and legacy validation'),('V2','Network ID, account nonce,|V2 mempool and state checks'),('V3','C-1 time rules; opt-in|solo mining, off by default')],'From PROTOCOL_VERSION_MATRIX.md. A label does not activate later designs.',folder='infographics',arrows=False)
flow('development-status','Development status',[('Available on main','Go node packages|Python reference'),('Not ready','Production use|Mainnet or real funds'),('Not implemented','BFT finality, staking,|smart contracts',1)],STATUS,folder='infographics',arrows=False)
flow('architecture-mobile','Architecture, compact',[('syjd command','Start and control the node'),('Node','API, mempool, P2P'),('Chain','Validation and proof of work'),('Storage','Local ledger journal')],'Go node, simplified.',1,desc='Narrow architecture view for phones')
# separators, icons, badges, headers, elements
emit('separators','chain-separator',svg(1200,32,''.join((f'<path d="M{x+18} 16H{x+100}" stroke="{GOLD}" stroke-width="2"/>' if x<1100 else '')+f'<rect x="{x}" y="7" width="18" height="18" rx="4" fill="{PANEL}" stroke="{GOLD}" stroke-width="2"/>' for x in range(91,1100,100)),'Separator',False),'Chain-link separator, transparent',False)
emit('separators','node-separator',svg(1200,32,line(0,16,1200,16,CYAN,1,False)+''.join(f'<circle cx="{x}" cy="16" r="5" fill="{GOLD}"/>' for x in (560,600,640)),'Separator',False),'Node separator, transparent',False)
I={'block':'M12 20L32 10l20 10v24L32 54 12 44zM12 20l20 10 20-10M32 30v24','transaction':'M10 24h40l-10-10M54 40H14l10 10','key':'M22 42a12 12 0 1 1 8-4l24 0v10M46 38v8','network':'M32 14L14 46h36zM32 14v20l18 12M32 34L14 46','shield':'M32 8l20 8v16c0 14-10 20-20 24-10-4-20-10-20-24V16z','storage':'M14 16c0-10 36-10 36 0s-36 10-36 0v32c0 10 36 10 36 0V16M14 32c0 10 36 10 36 0','terminal':'M10 12h44v40H10zM18 24l8 8-8 8M32 42h14','mining':'M14 22c10-12 26-12 36 0M32 16L18 52'}
for n,d in I.items():emit('icons','icon-'+n,svg(64,64,f'<rect width="64" height="64" rx="12" fill="{BG}"/><path d="{d}" fill="none" stroke="{GOLD}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',n,False),n.title()+' icon',False)
for n,l,v,c in [('project','project','SAYANJALI BLOCKCHAIN',GOLD),('status','status','active development',CYAN),('production','production','not ready','#E8A13D'),('mainnet','mainnet','not ready','#E8A13D'),('license','license','BSL 1.1 draft',CYAN),('languages','code','Go and Python',CYAN)]:
    a,b=len(l)*8+24,int(len(v)*(9.6 if v.isupper() or 'SAY' in v else 7.8))+24
    emit('badges','badge-'+n,svg(a+b,28,f'<rect width="{a+b}" height="28" rx="5" fill="{PANEL}"/><rect x="{a}" width="{b}" height="28" rx="5" fill="{c}"/>'+T(a/2,19,l,13,WHITE,'middle')+T(a+b/2,19,v,13,BG,'middle',700),f'{l}: {v}',False),f'Static badge: {l}: {v}',False)
for n,t in [('architecture','Architecture'),('lifecycle','Transaction lifecycle'),('development','Development'),('roadmap','Roadmap'),('security','Security')]:
    emit('banners','section-'+n,svg(1200,90,motif(960,20,4,2,60,.3)+f'<rect x="24" y="22" width="8" height="46" fill="{GOLD}"/>'+T(52,57,t,34,w=700),t),'Section header: '+t,False)
emit('icons','diagram-legend',svg(760,70,rect(20,20,44,30)+T(76,41,'Present on main',17)+rect(250,20,44,30,stroke=GREY,dash=True)+T(306,41,'Design only',17)+line(470,35,540,35)+T(554,41,'Flow of data or steps',17),'Legend'),'Diagram legend',False)
emit('icons','callout-not-production-ready',svg(800,96,rect(2,2,796,92,PANEL,'#E8A13D',10,2)+T(28,42,'Not production-ready. Not mainnet-ready.',24,'#E8A13D',w=700)+T(28,72,'Test coins have no value. Do not use real funds.',18),'Warning'),'Warning callout',False)
emit('icons','network-node-motif',svg(480,240,motif(40,30,6,5,70,.8),'Node motif',False),'Decorative node motif, transparent',False)
# animations: f(i) returns svg body for frame i of N
N=36
def anim(name,w,h,title,f,desc):
    frames=[]
    for i in range(N):
        im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg(w,h,T(24,36,title,22,w=600)+f(i)+T(24,h-16,'Conceptual illustration, not live data',14,GREY),title).encode()))).convert('RGB')
        frames.append(im)
    pal=frames[N-1].quantize(96)
    q=[x.quantize(palette=pal,dither=Image.Dither.NONE) for x in frames]
    p=f'assets/animations/{name}.gif';q[0].save(P(p),save_all=True,append_images=q[1:],duration=110,loop=0,optimize=True);CAT.append((p,desc))
    static=svg(w,h,T(24,36,title,22,w=600)+f(N-4)+T(24,h-16,'Conceptual illustration, not live data',14,GREY),title)
    emit('animations',name+'-static',static,'Static alternative: '+desc)
dot=lambda x,y,c=CYAN,r=8:f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}"/>'
def grow(i):
    n=min(5,1+i//6);return chain(70,80,n,100,50)+''.join(T(120+k*150,210,f'Block {k+1}',16,GREY,'middle') for k in range(n))
anim('chain-growth',800,260,'Blocks linking into a chain',grow,'Chain growth')
NODES=[(120,120),(300,70),(300,200),(500,130),(680,80),(660,210)];E=[(0,1),(0,2),(1,3),(2,3),(3,4),(3,5),(4,5)]
def net(i):
    s=''.join(line(*NODES[a],*NODES[b],'#2C4A80',2,False) for a,b in E)
    for k,(a,b) in enumerate(E):
        t=((i/N)+k/len(E))%1;(x,y),(u,v)=NODES[a],NODES[b];s+=dot(x+(u-x)*t,y+(v-y)*t)
    return s+''.join(dot(x,y,GOLD,17)+dot(x,y,PANEL,11) for x,y in NODES)
anim('transaction-propagation',800,280,'Transactions moving between nodes',net,'Node communication')
def assemble(i):
    s=rect(470,60,210,180,PANEL,GOLD,12,2)+T(575,90,'Candidate block',18,GOLD,'middle')
    for k,l in enumerate(['Transaction A','Transaction B','Transaction C']):
        t=max(0,min(1,(i-k*6)/8));x=40+t*(495-40);y=80+k*55+t*(105+k*40-80-k*55)
        s+=rect(round(x),round(y),160,32,BG2,CYAN,6)+T(x+80,y+21,l,15,WHITE,'middle')
    if i>=24:s+=T(575,272 if i<30 else 272,'Validating' if i<30 else 'Checks complete',18,CYAN,'middle')
    return s
anim('block-assembly',800,300,'Assembling and checking a block',assemble,'Block assembly and validation')
def hero(i):
    s=motif(560,40,4,4,62,.25)+chain(40,110,5,70,36)
    x=40+(i/N)*(4*106);return s+f'<rect x="{x:.1f}" y="106" width="70" height="78" rx="10" fill="none" stroke="{CYAN}" stroke-width="3"/>'+T(40,226,STATUS,17,GOLD)
anim('hero-chain',800,270,NAME,hero,'Restrained animated hero')
# one animated SVG source
write('source/animation/chain-pulse.svg',svg(600,120,chain(30,28,6)+f'<circle cy="60" r="6" fill="{CYAN}"><animate attributeName="cx" values="30;556" dur="4s" repeatCount="indefinite"/></circle>','Animated chain source'))
CAT.append(('source/animation/chain-pulse.svg','Animated SVG, source only'))
# mermaid
def M(n,b,note): write(f'mermaid/{n}.mmd',f'%% {note}\n{b}\n');CAT.append((f'mermaid/{n}.mmd',note))
M('blockchain-architecture','flowchart TB\n  CLI["cmd/syjd"] --> NODE["internal/node"]\n  NODE --> P2P["internal/p2pnode"]\n  NODE --> MP["internal/mempool"]\n  NODE --> CH["internal/chain"]\n  CH --> CON["internal/consensus"]\n  CH --> ST["internal/state"]\n  CH --> DB["internal/storage"]\n  PROP["Proposed only: Cosmos SDK + CometBFT"]:::proposed\n  classDef proposed stroke-dasharray: 5 5','Go architecture; dashed node is design only')
M('transaction-lifecycle','flowchart LR\n  A[Sign] --> B[Submit] --> C[Mempool] --> D[Mine] --> E[Validate] --> F[Store and relay]','Conceptual transaction lifecycle')
M('block-validation','flowchart TD\n  A[Candidate block] --> B{Index and parent hash}\n  B --> C{Timestamp rules}\n  C --> D{Issuance remains}\n  D --> E{Difficulty and proof of work}\n  E --> F{Transactions and state}\n  F -->|all pass| G[Persist]\n  G --> H{More accumulated work?}\n  H -->|yes| I[New active tip]\n  H -->|no| J[Kept as side branch]\n  F -->|any check fails| X[Reject]','Block validation; a failure at any check rejects')
M('network-topology','flowchart LR\n  A((Node A)) <--> B((Node B))\n  B <--> C((Node C))\n  A <--> C','Conceptual topology, not a real deployment')
M('consensus-workflow','flowchart TD\n  A[Required difficulty] --> B[Assemble block]\n  B --> C[Try a nonce]\n  C --> D{Hash meets difficulty?}\n  D -->|no| C\n  D -->|yes| E[Validate and accept]','Proof-of-work mining')
M('developer-workflow','flowchart LR\n  A[Clone] --> B[go test ./...] --> C[Branch] --> D[Pull request] --> E[CI] --> F[Review]','Developer workflow')
M('project-roadmap','flowchart TB\n  R[Roadmap: no dates implied]\n  R --> A[Developer documentation]\n  R --> B[Go hardening]\n  R --> C[Compatibility evidence]\n  R --> D[Design review gates]','README roadmap, unordered')
for f in glob.glob(R+'/mermaid/*.mmd'):
    n=os.path.basename(f)[:-4];shutil.copy(f,P(f'source/diagrams/{n}.mmd'))
shutil.copy(__file__,P('source/build.py'))
for f in glob.glob(R+'/assets/*/*.svg'):
    if '-static' not in f: shutil.copy(f,P('source/svg/'+os.path.basename(f)))
# ---- documentation
write('README.md','# SAYANJALI BLOCKCHAIN asset package\n\nVisual assets for a Layer-1 project in active development. **Not production-ready or mainnet-ready.**\n\n- [Asset catalog](ASSET_CATALOG.md)\n- [Design system](DESIGN_SYSTEM.md)\n- [Integration guide](documentation/README_INTEGRATION_GUIDE.md)\n- [Accuracy notes](documentation/TECHNICAL_ACCURACY_NOTES.md)\n- [Validation report](VALIDATION_REPORT.md)\n\nRebuild: `python source/build.py` (needs cairosvg and Pillow; edit the `R` and `LOGO` paths first).\n')
write('DESIGN_SYSTEM.md',f'# Design system\n\n| Role | Hex |\n|---|---|\n| Background | {BG} to {BG2} |\n| Panel | {PANEL} |\n| Gold: structure, titles | {GOLD} |\n| Text | {WHITE} |\n| Secondary text | {GREY} |\n| Cyan: movement, flow | {CYAN} |\n| Warning | #E8A13D |\n\n- Type: Inter, falling back to Segoe UI, Helvetica, Arial. No fonts are bundled.\n- Motif: hash-linked blocks and a node lattice.\n- Solid border: present on main. Dashed border: design only.\n- Logo: never recolour, stretch or upscale. It sits on a white tile at its native 100 px.\n')
use={'readme-banner':'SAYANJALI BLOCKCHAIN banner: Layer-1 project in active development, not production-ready','development-status':'Development status: what is on main, not ready, and not implemented','high-level-architecture':'Go packages on main; Cosmos SDK and CometBFT shown dashed as design only','transaction-lifecycle':'Conceptual transaction path: sign, submit, mempool, mine, validate, store','block-validation':'Block validation checks','chain-growth':'Animation of blocks linking into a chain; conceptual','how-it-works':'How the blockchain works: sign, collect, mine, link','testing-verification':'Verification steps defined in CI','roadmap':'Roadmap directions with no dates'}
path={os.path.splitext(os.path.basename(p))[0]:p for p,_ in CAT if p.endswith(('.png','.gif'))}
g='# README integration guide\n\nPaths below are relative to the package root. After copying `assets/` into the repository as `assets/brand/`, replace `assets/` with `assets/brand/`.\n\n## Section order and placement\n'
for h,n in [('1. Title and warning','readme-banner'),('2. Status','development-status'),('3. How it works','how-it-works'),('4. Architecture','high-level-architecture'),('5. Transaction lifecycle','transaction-lifecycle'),('6. Block validation','block-validation'),('7. Animation (one only)','chain-growth'),('8. Testing','testing-verification'),('9. Roadmap','roadmap')]:
    g+=f'\n### {h}\n\n```markdown\n![{use[n]}]({path[n]})\n```\n'
g+='\nThen Quickstart, Contributing, Security and License as in the current README.\n\n## Responsive presentation\n\n```html\n<p align="center">\n  <picture>\n    <source media="(max-width: 600px)" srcset="assets/diagrams/architecture-mobile.png">\n    <img src="assets/diagrams/high-level-architecture.png" alt="Go node architecture" width="100%">\n  </picture>\n</p>\n```\n\nGitHub may not honour width media queries everywhere; check on a phone.\n\n## Badges\n\nKeep the repository\'s live GitHub Actions badges. The SVG badges here are static labels only and include no test or build result.\n\n## Mermaid for direct inclusion\n\n'
for n in ['transaction-lifecycle','block-validation','consensus-workflow']: g+='```mermaid\n'+open(P(f'mermaid/{n}.mmd')).read()+'```\n\n'
g+='## Documentation only\n\nUse node, storage, P2P, chain-selection, protocol-version, codebase and developer-workflow graphics under `docs/`, not the main README. Upload the social preview in repository Settings.\n'
write('documentation/README_INTEGRATION_GUIDE.md',g)
write('documentation/ASSET_USAGE_GUIDE.md','# Asset usage\n\n- SVG for documentation; PNG where identical text layout matters.\n- GIF for motion, `-static` files as still alternatives. Use at most one animation per screen.\n- Always supply alt text and keep the "conceptual" labels.\n- The separators, motif and legend are transparent.\n')
write('documentation/TECHNICAL_ACCURACY_NOTES.md','# Technical accuracy notes\n\nSource: repository commit 080268e (24 December 2026) and the supplied README.\n\n## Read from code or repository documents\n- Block fields (`internal/block`), validation order (`internal/chain`), accumulated-work selection.\n- 10-block retarget and 30 s target (current constants).\n- P2P message names (`internal/p2p`), `ledger.journal` storage, CI steps.\n\n## Needs engineering confirmation\n- Node architecture, transaction lifecycle and storage graphics are simplified groupings.\n- P2P message groups do not show sequencing rules.\n- The block-time target is a code constant: update `consensus-mining` when the code does.\n- `ROADMAP.md` and `PROJECT_STATUS.md` are older phase documents; the roadmap graphic follows the README.\n\n## Deliberately absent\nTPS, node or user counts, audits, listings, prices, passing-test claims.\n')
# ---- validation
files=lambda e:sorted(glob.glob(R+'/**/*.'+e,recursive=True))
res=[];bad=[]
for f in files('svg'):
    try: xml.dom.minidom.parse(f);cairosvg.svg2png(url=f)
    except Exception as e: bad.append((f,str(e)))
res.append(f'SVG: {len(files("svg"))} parsed as XML and rendered; {len(bad)} failures.')
res.append('\n### PNG and GIF\n\n| File | Size | KB | Frames | Loop |\n|---|---|---|---|---|')
for f in files('png')+files('gif'):
    im=Image.open(f);n=getattr(im,'n_frames',1);loop=im.info.get('loop','-')
    for k in range(n): im.seek(k);im.load()
    res.append(f'| {os.path.relpath(f,R)} | {im.size[0]}×{im.size[1]} | {os.path.getsize(f)//1024} | {n} | {"infinite" if loop==0 else loop} |')
miss=[p for p,_ in CAT if not os.path.exists(os.path.join(R,p))]
write('ASSET_CATALOG.md','# Asset catalog\n\n| File | Communicates |\n|---|---|\n'+''.join(f'| `{p}` | {d} |\n' for p,d in CAT)+'\n`source/svg/` and `source/diagrams/` are editable copies; `source/build.py` regenerates everything.\n')
refs=[m for m in re.findall(r'(?:\]\(|src="|srcset=")(assets/[^)"]+)',g) if not os.path.exists(os.path.join(R,m))]
h=collections.Counter(open(f,'rb').read() for f in files('png')+files('gif'))
mm=os.environ.get('MM','Mermaid: not validated.')
write('VALIDATION_REPORT.md','placeholder')
allf=[f for f in glob.glob(R+'/**/*',recursive=True) if os.path.isfile(f)]
c=collections.Counter(f.rsplit('.',1)[-1] for f in allf)
write('VALIDATION_REPORT.md',f'# Validation report\n\n## Totals\n\nFiles: {len(allf)}. '+', '.join(f'{k}: {v}' for k,v in sorted(c.items()))+f'.\nSVG count includes editable copies in `source/svg/`.\n\n## Results\n\n- Missing catalog targets: {len(miss)}.\n- Broken image paths in integration guide: {len(refs)}.\n- Byte-identical duplicate PNG/GIF files: {sum(v-1 for v in h.values())}.\n- Logo copy identical to the upload: {open(LOGO,"rb").read()==open(P("assets/logo/sayanjali-nexus-logo-original.jpg"),"rb").read()}.\n- {mm}\n- '+'\n'.join(res)+'\n\n## Known limitations\n\n- The supplied logo is a 100×100 JPEG with a white background. A vector or high-resolution transparent original would improve the banners and social preview.\n- SVG text uses system fonts, so widths vary slightly; PNGs were rendered with Inter.\n- Wide diagrams have small text on phones; use `architecture-mobile`.\n- Not tested on GitHub itself. Project tests were not run, so no test status is claimed.\n- Banners embed the logo as base64 raster data.\n')
z=shutil.make_archive(os.path.join(os.path.dirname(R),'SAYANJALI-BLOCKCHAIN-ASSETS'),'zip',os.path.dirname(R),os.path.basename(R))
with zipfile.ZipFile(z) as archive:
    assert archive.testzip() is None
print(dict(c),len(allf),len(CAT),miss,refs,bad,os.path.getsize(z)//1024,'KB; output:',z)
