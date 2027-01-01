// Word Chain Arena (2–10 players, Classic + Experimental, server-authoritative)
// Auto-creates lightweight D1 tables and prunes rooms older than 24 hours.

const ATTACK_LETTERS = new Set(['q', 'x', 'z', 'j', 'k']);
const START_LETTERS = 'abcdefghiklmnoprstw';
const TWISTS = [
  { id: 'normal', label: 'Standard Round' },
  { id: 'min5', label: '5+ Letters Only' },
  { id: 'no_e', label: 'No Letter "E"' },
  { id: 'no_a', label: 'No Letter "A"' },
  { id: 'double_xp', label: 'Double XP Round' },
  { id: 'reverse', label: 'Reverse Direction!' },
];

// Fast built-in starter set of common words (fallback dictionaryapi.dev caches new valid words into D1)
const CORE_WORDS = new Set([
  'able','about','above','across','action','active','actor','actual','add','address','admit','adult',
  'advice','affect','afford','afraid','after','again','against','age','agency','agent','agree','ahead',
  'air','airport','alarm','album','alive','allow','almost','alone','along','already','always','amaze',
  'among','amount','anchor','ancient','anger','angle','animal','ankle','answer','anxiety','apart','apple',
  'apply','april','area','arena','argue','arise','army','around','array','arrive','arrow','article',
  'artist','aspect','asset','assist','assume','atlas','atom','attach','attack','attend','audio','august',
  'author','autumn','avoid','awake','award','aware','away','awesome','axis','baby','back','badge',
  'bag','bake','balance','ball','banana','band','bank','bar','bare','bark','base','basic','basket',
  'bath','battle','beach','bean','bear','beat','beauty','became','become','bed','beef','been','beer',
  'before','begin','behind','being','belief','bell','below','belt','bench','berry','best','better',
  'beyond','bicycle','big','bike','bill','bird','birth','bit','bite','black','blade','blame','blank',
  'blast','blend','bless','blind','blink','block','blog','blood','bloom','blow','blue','board','boat',
  'body','boil','bold','bomb','bond','bone','bonus','book','boom','boost','boot','border','bore','born',
  'boss','both','bottle','bottom','bound','bowl','box','boxes','boy','brain','branch','brand','brass',
  'brave','bread','break','breath','brick','bridge','brief','bright','bring','broad','broken','bronze',
  'broom','brown','brush','bubble','bucket','budget','build','bullet','bundle','burn','burst','bus',
  'bush','busy','butter','button','buy','buyer','cabin','cable','cafe','cage','cake','calm','camera',
  'camp','canal','cancel','candle','candy','canvas','cap','capital','captain','car','carbon','card',
  'care','career','cargo','carpet','carry','cart','case','cash','cast','castle','cat','catch','cause',
  'cave','cease','cell','center','chain','chair','chalk','chance','change','charge','chart','chase',
  'chat','cheap','check','cheek','cheese','chef','cherry','chess','chest','chicken','chief','child',
  'chill','chin','chip','choice','choose','chord','church','circle','city','civil','claim','clap',
  'class','clean','clear','clerk','click','client','cliff','climb','clinic','clip','clock','close',
  'cloth','cloud','club','clue','coach','coal','coast','coat','code','coding','coffee','coin','cold',
  'collar','color','column','combat','come','comedy','comet','comic','common','comply','cone','config',
  'connect','control','cook','cookie','cool','copper','copy','coral','core','corn','corner','cost',
  'cotton','couch','cough','could','count','country','couple','course','court','cover','cow','crack',
  'craft','crane','crash','crazy','cream','create','credit','creek','crew','crime','crisp','critic',
  'crop','cross','crowd','crown','crude','cruel','crush','cry','cube','culture','cup','curious','curl',
  'curve','custom','cute','cycle','dad','daily','dairy','damage','dance','danger','dare','dark','dash',
  'data','date','dawn','day','deal','dear','debate','debt','decade','decay','decide','deck','deep',
  'deer','defend','define','degree','delay','delete','delta','demand','demo','dental','deny','depend',
  'depth','desert','design','desk','detail','detect','device','dial','diary','dict','diesel','diet',
  'differ','digit','dinner','direct','dirt','dirty','disc','dish','disk','diver','divide','dock','doctor',
  'dog','dollar','domain','donate','done','door','dose','double','doubt','dough','down','dozen','draft',
  'drag','dragon','drain','drama','draw','dream','dress','drift','drill','drink','drive','drone','drop',
  'drum','dry','duck','due','dune','during','dust','duty','dwarf','each','eager','eagle','ear','early',
  'earn','earth','ease','east','easy','eat','echo','edge','edit','editor','effect','effort','egg','eight',
  'either','elbow','elder','elect','element','eleven','elite','else','email','embark','ember','emerge',
  'emoji','empire','employ','empty','enable','end','enemy','energy','engine','enjoy','enough','ensure',
  'enter','entire','entry','equal','equip','erase','error','escape','essay','estate','ethics','even',
  'event','ever','every','exact','exam','exceed','excel','except','excite','excuse','exit','exotic',
  'expand','expect','expert','export','expose','extend','extra','eye','fabric','face','fact','factor',
  'fade','fail','fair','faith','fall','false','fame','family','famous','fan','fancy','far','farm',
  'fast','fat','fatal','father','fault','favor','fax','fear','feast','feat','feed','feel','feet','fell',
  'fence','ferry','fest','fetch','fever','few','fiber','field','fierce','fifth','fifty','fight','figure',
  'file','fill','film','filter','final','find','fine','finger','finish','fire','firm','first','fish',
  'fit','five','fix','fixed','flag','flame','flash','flat','flavor','fleet','flesh','flex','flight',
  'flip','float','flock','flood','floor','flour','flow','flower','fluid','flush','fly','foam','focus',
  'fog','fold','folk','follow','font','food','foot','force','forest','forget','fork','form','formal',
  'format','forum','fossil','found','four','fox','frame','frank','free','freeze','fresh','friend','frog',
  'from','front','frost','fruit','fuel','full','fun','fund','funny','future','gadget','gain','galaxy',
  'game','gap','garage','garden','garlic','gas','gate','gather','gauge','gear','gender','gene','genius',
  'gentle','get','ghost','giant','gift','ginger','girl','give','glad','glance','glass','glide','global',
  'globe','glory','glove','glow','glue','goal','goat','gold','golden','golf','good','goose','gossip',
  'grab','grace','grade','grain','grand','grant','grape','graph','grasp','grass','grave','gray','great',
  'green','greet','grid','grief','grill','grin','grind','grip','ground','group','grow','growth','guard',
  'guess','guest','guide','guitar','gulf','gum','gun','gust','gym','habit','hair','half','hall','hammer',
  'hand','handle','hang','happy','harbor','hard','harm','hat','have','hawk','hazard','head','health',
  'hear','heart','heat','heavy','hedge','heel','height','hello','helmet','help','herb','here','hero',
  'hidden','hide','high','hike','hill','hint','hire','history','hit','hobby','hold','hole','hollow',
  'home','honest','honey','honor','hood','hook','hope','horn','horse','host','hotel','hour','house',
  'hover','huge','human','humor','hunt','hurry','hurt','hybrid','ice','icon','idea','ideal','idle',
  'ignore','image','impact','import','impose','improve','inbox','inch','income','index','indoor','infant',
  'inform','inject','ink','inner','input','insect','inside','insist','intend','intent','intro','invest',
  'invite','iron','island','issue','item','ivory','jacket','jaguar','jam','jar','java','jazz','jeans',
  'jelly','jet','jewel','job','join','joint','joke','jolly','joy','judge','juice','jumbo','jump','june',
  'jungle','junior','just','kayak','keep','kettle','key','kick','kid','kind','king','kiss','kit','kite',
  'knee','knife','knight','knock','knot','know','label','labor','lace','lack','ladder','lady','lake',
  'lamb','lamp','land','lane','laptop','large','laser','last','late','later','laugh','launch','lava',
  'law','lawn','layer','lazy','lead','leader','leaf','league','lean','learn','lease','least','leave',
  'left','leg','legacy','legal','legend','lemon','lend','length','lens','less','lesson','letter','level',
  'lever','library','life','lift','light','like','lily','limb','limit','line','link','lion','liquid',
  'list','listen','little','live','lively','living','load','loan','lobby','local','lock','lodge','logic',
  'logo','lonely','long','look','loop','loose','lord','lose','loss','lost','lot','lotus','loud','love',
  'lover','low','lower','loyal','luck','lucky','lumber','lunch','lunar','luxury','lyric','machine',
  'mad','made','magic','magnet','mail','main','major','make','maker','male','mall','mango','manner',
  'manual','map','maple','marble','march','margin','marine','mark','market','marry','marsh','mask','mass',
  'master','match','math','matrix','matter','may','mayor','maze','meadow','meal','mean','meat','medal',
  'media','medium','meet','melody','melon','melt','member','memory','mend','menu','mercy','merge','merit',
  'merry','mesh','mess','metal','meter','method','metric','middle','might','mild','mile','milk','mill',
  'mind','mine','minor','mint','minus','minute','mirror','miss','mist','mix','mobile','mock','mode',
  'model','modern','modest','modify','module','moment','money','monkey','month','mood','moon','moral',
  'more','morning','most','mother','motion','motor','mount','mouse','mouth','move','movie','much','mud',
  'mug','music','must','mutual','my','myth','nail','name','narrow','nation','native','nature','navy',
  'near','neat','neck','need','needle','neglect','neon','nerve','nest','net','never','new','news','next',
  'nice','night','nine','noble','node','noise','noisy','none','noon','norm','normal','north','nose',
  'note','notice','noun','novel','now','number','nurse','nut','oak','oasis','oat','obey','object','ocean',
  'october','odd','offer','office','often','oil','okay','old','olive','omega','once','one','onion',
  'online','only','open','opera','option','orange','orbit','order','organ','origin','other','outer',
  'output','oval','oven','over','owe','owl','own','owner','oxygen','pace','pack','packet','page','pain',
  'paint','pair','palace','pale','palm','pan','panel','panic','paper','parade','parcel','parent','park',
  'part','party','pass','past','pasta','paste','patch','path','patrol','pause','pay','peace','peach',
  'peak','pear','pearl','pen','pencil','people','pepper','per','perfect','period','permit','person',
  'pet','petal','phase','phone','photo','phrase','piano','pick','picnic','piece','pier','pig','pill',
  'pilot','pin','pine','pink','pipe','pitch','pixel','pizza','place','plain','plan','plane','planet',
  'plant','plate','play','player','plea','please','plenty','plot','plug','plum','plus','pocket','poem',
  'poet','point','polar','pole','police','policy','polish','polite','poll','pond','pool','poor','pop',
  'port','portal','pose','post','pot','potato','pound','pour','powder','power','praise','pray','prefer',
  'prefix','press','pretty','price','pride','prime','prince','print','prior','prism','prison','prize',
  'probe','profit','promo','prompt','proof','proper','proud','prove','public','pull','pulse','pump',
  'punch','pupil','pure','purple','push','put','puzzle','python','quack','quake','quality','quant',
  'quartz','queen','query','quest','queue','quick','quiet','quilt','quit','quite','quiz','quote','rabbit',
  'race','rack','radar','radio','rage','raid','rail','rain','raise','rake','rally','ramp','ranch','random',
  'range','rank','rapid','rare','rate','ratio','raw','ray','reach','react','read','reader','ready','real',
  'realm','reason','recall','recent','recipe','record','red','reduce','reed','reef','refer','reform',
  'refund','region','reject','relate','relax','relay','relief','rely','remain','remind','remote','remove',
  'rent','repair','repeat','reply','report','rescue','reset','resist','resort','rest','result','retail',
  'return','reveal','review','reward','rhythm','ribbon','rice','rich','ride','rider','ridge','rifle',
  'right','rigid','ring','rinse','riot','ripe','rise','risk','ritual','rival','river','road','roar',
  'roast','rob','robot','robust','rock','rocket','rod','role','roll','roof','room','root','rope','rose',
  'rough','round','route','row','royal','rubber','rug','rule','ruler','rumor','run','runner','rush','rust',
  'sad','safe','safety','sage','sail','sailor','saint','salad','sale','salmon','salt','same','sample',
  'sand','sandy','sane','save','saw','say','scale','scan','scar','scarf','scene','scent','scheme',
  'school','science','scope','score','scout','scrap','screen','script','scroll','sea','seal','search',
  'season','seat','second','secret','sector','secure','seed','seek','seem','select','self','sell','send',
  'senior','sense','sensor','series','serve','server','set','settle','seven','shade','shadow','shaft',
  'shake','shall','shape','share','shark','sharp','shave','sheep','sheet','shelf','shell','shield',
  'shift','shine','ship','shirt','shock','shoe','shop','shore','short','shot','should','shout','show',
  'shower','shrimp','shrink','shut','shy','sick','side','sigh','sight','sign','signal','silent','silk',
  'silly','silver','simple','since','sing','singer','single','sink','sip','sir','sister','sit','site',
  'six','size','sketch','ski','skill','skin','skip','skirt','skull','sky','slam','slap','sleep','slice',
  'slide','slim','slip','slope','slot','slow','small','smart','smash','smell','smile','smoke','smooth',
  'snack','snake','snap','snow','soap','soccer','social','sock','soda','sofa','soft','soil','solar',
  'sold','sole','solid','solve','some','son','song','soon','sorry','sort','soul','sound','soup','sour',
  'source','south','space','spade','spare','spark','speak','speed','spell','spend','sphere','spice',
  'spider','spike','spin','spirit','splash','split','spoken','spoon','sport','spot','spray','spread',
  'spring','sprint','square','stable','stack','staff','stage','stain','stair','stake','stamp','stand',
  'star','stare','start','state','static','status','stay','steak','steal','steam','steel','steep',
  'stem','step','stick','still','sting','stock','stone','stop','store','storm','story','stove','strap',
  'straw','stream','street','stress','strict','stride','strike','string','strip','stroke','strong',
  'studio','study','stuff','style','subtle','such','sudden','sugar','suit','summer','summit','sun',
  'sunny','sunset','super','supply','sure','surf','surge','survey','sweet','swim','swing','switch',
  'sword','symbol','sync','system','table','tablet','tackle','tag','tail','take','tale','talent','talk',
  'tall','tank','tap','tape','target','task','taste','tax','taxi','tea','teach','team','tear','tech',
  'tell','temple','ten','tender','tennis','tense','tent','term','test','text','thank','that','the',
  'theme','then','theory','there','thick','thin','thing','think','third','this','thorn','those','three',
  'thrive','throat','throw','thumb','thunder','ticket','tide','tidy','tie','tiger','tight','tile','till',
  'tilt','time','timer','tiny','tip','tire','title','toast','today','toe','token','tomato','tone','tool',
  'tooth','top','topic','torch','toss','total','touch','tough','tour','toward','towel','tower','town',
  'toy','trace','track','trade','trail','train','trait','trap','trash','travel','tray','treat','tree',
  'trend','trial','tribe','trick','trim','trip','triple','trophy','truck','true','trust','truth','try',
  'tube','tuck','tulip','tune','tunnel','turbo','turkey','turn','turtle','tutor','twice','twin','twist',
  'two','type','ultra','unable','uncle','under','undo','unfair','union','unique','unit','unite','unity',
  'unlock','until','update','upload','upper','upset','urban','urge','usage','use','useful','user','usual',
  'valley','value','valve','van','vapor','vary','vase','vast','vault','vector','velvet','vendor','verb',
  'verify','verse','very','vessel','vest','vet','vibe','video','view','villa','vine','violet','violin',
  'viral','virtue','virus','visa','vision','visit','visual','vital','vivid','vocal','voice','void',
  'volt','volume','vote','vowel','voyage','wage','wagon','waist','wait','wake','walk','wall','wallet',
  'walnut','wander','want','war','warm','warn','warp','wash','wasp','waste','watch','water','wave',
  'wax','way','weak','wealth','weapon','wear','weave','web','wedge','week','weekly','weigh','weird',
  'welcome','west','wet','whale','what','wheat','wheel','when','where','which','while','whip','white',
  'whole','wide','width','wife','wild','will','win','wind','window','wine','wing','wink','winner',
  'winter','wipe','wire','wise','wish','wit','witch','with','within','wizard','wolf','woman','wonder',
  'wood','wooden','wool','word','work','worker','world','worm','worry','worth','would','wrap','wrist',
  'write','writer','wrong','yacht','yard','yarn','year','yell','yellow','yes','yet','yield','yoga',
  'yogurt','young','youth','zebra','zero','zest','zig','zigzag','zinc','zip','zipper','zone','zoo','zoom',
  // Longer bonus words (8+ letters)
  'adventure','algorithm','amazing','analysis','apartment','architecture','argument','attention',
  'available','backpack','beautiful','beginning','behavior','birthday','butterfly','calendar',
  'challenge','champion','character','chocolate','classroom','comfortable','community','completely',
  'computer','condition','confidence','connection','consider','creative','curiosity','customer',
  'dangerous','decision','delicious','dependent','describe','developer','dictionary','different',
  'difficult','direction','discovery','discussion','distance','education','effective','electric',
  'elephant','engineer','enjoyable','especially','essential','everyone','evolution','excellent',
  'exchange','exercise','experience','experiment','explorer','fantastic','favorite','feedback',
  'festival','firewall','flexible','football','foundation','framework','freedom','friendly',
  'furniture','generation','generator','geography','geometry','grammar','grateful','greatest',
  'happiness','hardware','headline','hedgehog','hospital','important','impossible','incredible',
  'industry','infinite','influence','information','innovate','inspiration','instagram','interface',
  'internet','interview','introduce','invention','jellyfish','keyboard','knowledge','language',
  'laughter','leadership','learning','lightning','listening','literature','magazine','marketing',
  'material','mechanic','medicine','memories','midnight','mobility','mountain','movement',
  'musician','national','negative','neighbor','networking','newspaper','notebook','objective',
  'operator','opposite','optimize','ordinary','organize','original','painting','parallel',
  'password','peaceful','perfection','personal','platform','pleasant','pleasure','positive',
  'possible','powerful','practice','precious','prepared','pressure','previous','principle',
  'priority','probably','progress','property','protocol','provider','purchase','question',
  'rainbow','reaction','readable','reliable','remember','reminder','research','resource',
  'response','security','sentence','sequence','separate','shoulder','software','solution',
  'speaking','specific','standard','strategy','strength','structure','student','subtitle',
  'sunshine','surprise','swimming','syllable','teaching','technology','telegram','terminal',
  'thinking','thousand','together','tomorrow','training','transfer','translate','treasure',
  'triangle','umbrella','universe','university','valuable','vacation','variable','velocity',
  'vertical','victory','vocabulary','volunteer','watermelon','weekend','wonderful','workshop',
  'yesterday','supercalifragilisticexpialidocious','extraordinary','championship','encyclopedia',
  'pronunciation','communication','international','representation','recommendation','transportation',
  'transformation','responsibility','misunderstanding','accomplishment','characteristics',
]);

