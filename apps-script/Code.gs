const LIMIT = 4;
const WINNERS = 'Raffle Winners';
const HEADERS = ['Draw number', 'Winner', 'Selected at', 'Registration key'];
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Raffle').addItem('Set up registration form', 'setupRaffle').addItem('Open draw console', 'openRaffle').addItem('Show registration URL', 'showRegistrationUrl').addToUi();
}
function setupRaffle() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getDocumentProperties();
  if (props.getProperty('FORM_ID')) { showRegistrationUrl(); return; }
  const response = ui.prompt('Raffle setup', 'Event title:', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  const title = response.getResponseText().trim() || 'Event Raffle';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName(WINNERS)) throw new Error('A winners tab already exists. Use a fresh spreadsheet for this event.');
  const form = FormApp.create(title + ' — Registration');
  form.setDescription('Enter your full name once to enter the free raffle. Your name will be stored in a private spreadsheet and may be announced if selected.');
  form.setConfirmationMessage('You are registered. Good luck!');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setPublishingSummary(false);
  form.setShowLinkToRespondAgain(false);
  const item = form.addTextItem().setTitle('Full name').setRequired(true);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  if (typeof form.setPublished === 'function') form.setPublished(true);
  form.setAcceptingResponses(true);
  const tab = ss.insertSheet(WINNERS);
  tab.appendRow(HEADERS);
  tab.setFrozenRows(1);
  tab.getRange('A1:D1').setFontWeight('bold');
  tab.setColumnWidth(2, 230);
  props.setProperties({FORM_ID:form.getId(), ITEM_ID:String(item.getId()), EVENT_TITLE:title});
  showRegistrationUrl();
}
function form_() {
  const id = PropertiesService.getDocumentProperties().getProperty('FORM_ID');
  if (!id) throw new Error('Run Raffle → Set up registration form first.');
  return FormApp.openById(id);
}
function showRegistrationUrl() {
  const f = form_();
  const t = HtmlService.createTemplateFromFile('Links');
  t.publicUrl = f.getPublishedUrl(); t.editUrl = f.getEditUrl();
  SpreadsheetApp.getUi().showModalDialog(t.evaluate().setWidth(560).setHeight(260), 'Registration links');
}
function openRaffle() {
  form_();
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutputFromFile('Draw').setWidth(660).setHeight(610), 'Raffle draw console');
}
function cleanName_(v) { return String(v || '').normalize('NFKC').trim().replace(/\s+/g, ' '); }
function key_(v) { return cleanName_(v).toLowerCase(); }
function uniqueNames_(names) {
  const m = new Map();
  names.forEach(v => { const name = cleanName_(v); if (name && !m.has(key_(name))) m.set(key_(name), {name, key:key_(name)}); });
  return Array.from(m.values());
}
function pool_(form) {
  const itemId = PropertiesService.getDocumentProperties().getProperty('ITEM_ID');
  const item = form.getItems().find(i => String(i.getId()) === itemId);
  if (!item) throw new Error('The original Full name question is missing. Do not delete it.');
  const names = form.getResponses().map(r => { const answer = r.getResponseForItem(item); return answer ? answer.getResponse() : ''; });
  return {entries:uniqueNames_(names), responses:names.length};
}
function winnerTab_() {
  const t = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(WINNERS);
  if (!t) throw new Error('Winners tab is missing. Restore it before drawing.');
  if (t.getRange(1,1,1,4).getValues()[0].join('|') !== HEADERS.join('|')) throw new Error('Winners tab headers changed. Restore them.');
  return t;
}
function winners_(tab) {
  if (tab.getLastRow() < 2) return [];
  return tab.getRange(2,1,tab.getLastRow()-1,4).getValues().map((r,i) => {
    if (r[0] !== i+1 || !r[1] || !r[3]) throw new Error('Winners log is invalid. Restore the original log.');
    return {number:r[0],name:String(r[1]),key:String(r[3])};
  });
}
function state_(form, pool, winners) {
  const drawn = new Set(winners.map(w=>w.key));
  return {title:PropertiesService.getDocumentProperties().getProperty('EVENT_TITLE'), open:form.isAcceptingResponses(), responses:pool.responses, unique:pool.entries.length, remaining:pool.entries.filter(x=>!drawn.has(x.key)).length, limit:LIMIT, winners:winners.map(w=>({number:w.number,name:w.name}))};
}
function locked_(fn) {
  const lock=LockService.getDocumentLock(); lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function getState() { return locked_(()=>{ const f=form_(); return state_(f,pool_(f),winners_(winnerTab_())); }); }
function closeRegistration() { return locked_(()=>{const f=form_(); f.setAcceptingResponses(false); return state_(f,pool_(f),winners_(winnerTab_()));}); }
function reopenRegistration() { return locked_(()=>{const f=form_(), w=winners_(winnerTab_()); if(w.length) throw new Error('Registration cannot reopen after the first draw.'); f.setAcceptingResponses(true); return state_(f,pool_(f),w);}); }
function choose_(pool, winners, count, rng) {
  const drawn=new Set(winners.map(w=>w.key));
  const eligible=pool.filter(x=>!drawn.has(x.key));
  const n=Math.min(count, LIMIT-winners.length, eligible.length);
  const chosen=[];
  for(let i=0;i<n;i++){const j=Math.floor(rng()*eligible.length); chosen.push(eligible.splice(j,1)[0]);}
  return chosen;
}
// The apostrophe forces spreadsheet text, even for a name beginning with '='.
function sheetText_(s) { return "'"+s; }
function drawWinners(count) {
  if (count !== 1 && count !== LIMIT) throw new Error('Invalid draw size.');
  return locked_(()=>{
    const f=form_(), tab=winnerTab_(), previous=winners_(tab);
    if(f.isAcceptingResponses()) throw new Error('Close registration before drawing.');
    const pool=pool_(f);
    if(previous.length>=LIMIT) throw new Error('All four winners have already been selected.');
    const available=pool.entries.filter(x=>!previous.some(w=>w.key===x.key)).length;
    if(available<LIMIT-previous.length) throw new Error('Not enough distinct names to complete four winners. Before the first draw, reopen registration and add more entrants.');
    const selected=choose_(pool.entries,previous,count,Math.random);
    const now=new Date();
    const rows=selected.map((x,i)=>[previous.length+i+1,sheetText_(x.name),now,sheetText_(x.key)]);
    tab.getRange(tab.getLastRow()+1,1,rows.length,4).setValues(rows);
    SpreadsheetApp.flush();
    return state_(f,pool,winners_(tab));
  });
}
