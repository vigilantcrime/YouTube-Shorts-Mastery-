/* The ten GOAT night-shift stories (data only; the engine is Night.tsx). */
import React from 'react';
import {NIGHT_DUR, NightReel, Story} from './Night';

const SAME7: [string, string] = ['Same night. Same 7 AM.', 'Different life.'];
export const STORIES: Story[] = [
  { // 1 — creator vs scroller
    t1: ["Everyone's scrolling...", '...except the creator.'], t3: ['Now he sleeps.', "His content doesn't."], t4: SAME7,
    end: ['He posted while they scrolled.', "That's why he's the GOAT."],
    rooms: ['THE SCROLLER', 'THE 9–5', 'THE CREATOR'], win1: 'BRAND DEAL #1 +£150', board: ['GOAT CO.', 'DAY 1 – just me'],
    low: ['KLARNA -£35', 'TEMU -£40', 'UBER EATS -£22', 'SCREEN TIME 6H'], lowBank: '£0', mid: [1200, 1250, 1300, 1350],
    win: ['UGC ORDER +£450', 'AD REVENUE +£340', 'BRAND DEAL +£2,000', 'SPOTIFY +£96'], bank: [3200, 113600, 169700, 494000], final: 2400000,
    bubbles: ['HOW?!', 'WHAT?!'], sign: 'GOAT CO.',
  },
  { // 2 — builder vs gossip
    t1: ["Everyone's in the group chat...", '...except the builder.'], t3: ['Now he sleeps.', "His agency doesn't."], t4: SAME7,
    end: ['He built while they gossiped.', 'Now they gossip about him.'],
    rooms: ['THE GOSSIP', 'THE FOLLOWER', 'THE BUILDER'], win1: 'CLIENT #1 +£300', board: ['GOAT CO.', 'DAY 1 – 0 clients'],
    low: ['BET365 -£50', 'VAPE -£12', 'BOTTLE -£180', 'OVERDRAFT -£25'], lowBank: '£0', mid: [900, 950, 980, 1020],
    win: ['RETAINER +£2,500', 'UGC PACK +£900', 'CLIENT #12 +£1,200', 'RENEWAL +£2,500'], bank: [5400, 98000, 210000, 512000], final: 1900000,
    bubbles: ['HIM?!', 'NO WAY'], sign: 'GOAT CO.',
  },
  { // 3 — artist vs party (the masked rapper)
    t1: ["Everyone's out partying...", '...except the artist.'], t3: ['Now he sleeps.', "His songs don't."], t4: SAME7,
    end: ['He recorded while they partied.', 'Now they pay to see him.'],
    rooms: ['THE PARTY', 'THE AUDIENCE', 'THE ARTIST'], win1: 'FIRST 1,000 STREAMS', board: ['', ''], prop: 'mic',
    low: ['CLUB ENTRY -£25', 'SHOTS -£48', 'TAXI -£31', 'KEBAB -£9'], lowBank: '£0', mid: [1100, 1150, 1200, 1240],
    win: ['SPOTIFY +£1,400', 'SYNC DEAL +£6,000', 'SHOW +£2,500', 'MERCH +£480'], bank: [2100, 64000, 148000, 386000], final: 1250000,
    bubbles: ['WAIT...', 'HIM?!'], sign: 'GOAT REC.',
  },
  { // 4 — editor vs binge
    t1: ["Everyone's binge-watching...", '...except the editor.'], t3: ['Now he sleeps.', "His clients don't."], t4: SAME7,
    end: ['He edited while they watched.', 'Now they watch him.'],
    rooms: ['THE BINGER', 'THE 9–5', 'THE EDITOR'], win1: 'FIRST EDIT +£80', board: ['GOAT EDITS', 'DAY 1 – 1 client'],
    low: ['NETFLIX -£15', 'DISNEY+ -£8', 'PRIME -£9', 'PIZZA -£24'], lowBank: '£0', mid: [1300, 1340, 1380, 1420],
    win: ['EDIT PACKAGE +£1,500', 'RETAINER +£3,000', 'COURSE SALE +£97', 'AGENCY +£4,200'], bank: [4800, 120000, 236000, 540000], final: 1600000,
    bubbles: ['HOW?!', 'WHAT?!'], sign: 'GOAT EDITS',
  },
  { // 5 — original vs copycat (DMCA)
    t1: ["Everyone's reposting...", '...except the original.'], t3: ['Now he sleeps.', "His bot doesn't."], t4: ['Same night. Same 7 AM.', 'Different outcome.'],
    end: ['They copied while he created.', 'Originals get paid.'],
    rooms: ['THE COPYCAT', 'THE REPOSTER', 'THE ORIGINAL'], win1: 'BRAND DEAL #1 +£500', board: ['GOAT CO.', 'DAY 1 – original'],
    low: ['COPYRIGHT STRIKE', 'DMCA TAKEDOWN', 'ACCOUNT FLAGGED', 'DEMONETISED'], lowBank: '£0', mid: [400, 380, 340, 300],
    win: ['LICENSING +£2,000', 'TAKEDOWN ✓', 'BRAND DEAL +£5,000', 'AD REVENUE +£900'], bank: [3000, 88000, 190000, 430000], final: 1500000,
    bubbles: ['BANNED?!', 'HOW?!'], sign: 'GOAT CO.',
  },
  { // 6 — hustler vs complainer
    t1: ["Everyone's complaining...", '...except the hustler.'], t3: ['Now he sleeps.', "His store doesn't."], t4: SAME7,
    end: ['He worked while they complained.', "Results don't hear excuses."],
    rooms: ['THE COMPLAINER', 'THE 9–5', 'THE HUSTLER'], win1: 'SALE #1 +£19', board: ['GOAT STORE', 'DAY 1 – 0 sales'],
    low: ['TAKEAWAY -£28', 'LOTTERY -£10', 'OVERDRAFT -£25', 'SKY BET -£20'], lowBank: '£0', mid: [1150, 1200, 1250, 1300],
    win: ['NEW SALE +£49', 'WHOLESALE +£2,400', 'NEW SALE +£99', 'SUBSCRIPTION +£29'], bank: [3600, 102000, 188000, 470000], final: 2100000,
    bubbles: ['HOW?!', 'LUCKY...'], sign: 'GOAT STORE',
  },
  { // 7 — doer vs dreamer
    t1: ["Everyone's dreaming...", '...except the doer.'], t3: ['Now he sleeps.', "His systems don't."], t4: SAME7,
    end: ['They dreamed it. He did it.', "That's the whole difference."],
    rooms: ['THE DREAMER', 'THE PLANNER', 'THE DOER'], win1: 'FIRST CLIENT +£200', board: ['GOAT CO.', 'DAY 1 – started'],
    low: ['COURSE UNOPENED -£297', 'GYM UNUSED -£40', 'DOMAIN EXPIRED -£12', 'NEW IDEA #47'], lowBank: '£0', mid: [1000, 1010, 1020, 1030],
    win: ['CLIENT +£1,800', 'PARTNER PAYOUT +£3,000', 'CLIENT +£2,200', 'BONUS +£750'], bank: [4000, 92000, 176000, 455000], final: 1800000,
    bubbles: ['WHEN?!', 'HOW?!'], sign: 'GOAT CO.',
  },
  { // 8 — AI builder vs sceptic
    t1: ["Everyone's asleep...", '...except the AI builder.'], t3: ['Now he sleeps.', "His AI influencer doesn't."], t4: SAME7,
    end: ['He built a character while they slept.', 'Now it pays him in his sleep.'],
    rooms: ['THE SLEEPER', 'THE SCEPTIC', 'THE AI BUILDER'], win1: 'FIRST 1,000 FOLLOWERS', board: ['GOAT AI', 'DAY 1 – 1 character'],
    low: ['CHECKOUT -£64', 'UBER -£19', 'VINTED -£22', 'OVERDRAFT -£25'], lowBank: '£0', mid: [1250, 1280, 1300, 1330],
    win: ['20M VIEWS', 'BRAND DEAL +£2,500', 'UGC ORDER +£450', 'SHOUTOUT +£300'], bank: [2800, 74000, 162000, 398000], final: 1400000,
    bubbles: ['AI?!', "IT'S FAKE?!"], sign: 'GOAT AI',
  },
  { // 9 — investor vs spender
    t1: ["Everyone's spending...", '...except the investor.'], t3: ['Now he sleeps.', "His money doesn't."], t4: SAME7,
    end: ['He invested while they spent.', 'Now his money works nights.'],
    rooms: ['THE SPENDER', 'THE SAVER', 'THE INVESTOR'], win1: 'FIRST DIVIDEND +£4', board: ['', ''], prop: 'charts',
    low: ['TRAINERS -£180', 'CLUB -£90', 'CAR FINANCE -£320', 'FIFA POINTS -£80'], lowBank: '£0', mid: [2400, 2450, 2500, 2550],
    win: ['DIVIDEND +£120', 'RENT +£800', 'INTEREST +£310', 'DIVIDEND +£96'], bank: [6000, 140000, 260000, 610000], final: 2400000,
    bubbles: ['HOW?!', 'WHAT?!'], sign: 'GOAT CAPITAL',
  },
  { // 10 — UGC creator vs buyer
    t1: ["Everyone's buying the products...", '...except the UGC creator.'], t3: ['Now he sleeps.', "His videos don't."], t4: SAME7,
    end: ['They bought the products.', 'He got paid to show them.'],
    rooms: ['THE BUYER', 'THE FAN', 'THE UGC CREATOR'], win1: 'UGC VIDEO #1 +£150', board: ['', ''], prop: 'ring',
    low: ['IMPULSE BUY -£60', 'SHEIN -£45', 'ASOS -£38', 'DEPOP -£22'], lowBank: '£0', mid: [1200, 1230, 1260, 1290],
    win: ['UGC ORDER +£450', 'WHITELISTING +£800', 'RETAINER +£2,000', 'USAGE RIGHTS +£600'], bank: [3900, 96000, 205000, 480000], final: 1700000,
    bubbles: ['HIM?!', 'PAID?!'], sign: 'GOAT UGC',
  },
];
export const NightComp = (i: number): React.FC => () => <NightReel s={STORIES[i]} />;
export {NIGHT_DUR};