async function ensureWcTables(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS wc_rooms (
       id TEXT PRIMARY KEY,
       code TEXT UNIQUE NOT NULL,
       mode TEXT NOT NULL DEFAULT 'classic',
       max_players INTEGER NOT NULL DEFAULT 6,
       status TEXT NOT NULL DEFAULT 'waiting',
       version INTEGER NOT NULL DEFAULT 1,
       round INTEGER NOT NULL DEFAULT 1,
       turn_idx INTEGER NOT NULL DEFAULT 0,
       direction INTEGER NOT NULL DEFAULT 1,
       current_letter TEXT NOT NULL DEFAULT 'a',
       turn_ends_at_ms INTEGER NOT NULL DEFAULT 0,
       turn_started_at_ms INTEGER NOT NULL DEFAULT 0,
       twist_id TEXT NOT NULL DEFAULT 'normal',
       twist_label TEXT NOT NULL DEFAULT 'Standard Round',
       used_words_json TEXT NOT NULL DEFAULT '[]',
       last_word TEXT NOT NULL DEFAULT '',
       last_player_name TEXT NOT NULL DEFAULT '',
       last_event TEXT NOT NULL DEFAULT '',
       winner_id TEXT NOT NULL DEFAULT '',
       winner_name TEXT NOT NULL DEFAULT '',
       host_id TEXT NOT NULL,
       created_at_ms INTEGER NOT NULL,
       updated_at_ms INTEGER NOT NULL
     )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS wc_players (
       room_id TEXT NOT NULL,
       user_id TEXT NOT NULL,
       display_name TEXT NOT NULL,
       avatar_url TEXT NOT NULL DEFAULT '',
       seat INTEGER NOT NULL,
       alive INTEGER NOT NULL DEFAULT 1,
       strikes INTEGER NOT NULL DEFAULT 0,
       score INTEGER NOT NULL DEFAULT 0,
       bonus_xp INTEGER NOT NULL DEFAULT 0,
       time_penalty_sec INTEGER NOT NULL DEFAULT 0,
       words_played INTEGER NOT NULL DEFAULT 0,
       PRIMARY KEY (room_id, user_id)
     )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS wc_dict_extra (
       word TEXT PRIMARY KEY,
       created_at_ms INTEGER NOT NULL
     )`
  ).run();
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function roundSeconds(round) {
  if (round <= 1) return 12;
  if (round === 2) return 10;
  if (round === 3) return 8;
  return 6;
}

function pickTwist(mode, round) {
  if (mode !== 'experimental') return TWISTS[0];
  if (round <= 1) return TWISTS[0];
  const pool = TWISTS.slice(1);
  return pool[Math.floor(Math.random() * pool.length)];
}

async function isValidEnglishWord(env, word) {
  if (CORE_WORDS.has(word)) return true;
  try {
    const cached = await env.DB.prepare('SELECT word FROM wc_dict_extra WHERE word = ? LIMIT 1').bind(word).first();
    if (cached) return true;
  } catch {}
  // Fast fallback check via free dictionary API; caches verified words forever in D1
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      try {
        await env.DB.prepare('INSERT OR IGNORE INTO wc_dict_extra (word, created_at_ms) VALUES (?, ?)').bind(word, Date.now()).run();
      } catch {}
      return true;
    }
  } catch {}
  return false;
}

async function awardWalletXp(env, userId, xpAmount) {
  if (!userId || xpAmount <= 0) return;
  try {
    await env.DB.prepare(
      `INSERT INTO user_wallet (user_id, xp, coins, streak, last_claim_date)
       VALUES (?, ?, 0, 0, '')
       ON CONFLICT(user_id) DO UPDATE SET xp = xp + excluded.xp`
    ).bind(userId, xpAmount).run();
  } catch {}
}

async function loadRoomPayload(env, room, viewerId = '') {
  const { results: players } = await env.DB.prepare(
    'SELECT * FROM wc_players WHERE room_id = ? ORDER BY seat ASC'
  ).bind(room.id).all();
  let usedWords = [];
  try { usedWords = JSON.parse(room.used_words_json || '[]'); } catch {}
  const alivePlayers = (players || []).filter((p) => Number(p.alive) === 1);
  const activePlayer = room.status === 'active' && alivePlayers.length > 0
    ? alivePlayers[Number(room.turn_idx) % alivePlayers.length]
    : null;
  return {
    id: room.id,
    code: room.code,
    mode: room.mode,
    max_players: Number(room.max_players),
    status: room.status,
    version: Number(room.version),
    round: Number(room.round),
    direction: Number(room.direction),
    current_letter: room.current_letter,
    turn_ends_at_ms: Number(room.turn_ends_at_ms),
    turn_started_at_ms: Number(room.turn_started_at_ms),
    twist_id: room.twist_id,
    twist_label: room.twist_label,
    used_count: usedWords.length,
    recent_words: usedWords.slice(-8),
    last_word: room.last_word,
    last_player_name: room.last_player_name,
    last_event: room.last_event,
    winner_id: room.winner_id,
    winner_name: room.winner_name,
    host_id: room.host_id,
    my_user_id: String(viewerId || ''),
    active_user_id: activePlayer ? activePlayer.user_id : '',
    active_user_name: activePlayer ? activePlayer.display_name : '',
    share_url: `https://go.uzarticle.online/w/${room.code}`,
    players: (players || []).map((p) => ({
      user_id: p.user_id,
      display_name: p.display_name,
      avatar_url: p.avatar_url || '',
      seat: Number(p.seat),
      alive: Number(p.alive) === 1,
      strikes: Number(p.strikes),
      score: Number(p.score),
      bonus_xp: Number(p.bonus_xp),
      words_played: Number(p.words_played),
    })),
  };
}

