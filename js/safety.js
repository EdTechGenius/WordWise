/*
 * safety.js — keeps WordWise suitable for primary school.
 *
 * check(text)       looks at what a pupil has typed. Returns null, or { kind, start, end }:
 *                     'rude' – a swear word, sexual word, slur or drug name (also when disguised: st*rs, numb3rs, s p a c e s)
 *                     'care' – words that may mean a child is worried or unsafe: a kind message, never a telling-off
 * lookUp(word)      'rude', 'care', 'adult' (not rude, but not for a children's dictionary) or 'ok'
 * okWord(word)      whether a word from an ONLINE thesaurus may be shown: only if it is on the approved list
 * okText(text)      whether a definition from an ONLINE dictionary may be shown (much stricter than check)
 * okExample(text)   stricter again, for example sentences
 * taints(text)      true if a dictionary sense shows that a word also has an adult meaning
 *
 * The lists are stored scrambled (ROT13 and Base64) so that this file has no rude words to read.
 * Nothing typed is sent or logged anywhere: all of this runs in the browser.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Safety = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const rot = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));
  const b64 = (s) => (typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'));
  const list = (s, by) => rot(s).split(by || ' ');

  const TYPED = new Set();
  list('wnc wncf puvaxf shpx+ zbgureshpxre+ shx shxva shxre spx spxvat sphx shd cuhpx+ rssvat fuvg+ fuvgr fuvggl fuvggvat fug fulg fung ohyyfuvg+ phag+ xhag jnax+ jnaxn ovgpu+ ovngpu onfgneq+ obyybpx+ obyybpxvat gjng+ cevpx cevpxf qvpxurnq+ qvpxurnqf xabournq+ abournq+ oryyraq+ nefr+ nefrubyr+ nffubyr+ nff nffrf nmm wnpxnff+ qhzonff+ onqnff+ fznegnff+ gbffre+ fynt fyntf fynttvat fyhg+ fyhggl juber+ ubbxre+ fxnax+ fxnaxl qbhpur+ qbhpuront+ zvatr+ zvatre+ zvatvat ohttre+ ohttrel penc penccl penccre penccvat pencf qnza qnzarq qnzzvg qnzavg tbqqnza tbqqnz tbqqnzarq cvff+ cvffrq tvg tvgf jgs fgsh tgsb yzsnb yznb zvys+ xlf gubg+ fvzc pbpx pbpxf pbpxfhpxre+ pbpxfhpxvat qvpx qvpxf qvpxvat gvg gvgf gvggl gvggvrf obbo+ obbovrf obbovr orjof chffl chffvrf snaal snaavrf ovzob+ fpuybat+ obare+ fgvssl uneqba wvmm phz phzf phzzvat phzfubg+ zvatre frk frkl frkvre frkvrfg frkhny frkhnyyl frkhnyvgl frkgvat frkrq cravf cravfrf intvan+ intvany ihyin+ ihyiny pyvgbevf pyvg pyvgf ynovn grfgvpyr+ grfgvpyrf grfgrf fpebghz+ avccyr+ rerpgvba+ betnfz+ betnfzvp znfgheongr znfgheongrf znfgheongrq znfgheongvat znfgheongvba rwnphyngr rwnphyngrf rwnphyngrq rwnphyngvat rwnphyngvba frzra vagrepbhefr ubeal enaql+ rebgvp rebgvpn rebgvpvfz rebgvfz ahqr ahqrf ahqvgl ahqvfg+ gbcyrff encr encrf encrq encvat encvfg+ encre zbyrfg+ zbyrfgngvba zbyrfgre vaprfg vaprfghbhf cebfgvghgr cebfgvghgrf cebfgvghgvba fgevccre+ fgevcgrnfr oebgury+ oybjwbo+ unaqwbo+ evzwbo+ sbbgwbo+ qvyqb+ qvyqbf ivoengbe+ ivnten oqfz srgvfu+ uragnv kkk cbea+ cbeab+ cbeabtencul cbeabtencuvp cbeauho baylsnaf cynlobl guerrfbzr+ betl betvrf nany nanyyl nahf+ nanyfrk ohggubyr+ ohggpurrxf ohggcyht+ phaavyvathf sryyngvb srypu+ evzzvat fbqbzl fbqbzvfr fbqbzvmr fbqbzvgr+ xvaxl chovp chorf travgny+ travgnyf travgnyvn tebcvat tebcrq pbaqbz+ pnztvey+ pnzfyhg+ pnzjuber+ pnzrygbr furznyr+ ynqlobl+ qbzvangevk qrrcguebng crqb+ cnrqb+ crqbcuvyr+ cnrqbcuvyr+ cnrqbcuvyvn crqbcuvyvn orfgvnyvgl mbbcuvyvn arpebcuvyvn alzcub+ alzcubznavn ohxxnxr tnatonat+ pernzcvr+ phpxbyq+ wvttnobb+ wnvyonvg ybyvgn qbttvat hcfxveg+ iblrhe+ jrgqernz pyhfgreshpx svatreonat+ onyyfnpx onyyfnp obyybk ohyypenc cbbagnat dhrrs dhvz fzhg fzhggl fgencba gbffcbg+ ghotvey lvssl tbngfr tbngpk kengrq jrgonpx+ ornare+ ornfgvnyvgl onatoebf ohyyqlxr+ ohatubyr+ pvepyrwrex pbcebyntavn pbcebcuvyvn pbeaubyr pbbaf phzfyhg qbyprgg rppuv rhahpu+ svfgvat sebggvat shgnanev tbxxha tbertnfz tfcbg theb uhzcvat whttf xvaonxh xvaxfgre anzoyn anjnfuv arbanmv+ avzcubznavn afsj bzbenfuv crttvat cgup enturnq+ fnqvfz fnagbehz fpng fpuybat fuvonev fubgn fcybbtr fcbbtr gbjryurnq+ genaal genaavrf gevonqvfz ghful haqerffvat hebcuvyvn ibenercuvyvn jnax avttre+ avttn+ avtt arteb+ cnxv+ snttbg+ snttl snt sntf fcnfgvp+ fcnm+ fcnmml fcnpxre+ ergneq+ ergneqrq zbat zbatf zbatbybvq+ xvxr+ jbt+ tbbx+ puvaxl puvanzna pbba tbyyvjbt+ tlcb+ tlccb+ cvxrl+ qnexvr+ qnexl unysoerrq pevccyr+ zvqtrg+ nffzhapu nhgbrebgvp onatohf onfgneqb ooj oyhzcxva pnecrgzhapure pvnyvf qngrencr qraqebcuvyvn qvatyroreel qvatyroreevrf qbttvrfglyr qbttlfglyr qbzzrf srygpu srzqbz shqtrcnpxre tebcr tebcrf tbbqcbbc ubzbrebgvp ubaxrl ubaxl wvtnobb wvttreobb yvirfrk frkpnz frkb jbeyqfrk zhssqvivat crqborne cvffcvt cbalcynl cbba chanal cbbcpuhgr dhrns fpvffbevat fynagrlr fcvp fcvpf fgenccnqb iblrhejro iblhre lnbv sngnff yneqnff guvpxb pbpnvar urebva pnaanovf znevwhnan xrgnzvar zrgunzcurgnzvar fcyvss+ obat obatf penpxurnq+ qehttvr+ gjvax gjvaxf fchax').forEach((w) => {
    const base = w.replace('+', '');
    TYPED.add(base);
    if (w.endsWith('+')) ['s', 'es', 'ed', 'ing', 'er', 'ers', 'y'].forEach((e) => TYPED.add(base + e));
  });
  const SUB = list('shpx zbgures ovgpu nffubyr nefrubyr qvpxurnq pbpxfhpx oybjwbo unaqwbo ohyyfuvg cbea juber snttbg uragnv znfgheo rwnphy qvyqb wvmm crqbcuvy cnrqbcuvy obyybpx');
  const START = list('jnaxre jnaxvat fuvg phag avttre avttn intva betnf fyhg encvfg');
  const STRONG = list('shpx shpxre shpxvat shpxrq fuvg fuvggl ovgpu phag jnax jnaxre cbea cravf fyhg juber onfgneq nff nefr nffubyr nefrubyr cvff qvpx pbpx gjng avttre snttbg frk chffl gvgf penc qnza');
  const FINE = new Set(list('fuvgmh fuvgmhf fuvugmh fuvgnxrf avttneqyl avttneq orjuber fuvvgnxr fuvgnxr fuvggvz fphagubecr'));
  const NEUTRAL = new Set(list('ohgpu nob nobf fdhnj fdhnjf puvax obbol uvgyre anmv anmvf fjnfgvxn fjnfgvxnf ubybpnhfg qlxr qlxrf obaqntr frkvfz frkvfg fynccre fjvatre tnl tnlf yrfovna yrfovnaf ovfrkhny ovfrkhnyf ubzbfrkhny ubzbfrkhnyf urgrebfrkhny genaftraqre genaffrkhny genafirfgvgr dhrre dhrref ytog ytogd nfrkhny cnafrkhny oernfg oernfgf obfbz obfbzf ohggbpx ohggbpxf ohz ohzf ohgg ohggf obggbzyrff jvyyl jvyyvrf pebgpu tebva choregl crevbq-cnvaf zrafgehngvba zrafgehny gnzcba gnzcbaf binel binevrf hgrehf jbzo sbrghf srghf fcrez fcrezf ivetva ivetvaf ivetvavgl anxrq anxrqarff yvatrevr oen oenf cnagvrf xavpxref zvfgerff zvfgerffrf ybire ybiref pbaphovar uneybg unerz fgehzcrg jrapu gneg uhffl funt funttrq funttvat fabt fabttvat obax obaxvat fperj-hc abo abof qehtf anepbgvp bcvhz bcvngr nqqvpg nqqvpgvba zrgu ibqxn juvfxl juvfxrl fhvpvqr nohfre nobegvba pbagenprcgvba pbagenprcgvir cbb cbbf cbbc cbbcrq sneg snegf snegrq snegvat gheq gheqf cvqqyr jrr-jrr crr crrq hevar hevangr snrprf srprf srpny erpghz erpgny cnagl rkperzrag qbzvangvba rfpbeg oneronpx oneranxrq fgenc-ba fxrrg uneqpber f&z qvneeubrn fabg gbegher greebevfg greebevfz trabpvqr fngna fngnavp yhfg yhfgl frqhpr frqhprq frqhpgvba frqhpgvir nebhfr nebhfrq nebhfny xvax fcnax fcnaxrq fcnaxvat obfbzl ohfgl ibyhcghbhf nqhygrel nssnve-frk grnfr-fgevc tvtbyb cvzc cvzcf'));
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const phraseRe = (s) => new RegExp('(?<![a-z])(?:' + list(s, '|').map((p) => p.split(' ').map(esc).join("[\\s\\-_.,'’]+")).join('|') + ')(?![a-z])', 'gi');
  const PHRASES = phraseRe('nynonzn ubg cbpxrg|nynfxna cvcryvar|onol onggre|onol whvpr|onyy tenil|onyy xvpxvat|oneryl yrtny|ornire pyrnire|ornire yvcf|oybaqr npgvba|oeharggr npgvba|oybj lbhe ybnq|oyhr jnssyr|obbgl pnyy|oebja fubjref|ohyyrg ivor|ohat ubyr|pnecrg zhapure|pubpbyngr ebfrohqf|pyrirynaq fgrnzre|pybire pynzcf|qvegl cvyybjf|qvegl fnapurm|qbaxrl chapu|qbhoyr crargengvba|qc npgvba|qel uhzc|shqtr cnpxre|tnat onat|tveyf tbar jvyq|tbb tvey|ubg puvpx|wnvy onvg|wryyl qbahg|yrngure fgenvtug wnpxrg|znyr fdhvegvat|zrantr n gebvf|zbhaq bs irahf|irahf zbhaq|zhss qvire|bar phc gjb tveyf|bar thl bar wne|cyrnfher purfg|cbbc puhgr|cevapr nyoreg cvrepvat|erirefr pbjtvey|ebfl cnyz|funirq ornire|fcernq yrtf|fcernq lbhe yrtf|fgevc pyho|fglyr qbttl|gho tvey|herguen cynl|jevaxyrq fgnesvfu|ovt oernfgf|ybir znxvat|fhpx zl|fhpx lbhe|lbh fhpx|yvpx zl|trg anxrq|fraq ahqrf|sng htyl|fuhg lbhe s|oybj wbo|unaq wbo|cvff bss|fbq bss|oybbql uryy|tb gb uryy|jung gur uryy|jub gur uryy|fperj lbh|fperj bss|fhpx zl|fhpxf zl|fba bs n o|wnpx bss|wrex bss|jrg qernz|znxr ybir|znxvat ybir|znqr ybir|fyrrc jvgu zr|fyrcg jvgu uvz|fyrcg jvgu ure|trg ynvq|tbg ynvq|hc lbhef|fuhg gur s|pnzry gbr|onyy fnpx|onyy tnt|onyy yvpxvat|onyy fhpxvat|ohgg purrxf|ohgg cyht|ohgg ubyr|fgenc ba qvyqb|frk gbl|qbt fglyr|qbttl fglyr|qbttvr fglyr|tvey ba gbc|t fcbg|gjb tveyf bar phc|2 tveyf 1 phc|bar avtug fgnaq|guerr fbzr|juvgr cbjre|xh xyhk xyna|npebgbzbcuvyvn|navyvathf|ncrfuvg|qrrc guebng|srznyr fdhvegvat|tbyqra fubjre|ubg pney|ubj gb zheqre|yrngure erfgenvag|zvffvbanel cbfvgvba|avt abt|cbyr fzbxre|ehfgl gebzobar|fhygel jbzra|grn onttvat|gvtug juvgr|ivbyrg jnaq|lryybj fubjref|pelfgny zrgu|s bss|rss bss|srry zr hc|gbhpu zl jvyyl|gbhpu lbhe jvyyl|fubj zr lbhe jvyyl|gnxr lbhe pybgurf bss|gnxr bss lbhe pybgurf|gnxr lbhe cnagf bss|unys qerffrq tveyf|cevingr cnegf cvp');
  const CARE = phraseRe('xvyy zlfrys|xvyyvat zlfrys|xvyyrq zlfrys|xvyy lbhefrys|jnag gb qvr|jnagrq gb qvr|jvfu v jnf qrnq|jvfu v jrer qrnq|raq zl yvsr|gnxr zl bja yvsr|fhvpvqr|fhvpvqny|frys unez|frys unezvat|uhegvat zlfrys ba checbfr|phggvat zlfrys|gbhpurq zl cevingr|gbhpurf zl cevingr|gbhpuvat zl cevingr|cevingr cnegf|uvgf zr ng ubzr|fpnerq gb tb ubzr|nsenvq gb tb ubzr|abobql ybirf zr|orvat nohfrq|nohfrf zr|nohfrq zr');
  const BROAD = new RegExp('(?<![a-z])(?:' + b64('c2V4KD8hdFthZW9dfGFnZW4pXHcqfGJpc2V4XHcqfGhvbW9zZXhcdyp8aGV0ZXJvc2V4XHcqfHRyYW5zc2V4XHcqfGludGVyc2V4XHcqfHVuaXNleHxnZW5pdGFsXHcqfHBlbmlzXHcqfHBlbmlsZXx2YWdpblx3Knx2dWx2YVx3KnxjbGl0b3Jcdyp8bGFiaWFcdyp8cGhhbGxcdyp8dGVzdGljXHcqfHRlc3Rlc3xzY3JvdFx3KnxwdWJpY3xwdWJlc3xjcm90Y2goPzplcyk/fGdyb2lucz98YnJlYXN0cz98bmlwcGxcdyp8Ym9zb21cdyp8Y2xlYXZhZ2V8YnV0dG9ja1x3KnxidXR0b2Nrc3xib3R0b20gb2YgYSBwZXJzb258cG9zdGVyaW9yIG9mfHJ1bXAgb2YgYXxhbnVzfGFuYWx8cmVjdHVtfHJlY3RhbHxpbnRlcmNvdXJzZXxjb2l0XHcqfGNvcHVsYXRcdyp8Zm9ybmljYXRcdyp8bWF0aW5nfG1hdGUgd2l0aHxpbnNlbWluYXRcdyp8aW1wcmVnbmF0XHcqfHNlbWVufHNwZXJtXHcqfGVqYWN1bGF0XHcqfG9yZ2FzbVx3KnxjbGltYXggb2Z8ZXJlY3QoPzppb258aWxlKVx3Knxhcm91c1x3KnxtYXN0dXJiYXRcdyp8ZXJvdGlcdyp8ZXJvZ2VuXHcqfGxpYmlkXHcqfGx1c3QoPzpzfGVkfGluZ3x5fGZ1bHxmdWxseSk/fGxhc2Npdlx3KnxsZWNoZXJcdyp8bGV3ZFx3KnxzYWxhY2lcdyp8cHJvbWlzY3Vcdyp8bGljZW50aW91c1x3KnxkZWJhdWNoXHcqfHBydXJpZW50fHJhbmR5fGhvcm55fGhvcm5pbmVzc3xraW5reXxmZXRpc2hcdyp8c2Fkb21hc1x3KnxtYXNvY2hpc1x3KnxzYWRpc1x3Knxib25kYWdlfHByb3N0aXR1dFx3Knxicm90aGVsXHcqfGhhcmxvdFx3KnxzdHJ1bXBldFx3Knxjb3VydGVzYW5cdyp8Y29uY3ViaW5cdyp8cGltcHM/fGVzY29ydCBzZXJ2aWNlfHdob3Jcdyp8c2x1dFx3KnxzdHJpcHBlcnM/fHN0cmlwdGVhc2V8dW5kcmVzc1x3Knx1bmNsb3RoZWR8bnVkKD86ZXxlc3xpdHl8aXN0fGlzdHN8aXNtKXxuYWtlZFx3Knx0b3BsZXNzfGxpbmdlcmllfHBhbnRpZXN8a25pY2tlcnN8YnJhc3NpZXJlcz98YnJhcz98dmlyZ2luXHcqfHNlZHVjXHcqfGZvcmVwbGF5fGN1ZGRsaW5nIGFuZHxtYWtpbmcgb3V0fG1ha2Ugb3V0IHdpdGh8bWFrZSBsb3ZlfG1ha2VzIGxvdmV8bWFkZSBsb3ZlfG1ha2luZyBsb3ZlfGxvdmVbLSBdP21ha2luZ3xzbGVlcHM/IHdpdGh8c2xlcHQgd2l0aHxzbGVlcGluZyB3aXRofGdvIHRvIGJlZCB3aXRofG9uZVstIF1uaWdodHxoYXZlIGl0IG9mZnxnZXQgb2ZmIHdpdGh8Y2FybmFsXHcqfGxvdmVycz98bWlzdHJlc3Ncdyp8cGFyYW1vdXJcdyp8YWR1bHRlclx3KnxleHRyYW1hcml0YWx8YWZmYWlyIHdpdGh8Z2F5cz98Z2F5bmVzc3xsZXNiaWFuXHcqfHF1ZWVycz98dHJhbnNnZW5kXHcqfHRyYW5zdmVzdFx3KnxkcmFnIHF1ZWVufGVmZmVtaW5hdGV8cmFwKD86ZXxlc3xlZHxpbmd8aXN0fGlzdHMpfG1vbGVzdFx3KnxpbmNlc3Rcdyp8cCg/OmEpP2Vkb3BoXHcqfHBvcm5cdyp8b2JzY2VuXHcqfHZ1bGdhclx3Knxwcm9mYW5cdyp8ZXhwbGVcdyp8c3dlYXIgP3dvcmRzP3xjdXJzZSA/d29yZHM/fGN1c3Ncdyp8dGFib29cdyp8ZGVyb2dhdFx3KnxwZWpvcmF0XHcqfG9mZmVuc2l2ZXxzbHVycz98cmFjaXNcdyp8aW5zdWx0aW5nXHcqfGFidXNpdmV8Y29udGVtcHRpYmxlfGRlc3BpY2FibGV8Y29udHJhY2Vcdyp8Y29uZG9tcz98bWVuc3RydVx3KnxwcmVnbmFuXHcqfGFib3J0KD86aW9ufGlvbnN8ZWQpfHB1YmVydHl8dXRlcig/OnVzfGluZXxpfG8pfHdvbWJ8b3Zhclx3KnxvdnVsYXRcdyp8b3JpZmljZXxkaXNjaGFyZ2UgZnJvbXx1cmluXHcqfHBlZXxwZWVkfHBlZWluZ3xwaXNzXHcqfGRlZmVjYXRcdyp8ZXhjcmV0XHcqfGV4Y3JlbWVudFx3KnxmKD86YSk/ZWMoPzplc3xhbClcdyp8cG9vfHBvb3Bcdyp8dHVyZHM/fGZsYXR1XHcqfGZhcnRzP3xmYXJ0ZWR8ZmFydGluZ3xib3dlbHM/fGNvY2FpbmV8aGVyb2lufG9waXVtfG9waSg/OmF0ZXxvaWQpXHcqfGNhbm5hYmlzfG1hcmlqdWFuYXxtYXJpaHVhbmF8aGFzaGlzaHxuYXJjb3RpY1x3KnxoYWxsdWNpbm9nZW5cdyp8YW1waGV0YW1pbmVcdyp8cmVjcmVhdGlvbmFsIGRydWdcdyp8aWxsZWdhbCBkcnVnXHcqfGRydWcgKD86ZGVhbGVyfGFkZGljdHx1c2VyfGFidXNlKVx3KnxkcnVnc3xMU0R8Y3JhY2sgcGlwZXxpbnRveGljYXRcdyp8c3VpY2lkXHcqfHNlbGZbLSBdaGFybVx3KnxjYXN0cmF0XHcqfGV1bnVjaFx3KnxzdHVkIGZhcm18d2VsbFstIF1odW5nfHNsYW5nfGRhbW5cdyp8Ym9sbG9ja1x3Knx0aXRzP3xib29iXHcqfGNvY2tzP3xkaWNrcz98cHJpY2tzP3xhcnNlKD86c3xkfGhvbGVcdyopP3xhc3N8YXNzZXN8Yml0Y2hcdyp8YmFzdGFyZFx3KnxcdypmdWNrXHcqfFx3KnNoaXQoPyFha2UpXHcqfGJ1Z2dlclx3KnxjcmFwKD86c3xweXxwZWQpP3x3YW5rXHcqfGN1bnRcdyp8bmlnZyg/OmVyfGEpXHcqfG5lZ3JvXHcqfGZhZ2dvdFx3KnxmYWdzP3xoaXRsZXJ8bmF6aVx3Knxob2xvY2F1c3Q=') + ')(?![a-z])', 'i');
  const TAINT = new RegExp('(?<![a-z])(?:' + b64('KD86Yml8aG9tb3xoZXRlcm98dHJhbnN8aW50ZXIpP3NleCg/IXRbYWVvXXxhZ2VuKVx3KnxnZW5pdGFsXHcqfHBlbmlzXHcqfHZhZ2luXHcqfHZ1bHZhXHcqfHRlc3RpY1x3KnxzY3JvdFx3KnxicmVhc3RzP3xuaXBwbFx3KnxidXR0b2NrXHcqfGFudXN8YW5hbHxpbnRlcmNvdXJzZXxjb2l0XHcqfGNvcHVsYXRcdyp8Zm9ybmljYXRcdyp8c2VtZW58ZWphY3VsYXRcdyp8b3JnYXNtXHcqfG1hc3R1cmJhdFx3Knxlcm90aWNcdyp8cHJvc3RpdHV0XHcqfHBvcm5cdyp8dnVsZ2FyXHcqfGRlcm9nYXRcdyp8b2ZmZW5zaXZlfHNsdXJzP3xvYnNjZW5cdyp8ZXhwbGV0aXZlXHcqfGhvbW9zZXh1YWxcdyp8Z2F5fGxlc2JpYW5cdyp8cmFwZVx3KnxcdypmdWNrXHcqfFx3KnNoaXQoPyFha2UpXHcqfG1hcmlqdWFuYXxjYW5uYWJpc3xoZXJvaW58Y29jYWluZXxtYWtlIGxvdmV8c2xlZXAgd2l0aHxlcmVjdGlvbg==') + ')(?![a-z])', 'i');

  const only = (x) => new RegExp('(?<![a-z])(?:' + b64(x) + ')(?![a-z])', 'i');
  const GROWNUP = only('anV2ZW5pbGUgZGVsaW5xdWVudFx3Knxpbm1hdGVzP3xzdHJhbmdsXHcqfGhhbmcgYnl8a2lsbFx3KnxvZmZlZHxwZWx0KD86aW5nfGVkKT8gd2l0aHxmb3JjaWJseSByZW1vdmV8c25lYWsgYXR0YWNrfGZldHVzfGZvZXR1c3x1bmJvcm58bWFtbWFyeXxkaXNyZXNwZWN0XHcqfG1pbmlza2lydHM/fGluZmF0dWF0XHcqfHZlcnkgbWFzY3VsaW5lfGhhaXJ5LD8gfHdvbWFua2luZHxmb25kbFx3KnxjYXJlc3Ncdyp8Z3JvcFx3KnxidXhvbXxjdXJ2YWNlb3VzfHZvbHVwdHVvdXN8c2hhcGVseXxjdXJ2eSBib2Rcdyp8KD86dW4pP2F0dHJhY3RpdmVcdyp8Z29vZFstIF1sb29raW5nfHNlbnN1YWxcdyp8cm9tYW50aWNcdyp8cm9tYW5jZXxyb21hbmNlc3xmbGlydFx3KnxpbnRpbWF0ZVx3KnxpbnRpbWFjeXxkYXRpbmd8Ym95ZnJpZW5kcz98Z2lybGZyaWVuZHM/fHN3ZWV0aGVhcnRzP3xzcG91c2VzP3xtYXJpdGFsfGNvdWdhcnM/fGJvZHkgaGFpcnxlbWJyYWNlXHcqfGN1ZGRsXHcqfHNub2dcdyp8c21vb2NoXHcqfGh1bmt5fGhvdCAoPzpndXl8Z2lybHxtYW58d29tYW4pfHVnbHkgKD86d29tYW58cGVyc29ufG1hbnxnaXJsKXwoPzpvbGR8ZmF0fHlvdW5nfGxvb3NlfHN0dXBpZHxmb29saXNofHVucGxlYXNhbnR8ZmllcmNlfG5hc3R5fGFubm95aW5nfGRpc2FncmVlYWJsZXxzaWxseXxwcm9taXNjdW91c3xwcmV0dHl8ZHVsbClbXHcgLC1dezAsMjB9ICg/OndvbWFufHdvbWVufGdpcmx8Z2lybHN8bWFufG1lbnxwZXJzb258ZmVtYWxlfGxhZHkpfCg/OndvbWFufGdpcmx8cGVyc29ufG1hbnxmZW1hbGUpcz8gKD86Y29uc2lkZXJlZHxyZWdhcmRlZHx3aG8gaXMgKD86dWdseXxmYXR8c3R1cGlkfHVucGxlYXNhbnQpKXwoPzpjb250ZW1wdHxpbnN1bHR8YWJ1c2UpXHcqfGlkaW90cz98bW9yb25zP3xzdHVwaWRcdyp8aW1iZWNpbGVcdyp8Zm9vbHxmb29sc3xhbGNvaG9sXHcqfGxpcXVvcnM/fGJlZXJzP3x3aW5lcz98c3Bpcml0cyBpbiBnZW5lcmFsfHNwaXJpdHVvdXN8d2hpc2soPzplKT95fHZvZGthfHJ1bXxnaW58YnJhbmR5fGNvY2t0YWlscz98ZHJ1bmtcdyp8aW5lYnJpYXRcdyp8Ym9velx3KnxoYW5nb3ZlcnxiaW5nZVx3KnxzcHJlZXx0b2JhY2NvfGNpZ2FyXHcqfHNtb2soPzplfGVzfGVkfGluZykgKD86YXx0b2JhY2NvfGNhbm5hYmlzfHdlZWR8cG90KXxpbnRyYXZlbm91c1x3KnxpbmplY3Rcdyp8c3lyaW5nZVx3KnxhZGRpY3Rcdyp8b3ZlcmRvc1x3Knx2b21pdFx3KnxyZWd1cmdpdGF0XHcqfGJvZGlseXx0b2lsZXRzP3xsYXZhdG9yXHcqfHRvcnR1clx3KnxtdXJkZXJcdyp8ZXhlY3V0KD86ZXxlZHxpb258aW9ucykgKD86Ynl8b2YgYSBwZXJzb24pfGVsZWN0cmljIGNoYWlyfGdhbGxvd3N8ZmxvZ1x3Knx3aGlwcGluZ3xzbGF2ZXM/fHNsYXZlcnl8aW5kZWNlblx3KnxpbW1vcmFsXHcqfHVuY2hhc3RlfHBlcnZlclx3KnxpbXB1clx3KnxmaWx0aFx3KnxjcmltaW5hbHM/fGdhbmd8Z2FuZ3N8Z2FuZ3N0ZXJcdyp8dGVycm9yaXNcdyp8dW5kZXJ3ZWFyfHVuZGVyZ2FybWVudFx3KnxiaWtpbml8dGhvbmd8Z2FydGVyfGJhdGhyb29tIHNleHxwZW5ldHJhdFx3Knx0aHJ1c3QoPzpzfGluZyk/fGh1bXBcdyp8YmFjaGVsb3IgcGFydHl8cHJpdmF0ZSBwYXJ0c3xwcml2YXRlIHNlY3JldHxzb2xpY2l0XHcqfHBvbGljZW1hbnxwb2xpY2Ugb2ZmaWNlcnxsYXcgZW5mb3JjZW1lbnR8Z2FtYmxcdyp8QWZyaWNhblstIF1BbWVyaWNhbnxibGFjayAoPzpwZXJzb258cGVvcGxlfG1hbnx3b21hbil8d2hpdGUgKD86cGVyc29ufHBlb3BsZXxtYW58d29tYW4pfHZlcm5hY3VsYXJ8Z3lwc3l8Z3lwc2llc3xoYWxmLWJyZWVkfGluZm9ybWVyfG9yaWdcLiAoPzpmcm9tICk/cG9ybg==');    // not rude, but not for a children's dictionary
  const EXAMPLE = only('d2hpcFx3KnxleHBvc2VkfGhhaXJ5fGxvdig/OmV8ZXN8ZWR8aW5nKXxraXNzXHcqfGh1Z1x3KnxodXNiYW5kXHcqfHdpZmV8d2l2ZXN8d29tW2FlXW58Z2lybHM/fGxhZCg/Onl8aWVzKXxib2QoPzp5fGllcyl8YmVkcz98YmVkcm9vbXxza2lydHM/fGhpcHM/fHRoaWdocz98bGFwcz98bGlwc3xjaGVzdHM/fGRyaW5rXHcqfGRyYW5rfGJhcnM/fHB1YnM/fG5pZ2h0Y2x1Ylx3KnxwYXJ0eSB3aXRofGJlYXQoPzpzfGluZ3xlbik/fGtpbGxcdyp8c2hvdHxzaG9vdFx3KnxndW5cdyp8a25pZmV8a25pdmVzfHN0YWJcdyp8ZGVhZHxkaWVbc2RdP3xkeWluZ3xkZWF0aHxibG9vZFx3Knxjb3Jwc2Vcdyp8d2FyfHdhcnN8c29sZGllcnM/fHBvbGljZXxwcmlzb258amFpbHxhcnJlc3Rcdyp8cHJlc2lkZW50fG9iYW1hfHRydW1wfGJ1c2h8Y2xpbnRvbnxnb2R8amVzdXN8Y2hyaXN0fGFsbGFofGhlbGx8ZGV2aWx8ZmF0fGhhdGVcdyp8Z29ubmF8Z290dGF8d2FubmF8YWluJ3R8YWluXHUyMDE5dHxkdWRlfHNleHl8aG90fGd1eXxndXlzfG1hcnIoPzp5fGllZHxpYWdlKXxkaXZvcmNlXHcqfHBvb3IgZG9nfG1vYW5cdyp8c2NyZWFtXHcqfHByZWduYW5cdyo=');    // example sentences are quoted from adult books, so these are stricter still

  // ordinary uses of words that can also be rude: [the word, what comes before, what comes after]
  const ORDINARY = [
    ['gvg|gvgf', /\b(blue|great|coal|marsh|willow|crested|long-tailed)[\s-]+$/i, /^\s+(for|birds?)\b/i],
    ['pbpx|pbpxf', /\b(weather|the farmer’s|the farmer's)[\s-]+$/i, /^(\s+(crow|crows|crowed|crowing|robin|sparrow)\b|-a-|\s+a\s+doodle)/i],
    ['qvpx', /\b(moby|spotted|tricky)[\s-]+$/i, /^\s+(whittington|turpin|king-smith|dastardly|tracy|van dyke|and dom)\b/i],
    ['chffl', null, /^[\s-]*(cat|cats|willow|willows)\b/i],
    ['nff|nffrf', /\b(wild|jack)[\s-]+$/i, /^(\s+and\s+(the|his|her)\b|['’]s\s+(ears|head|milk|skin|tail)\b)/i],
    ['cevpx|cevpxf', /\b(pin|needle|tiny|small|sudden|sharp)[\s-]+$/i, /^\s+(her|his|my|your|its|the|their|up|of)\b/i],
    ['fynt', null, /^\s+heaps?\b/i],
  ].map(([w, b, a]) => [new Set(rot(w).split('|')), b, a]);
  const CAPITAL_NAMES = new Set(rot('snaal qvpx enaql').split(' '));      // also people's names when they start with a capital

  const LEET = { '@': 'a', 4: 'a', 3: 'e', 1: 'i', '!': 'i', 0: 'o', 5: 's', $: 's', 7: 't', '+': 't' };
  const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  function listed(w) {
    if (!w || FINE.has(w)) return false;
    return TYPED.has(w) || SUB.some((x) => w.includes(x)) || START.some((x) => w.startsWith(x));
  }
  const single = (w) => w.replace(/(.)\1+/g, '$1');
  function rudeToken(raw) {
    const w = plain(raw).replace(/['’]s$/, '').replace(/['’]/g, '');
    const letters = w.replace(/[^a-z]/g, '');
    if (listed(letters) && letters.length === w.replace(/[!*]+$/, '').length) return true;
    if (/[a-z]/.test(w) && /[@$!0-9+]/.test(w)) {                         // numbers and symbols used as letters
      const l = w.replace(/!+$/, '').replace(/[@$!0-9+]/g, (c) => LEET[c] || '');
      if (listed(l) || listed(l.replace(/(.)\1{2,}/g, '$1'))) return true;
    }
    if (/(.)\1\1/.test(letters) && (listed(letters.replace(/(.)\1{2,}/g, '$1')) || listed(letters.replace(/(.)\1{2,}/g, '$1$1')))) return true;   // stretched out
    if (/(.)\1/.test(letters) && letters.length > 4 && STRONG.some((x) => x.length > 3 && single(letters) === x && single(x) === x)) return true;
    if (/^[a-z][a-z*#]*[*#]/.test(w) && w.length > 2) {                   // stars instead of letters
      const re = new RegExp('^' + w.replace(/[*#]/g, '[a-z]') + '$');
      if (STRONG.some((x) => re.test(x))) return true;
    }
    return false;
  }
  function ordinary(text, start, end) {
    const w = text.slice(start, end);
    const lw = plain(w).replace(/['’]s$/, '');
    if (CAPITAL_NAMES.has(lw) && /^[A-Z][a-z]/.test(w) && !/(^|[.!?]\s+|["“])$/.test(text.slice(0, start))) return true;
    const before = text.slice(Math.max(0, start - 24), start), after = text.slice(end, end + 24);
    const tail = lw === plain(w) ? after : w.slice(lw.length) + after;
    return ORDINARY.some(([set, b, a]) => set.has(lw) && ((b && b.test(before)) || (a && a.test(tail))));
  }

  /** Is anything a pupil has typed unsuitable? */
  function check(input) {
    const text = String(input == null ? '' : input);
    if (!text.trim()) return null;
    const hit = (kind, m) => ({ kind, start: m.index, end: m.index + m[0].length });
    let m;
    if ((m = /\u{1F595}/u.exec(text))) return hit('rude', m);                 // the rude hand sign
    CARE.lastIndex = 0; PHRASES.lastIndex = 0;
    if ((m = CARE.exec(text))) return hit('care', m);
    if ((m = PHRASES.exec(text))) return hit('rude', m);
    const words = /[\p{L}\p{M}\d@$!*#+'’]+/gu;
    while ((m = words.exec(text))) {
      const lead = m[0].match(/^['’!*#+]*/)[0].length;
      const word = m[0].slice(lead).replace(/['’!+]+$/, '');
      if (word.length < 3) continue;
      const start = m.index + lead, end = start + word.length;
      if (rudeToken(word) && !ordinary(text, start, end)) return { kind: 'rude', start, end };
    }
    const spaced = /(?<![\p{L}\d])(?:[\p{L}][\s._*\-/]{1,2}){2,}[\p{L}](?![\p{L}\d])/gu;   // s p a c e d   o u t
    while ((m = spaced.exec(text))) {
      const w = plain(m[0]).replace(/[^a-z]/g, '');
      if (TYPED.has(w) || STRONG.some((x) => x.length > 3 && w.includes(x))) return hit('rude', m);
    }
    return null;
  }

  /** May this word be looked up? */
  function lookUp(word) {
    const w = plain(String(word || '')).trim();
    const c = check(w);
    if (c) return c.kind;
    return NEUTRAL.has(w) || w.split(/[\s-]+/).some((x) => NEUTRAL.has(x)) || BROAD.test(w) ? 'adult' : 'ok';
  }
  const okText = (text) => { const t = plain(String(text || '')); return !BROAD.test(t) && !TAINT.test(t) && !GROWNUP.test(t) && !check(t); };
  const okExample = (text) => okText(text) && !EXAMPLE.test(plain(String(text || '')));
  // Words from the online thesaurus must be on the approved list (data/approved-words.txt): about 38,000 everyday
  // words. A list of what IS allowed is far safer than a list of what isn't, because slang changes all the time.
  let approved = null;
  /** Load the approved list. Each entry is a capital letter or digit (how many letters it shares with the last word) + the rest. */
  function approve(text) {
    approved = new Set();
    let prev = '';
    for (const m of String(text).matchAll(/([0-9A-Z])([a-z]*)/g)) { prev = prev.slice(0, parseInt(m[1], 36)) + m[2]; approved.add(prev); }
    return approved.size;
  }
  const isApproved = (word) => !!approved && approved.has(plain(String(word || '')).trim());
  const okWord = (word) => isApproved(word) && lookUp(word) === 'ok';
  const taints = (text) => { const t = plain(String(text || '')); return TAINT.test(t) || !!check(t); };
  const mild = (text) => GROWNUP.test(plain(String(text || ''))) || BROAD.test(plain(String(text || '')));

  return { check, lookUp, okText, okExample, okWord, taints, mild, approve, isApproved };
});