async function advanceExpiredTurn(env, room) {
  if (room.status !== 'active' || !room.turn_ends_at_ms || Date.now() <= Number(room.turn_ends_at_ms)) {
    return room;
  }
  const { results: players } = await env.DB.prepare(
    'SELECT * FROM wc_players WHERE room_id = ? ORDER BY seat ASC'
  ).bind(room.id).all();
  const alive = (players || []).filter((p) => Number(p.alive) === 1);
  if (alive.length <= 1) {
    const win = alive[0];
    await env.DB.prepare(
      'UPDATE wc_rooms SET status = ?, winner_id = ?, winner_name = ?, version = version + 1, updated_at_ms = ? WHERE id = ?'
    ).bind('finished', win ? win.user_id : '', win ? win.display_name : '', Date.now(), room.id).run();
    if (win) await awardWalletXp(env, win.user_id, 40);
    return await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(room.id).first();
  }
  const idx = Number(room.turn_idx) % alive.length;
  const loser = alive[idx];
  await env.DB.prepare('UPDATE wc_players SET alive = 0 WHERE room_id = ? AND user_id = ?')
    .bind(room.id, loser.user_id).run();

  const remaining = alive.filter((p) => p.user_id !== loser.user_id);
  const now = Date.now();
  if (remaining.length <= 1) {
    const win = remaining[0];
    const evt = `${loser.display_name} timed out! ${win ? win.display_name + ' wins!' : ''}`;
    await env.DB.prepare(
      `UPDATE wc_rooms SET status = 'finished', winner_id = ?, winner_name = ?, last_event = ?,
       version = version + 1, turn_ends_at_ms = 0, updated_at_ms = ? WHERE id = ?`
    ).bind(win ? win.user_id : '', win ? win.display_name : '', evt, now, room.id).run();
    if (win) await awardWalletXp(env, win.user_id, 40);
  } else {
    const nextIdx = idx % remaining.length;
    const secs = roundSeconds(Number(room.round));
    const evt = `${loser.display_name} ran out of time!`;
    await env.DB.prepare(
      `UPDATE wc_rooms SET turn_idx = ?, turn_started_at_ms = ?, turn_ends_at_ms = ?, last_event = ?,
       version = version + 1, updated_at_ms = ? WHERE id = ?`
    ).bind(nextIdx, now, now + secs * 1000, evt, now, room.id).run();
  }
  return await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(room.id).first();
}

export async function handleWordChain(request, env, path, json, getSessionUser) {
  // Public share preview page for https://go.uzarticle.online/w/CODE
  const shareMatch = path.match(/^\/w\/([A-Za-z0-9]{4,10})$/);
  if (shareMatch && request.method === 'GET') {
    await ensureWcTables(env);
    const code = shareMatch[1].toUpperCase();
    const room = await env.DB.prepare('SELECT * FROM wc_rooms WHERE code = ? LIMIT 1').bind(code).first();
    const modeLabel = room ? (room.mode === 'experimental' ? 'Experimental' : 'Classic') : 'Word Chain Arena';
    const title = room ? `Join Word Chain Arena (${code})` : 'Word Chain Arena · Article Edu';
    const desc = room
      ? `${modeLabel} · ${room.max_players} players · Tap to join inside Article Edu!`
      : 'Fast-paced 2–10 player English word duel on Article Edu.';
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${title}</title>
<meta property="og:title" content="${title}"/>
<meta property="og:description" content="${desc}"/>
<meta property="og:type" content="website"/>
<meta property="og:image" content="https://download.uzarticle.online/assets/logo.png"/>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px}
  .card{max-width:420px;width:100%;background:#111827;border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45)}
  .code{display:inline-block;margin:12px 0;padding:8px 18px;border-radius:999px;background:rgba(0,102,255,.16);color:#60a5fa;font-weight:800;letter-spacing:2px;font-size:20px}
  p{color:#94a3b8;line-height:1.5;margin:8px 0 22px}
  a.btn{display:block;padding:14px 18px;border-radius:14px;text-decoration:none;font-weight:700;margin-bottom:10px}
  .primary{background:#0066ff;color:#fff}
  .ghost{background:rgba(255,255,255,.06);color:#e2e8f0}
</style>
</head>
<body>
  <div class="card">
    <h1 style="margin:0;font-size:22px">${title}</h1>
    <div class="code">${code}</div>
    <p>${desc}</p>
    <a class="btn primary" href="articleedu://w/${code}">Open in Article Edu</a>
    <a class="btn ghost" href="https://download.uzarticle.online/android">Download Article Edu (Android)</a>
  </div>
</body>
</html>`;
    return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }

  if (!path.startsWith('/v1/word-chain')) return null;
  await ensureWcTables(env);

  // Lazy cleanup of rooms older than 24h
  try {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    await env.DB.prepare('DELETE FROM wc_players WHERE room_id IN (SELECT id FROM wc_rooms WHERE updated_at_ms < ?)').bind(cutoff).run();
    await env.DB.prepare('DELETE FROM wc_rooms WHERE updated_at_ms < ?').bind(cutoff).run();
  } catch {}

  const session = await getSessionUser(request, env);
  if (!session) return json({ ok: false, error: 'Sign in to play Word Chain Arena.' }, 401);
  const me = session.user;
  const myName = String(me.name || me.username || 'Player').slice(0, 28);
  const myAvatar = String(me.avatar || me.avatar_url || '');

  // GET /v1/word-chain/rooms
  if (path === '/v1/word-chain/rooms' && request.method === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM wc_players p WHERE p.room_id = r.id) AS player_count
       FROM wc_rooms r WHERE r.status IN ('waiting','active')
       ORDER BY r.status = 'waiting' DESC, r.updated_at_ms DESC LIMIT 20`
    ).all();
    return json({
      ok: true,
      rooms: (results || []).map((r) => ({
        code: r.code,
        mode: r.mode,
        status: r.status,
        max_players: Number(r.max_players),
        player_count: Number(r.player_count || 0),
        round: Number(r.round),
        share_url: `https://go.uzarticle.online/w/${r.code}`,
      })),
    });
  }

  // POST /v1/word-chain/rooms (Create)
  if (path === '/v1/word-chain/rooms' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const mode = body?.mode === 'experimental' ? 'experimental' : 'classic';
    const maxPlayers = Math.max(2, Math.min(10, Number(body?.max_players || 6)));
    const id = `wc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const code = makeCode();
    const now = Date.now();
    const letter = START_LETTERS[Math.floor(Math.random() * START_LETTERS.length)];
    await env.DB.prepare(
      `INSERT INTO wc_rooms (id, code, mode, max_players, status, version, round, turn_idx, direction,
       current_letter, turn_ends_at_ms, turn_started_at_ms, twist_id, twist_label, used_words_json,
       last_word, last_player_name, last_event, winner_id, winner_name, host_id, created_at_ms, updated_at_ms)
       VALUES (?, ?, ?, ?, 'waiting', 1, 1, 0, 1, ?, 0, 0, 'normal', 'Standard Round', '[]', '', '', ?, '', '', ?, ?, ?)`
    ).bind(id, code, mode, maxPlayers, letter, `${myName} created the room.`, me.id, now, now).run();
    await env.DB.prepare(
      `INSERT INTO wc_players (room_id, user_id, display_name, avatar_url, seat, alive, strikes, score, bonus_xp, time_penalty_sec, words_played)
       VALUES (?, ?, ?, ?, 0, 1, 0, 0, 0, 0, 0)`
    ).bind(id, me.id, myName, myAvatar).run();
    const room = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(id).first();
    return json({ ok: true, room: await loadRoomPayload(env, room, me.id) }, 201);
  }

  // POST /v1/word-chain/quick-match
  if (path === '/v1/word-chain/quick-match' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const mode = body?.mode === 'experimental' ? 'experimental' : 'classic';
    const open = await env.DB.prepare(
      `SELECT r.* FROM wc_rooms r
       WHERE r.status = 'waiting' AND r.mode = ?
         AND (SELECT COUNT(*) FROM wc_players p WHERE p.room_id = r.id) < r.max_players
       ORDER BY r.created_at_ms DESC LIMIT 1`
    ).bind(mode).first();
    if (open) {
      const existing = await env.DB.prepare(
        'SELECT 1 FROM wc_players WHERE room_id = ? AND user_id = ? LIMIT 1'
      ).bind(open.id, me.id).first();
      if (!existing) {
        const cntRow = await env.DB.prepare('SELECT COUNT(*) AS c FROM wc_players WHERE room_id = ?').bind(open.id).first();
        const seat = Number(cntRow?.c || 0);
        await env.DB.prepare(
          `INSERT INTO wc_players (room_id, user_id, display_name, avatar_url, seat, alive, strikes, score, bonus_xp, time_penalty_sec, words_played)
           VALUES (?, ?, ?, ?, ?, 1, 0, 0, 0, 0, 0)`
        ).bind(open.id, me.id, myName, myAvatar, seat).run();
        await env.DB.prepare(
          'UPDATE wc_rooms SET version = version + 1, last_event = ?, updated_at_ms = ? WHERE id = ?'
        ).bind(`${myName} joined!`, Date.now(), open.id).run();
      }
      const updated = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(open.id).first();
      return json({ ok: true, room: await loadRoomPayload(env, updated, me.id) });
    }
    // Create a fresh 6-player room
    const id = `wc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const code = makeCode();
    const now = Date.now();
    const letter = START_LETTERS[Math.floor(Math.random() * START_LETTERS.length)];
    await env.DB.prepare(
      `INSERT INTO wc_rooms (id, code, mode, max_players, status, version, round, turn_idx, direction,
       current_letter, turn_ends_at_ms, turn_started_at_ms, twist_id, twist_label, used_words_json,
       last_word, last_player_name, last_event, winner_id, winner_name, host_id, created_at_ms, updated_at_ms)
       VALUES (?, ?, ?, 6, 'waiting', 1, 1, 0, 1, ?, 0, 0, 'normal', 'Standard Round', '[]', '', '', ?, '', '', ?, ?, ?)`
    ).bind(id, code, mode, letter, `${myName} opened Quick Match.`, me.id, now, now).run();
    await env.DB.prepare(
      `INSERT INTO wc_players (room_id, user_id, display_name, avatar_url, seat, alive, strikes, score, bonus_xp, time_penalty_sec, words_played)
       VALUES (?, ?, ?, ?, 0, 1, 0, 0, 0, 0, 0)`
    ).bind(id, me.id, myName, myAvatar).run();
    const room = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(id).first();
    return json({ ok: true, room: await loadRoomPayload(env, room, me.id) }, 201);
  }

  // Room-specific routes: /v1/word-chain/rooms/:code(/action)
  const roomMatch = path.match(/^\/v1\/word-chain\/rooms\/([A-Za-z0-9_-]+)(?:\/(join|start|move|leave))?$/);
  if (!roomMatch) return json({ ok: false, error: 'Word Chain route not found' }, 404);
  const code = roomMatch[1].toUpperCase();
  const action = roomMatch[2] || '';
  let room = await env.DB.prepare('SELECT * FROM wc_rooms WHERE code = ? LIMIT 1').bind(code).first();
  if (!room) return json({ ok: false, error: 'Room not found.' }, 404);

  // GET /v1/word-chain/rooms/:code?v=
  if (!action && request.method === 'GET') {
    room = await advanceExpiredTurn(env, room);
    const reqUrl = new URL(request.url);
    const clientVer = Number(reqUrl.searchParams.get('v') || -1);
    if (clientVer > 0 && clientVer === Number(room.version)) {
      return json({ ok: true, unchanged: true, version: Number(room.version) });
    }
    return json({ ok: true, room: await loadRoomPayload(env, room, me.id) });
  }

  // POST join
  if (action === 'join' && request.method === 'POST') {
    const existing = await env.DB.prepare(
      'SELECT 1 FROM wc_players WHERE room_id = ? AND user_id = ? LIMIT 1'
    ).bind(room.id, me.id).first();
    if (!existing) {
      if (room.status !== 'waiting') return json({ ok: false, error: 'Match already started.' }, 409);
      const cntRow = await env.DB.prepare('SELECT COUNT(*) AS c FROM wc_players WHERE room_id = ?').bind(room.id).first();
      const cnt = Number(cntRow?.c || 0);
      if (cnt >= Number(room.max_players)) return json({ ok: false, error: 'Room is full.' }, 409);
      await env.DB.prepare(
        `INSERT INTO wc_players (room_id, user_id, display_name, avatar_url, seat, alive, strikes, score, bonus_xp, time_penalty_sec, words_played)
         VALUES (?, ?, ?, ?, ?, 1, 0, 0, 0, 0, 0)`
      ).bind(room.id, me.id, myName, myAvatar, cnt).run();
      await env.DB.prepare(
        'UPDATE wc_rooms SET version = version + 1, last_event = ?, updated_at_ms = ? WHERE id = ?'
      ).bind(`${myName} joined!`, Date.now(), room.id).run();
    }
    const updated = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(room.id).first();
    return json({ ok: true, room: await loadRoomPayload(env, updated, me.id) });
  }

  // POST start
  if (action === 'start' && request.method === 'POST') {
    if (String(room.host_id) !== String(me.id)) return json({ ok: false, error: 'Only host can start.' }, 403);
    if (room.status !== 'waiting') return json({ ok: false, error: 'Already started.' }, 409);
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS c FROM wc_players WHERE room_id = ?').bind(room.id).first();
    if (Number(cntRow?.c || 0) < 2) return json({ ok: false, error: 'Need at least 2 players to start.' }, 400);
    const now = Date.now();
    const twist = pickTwist(room.mode, 1);
    const secs = roundSeconds(1);
    await env.DB.prepare(
      `UPDATE wc_rooms SET status = 'active', round = 1, turn_idx = 0, direction = 1,
       twist_id = ?, twist_label = ?, turn_started_at_ms = ?, turn_ends_at_ms = ?,
       last_event = 'Match started! Go!', version = version + 1, updated_at_ms = ? WHERE id = ?`
    ).bind(twist.id, twist.label, now, now + secs * 1000, now, room.id).run();
    const updated = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(room.id).first();
    return json({ ok: true, room: await loadRoomPayload(env, updated, me.id) });
  }

  // POST move
  if (action === 'move' && request.method === 'POST') {
    room = await advanceExpiredTurn(env, room);
    if (room.status !== 'active') return json({ ok: false, error: 'Match is not active.' }, 409);
    const { results: players } = await env.DB.prepare(
      'SELECT * FROM wc_players WHERE room_id = ? ORDER BY seat ASC'
    ).bind(room.id).all();
    const alive = (players || []).filter((p) => Number(p.alive) === 1);
    const activeIdx = Number(room.turn_idx) % alive.length;
    const current = alive[activeIdx];
    if (!current || String(current.user_id) !== String(me.id)) {
      return json({ ok: false, error: 'Not your turn.' }, 403);
    }

    const body = await request.json().catch(() => ({}));
    const rawWord = String(body?.word || '').trim().toLowerCase().replace(/[^a-z]/g, '');
    const clientElapsedMs = Number(body?.elapsed_ms || 0);
    const serverElapsedMs = Math.max(0, Date.now() - Number(room.turn_started_at_ms || Date.now()));
    const elapsedMs = Math.max(clientElapsedMs, serverElapsedMs);

    if (rawWord.length < 3 || rawWord.length > 24) {
      return json({ ok: false, error: 'Word must be 3–24 letters.' }, 400);
    }
    if (rawWord[0] !== String(room.current_letter).toLowerCase()) {
      return json({ ok: false, error: `Word must start with "${String(room.current_letter).toUpperCase()}".` }, 400);
    }
    let usedWords = [];
    try { usedWords = JSON.parse(room.used_words_json || '[]'); } catch {}
    if (usedWords.includes(rawWord)) {
      return json({ ok: false, error: 'Word already used in this match.' }, 400);
    }
    // Check Experimental twist rule
    if (room.twist_id === 'min5' && rawWord.length < 5) {
      return json({ ok: false, error: 'Twist active: 5+ letters required!' }, 400);
    }
    if (room.twist_id === 'no_e' && rawWord.includes('e')) {
      return json({ ok: false, error: 'Twist active: letter "E" is banned!' }, 400);
    }
    if (room.twist_id === 'no_a' && rawWord.includes('a')) {
      return json({ ok: false, error: 'Twist active: letter "A" is banned!' }, 400);
    }

    const okWord = await isValidEnglishWord(env, rawWord);
    if (!okWord) {
      const nextStrikes = Number(current.strikes) + 1;
      await env.DB.prepare('UPDATE wc_players SET strikes = ? WHERE room_id = ? AND user_id = ?')
        .bind(nextStrikes, room.id, me.id).run();
      await env.DB.prepare('UPDATE wc_rooms SET version = version + 1, updated_at_ms = ? WHERE id = ?')
        .bind(Date.now(), room.id).run();
      return json({ ok: false, error: `"${rawWord.toUpperCase()}" is not in the dictionary. Strike ${nextStrikes}/3.` }, 400);
    }

    // Valid word! Compute bonuses (anti-paste typing speed check for long-word XP)
    const minHumanMs = rawWord.length * 90;
    const isHumanSpeed = elapsedMs >= minHumanMs;
    let instantXp = 0;
    let bonusNote = '';
    if (rawWord.length >= 15 && isHumanSpeed) {
      instantXp = 50;
      bonusNote = 'Dictionary Boss +50 XP!';
    } else if (rawWord.length >= 11 && isHumanSpeed) {
      instantXp = 25;
      bonusNote = 'Vocabulary Flex +25 XP!';
    } else if (rawWord.length >= 8 && isHumanSpeed) {
      instantXp = 10;
      bonusNote = 'Long Word +10 XP!';
    }
    if (room.twist_id === 'double_xp') {
      instantXp *= 2;
    }

    const lastChar = rawWord[rawWord.length - 1];
    const isAttack = ATTACK_LETTERS.has(lastChar);
    const attackPenaltySec = isAttack ? 2 : 0;
    const baseScore = rawWord.length * 10 + (isAttack ? 15 : 0);

    await env.DB.prepare(
      `UPDATE wc_players SET score = score + ?, bonus_xp = bonus_xp + ?, words_played = words_played + 1
       WHERE room_id = ? AND user_id = ?`
    ).bind(baseScore, instantXp, room.id, me.id).run();
    if (instantXp > 0) {
      await awardWalletXp(env, me.id, instantXp);
    }

    usedWords.push(rawWord);
    let direction = Number(room.direction) || 1;
    let nextRound = Number(room.round) || 1;
    let twistId = room.twist_id;
    let twistLabel = room.twist_label;
    const wordsPerRound = Math.max(2, alive.length);
    if (usedWords.length % wordsPerRound === 0) {
      nextRound += 1;
      const t = pickTwist(room.mode, nextRound);
      twistId = t.id;
      twistLabel = t.label;
      if (t.id === 'reverse') direction = direction * -1;
    }

    const nextIdx = (activeIdx + direction + alive.length) % alive.length;
    const nextSecs = Math.max(4, roundSeconds(nextRound) - attackPenaltySec);
    const now = Date.now();
    const evtParts = [`${myName}: ${rawWord.toUpperCase()}`];
    if (isAttack) evtParts.push(`Check! "${lastChar.toUpperCase()}" (-2s)`);
    if (bonusNote) evtParts.push(bonusNote);

    await env.DB.prepare(
      `UPDATE wc_rooms SET version = version + 1, round = ?, turn_idx = ?, direction = ?,
       current_letter = ?, turn_started_at_ms = ?, turn_ends_at_ms = ?,
       twist_id = ?, twist_label = ?, used_words_json = ?,
       last_word = ?, last_player_name = ?, last_event = ?, updated_at_ms = ? WHERE id = ?`
    ).bind(
      nextRound, nextIdx, direction, lastChar, now, now + nextSecs * 1000,
      twistId, twistLabel, JSON.stringify(usedWords.slice(-300)),
      rawWord, myName, evtParts.join(' · '), now, room.id
    ).run();

    const updated = await env.DB.prepare('SELECT * FROM wc_rooms WHERE id = ? LIMIT 1').bind(room.id).first();
    return json({
      ok: true,
      instant_xp: instantXp,
      attack: isAttack,
      bonus_note: bonusNote,
      room: await loadRoomPayload(env, updated, me.id),
    });
  }

  // POST leave
  if (action === 'leave' && request.method === 'POST') {
    await env.DB.prepare('DELETE FROM wc_players WHERE room_id = ? AND user_id = ?').bind(room.id, me.id).run();
    await env.DB.prepare('UPDATE wc_rooms SET version = version + 1, updated_at_ms = ? WHERE id = ?').bind(Date.now(), room.id).run();
    return json({ ok: true, left: true });
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}
