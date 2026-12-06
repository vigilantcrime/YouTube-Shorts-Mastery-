/* 7B → outro in the flat explainer format (see flat.tsx). Every fact carries its source line. */
import React from 'react';
import {C} from './kit';
import {A} from './timeline';
import type {Shot} from './film';
import {beat, bumper, Pop, Card, Kick, Head, Note, Num, Hi, Pill, Rubber, Line, TextFront} from './flat';

const B = (id: string, phrase: string, after: number, k: string, body: (g: number) => React.ReactNode, caps = true) => beat(id, A(phrase, after) - 4, k, body, caps);
const a = A;
const Bar: React.FC<{g: number; t0: number; label: string; v: number; max: number; txt: string; hot?: boolean}> = ({g, t0, label, v, max, txt, hot}) => {
  const p = Math.min(1, Math.max(0, (g - t0) / 22)); const e = 1 - Math.pow(1 - p, 3);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 18, margin: '14px 0', opacity: g < t0 ? 0.25 : 1}}>
      <div style={{width: 120, fontFamily: 'Sans', fontWeight: 700, fontSize: 24, color: C.ink}}>{label}</div>
      <div style={{width: 760 * (v / max) * e + 6, height: 46, borderRadius: 8, background: hot ? C.red : C.slate}} />
      <div style={{fontFamily: 'CaslonD', fontSize: 38, color: hot ? C.red : C.ink, opacity: e}}>{txt}</div>
    </div>
  );
};
const Desk: React.FC<{lit: boolean}> = ({lit}) => <div style={{width: 46, height: 34, margin: 7, borderRadius: 6, background: lit ? C.amber : 'rgba(28,34,48,.16)', boxShadow: lit ? '0 0 18px rgba(242,163,58,.8)' : undefined}} />;
const Person: React.FC<{hot: boolean}> = ({hot}) => (
  <svg width={150} height={260} viewBox="0 0 150 260"><circle cx={75} cy={48} r={38} fill={hot ? C.red : C.fog} /><path d="M20 250 V150 Q20 100 75 100 Q130 100 130 150 V250 Z" fill={hot ? C.red : C.fog} /></svg>
);

export const FLAT_SHOTS: Shot[] = [
  /* ---------------- No. 7 · the food bank queue ---------------- */
  B('7B', 'twenty years', 230, '7', (g) => <>
    <Pop g={g} t0={a('twenty years', 230)} x={150} y={110} tilt={-4}><Card w={1220}>
      <Kick>Emergency food parcels · Trussell network</Kick>
      <Bar g={g} t0={a('twenty years', 230) + 6} label="2008/09" v={25899} max={3100000} txt="25,899" />
      <Bar g={g} t0={a('three million', 245)} label="2022/23" v={2986203} max={3100000} txt="2,986,203" />
      <Bar g={g} t0={a('three million', 245) + 8} label="2023/24" v={3100000} max={3100000} txt="3.1 million · record" hot />
      <Bar g={g} t0={a('three million', 245) + 16} label="2024/25" v={2885086} max={3100000} txt="2,885,086" />
    </Card></Pop>
    <Rubber g={g} t0={a('everyday', 240)} text="EVERYDAY LIFE" x={1360} y={130} rot={8} size={44} />
    <Line text="Trussell end-of-year statistics" />
  </>),
  B('7C', 'independent', 250, '7', (g) => <>
    <Pop g={g} t0={a('independent', 250)} x={160} y={150}><Card w={480}><Num g={g} t0={a('independent', 250)} to={1172} suf="+" size={120} /><Head size={40}>independent food banks</Head><Note>IFAN</Note></Card></Pop>
    <Pop g={g} t0={a('church', 250)} x={720} y={230}><Card w={480}><Head size={88} color={C.red}>Church</Head><Head size={40}>pantries</Head></Card></Pop>
    <Pop g={g} t0={a('community fridges', 250)} x={1280} y={150}><Card w={480}><Num g={g} t0={a('community fridges', 250)} to={700} suf="+" size={120} /><Head size={40}>community fridges</Head><Note>Hubbub</Note></Card></Pop>
    <Pop g={g} t0={a('up and down', 250)} x={560} y={680} tilt={0}><Pill g={g} t0={a('up and down', 250)} text="Up and down the country" v="red" size={36} /></Pop>
    <Line text="Independent Food Aid Network · Hubbub" />
  </>),
  B('7D', 'the people', 258, '7', (g) => <>
    <Pop g={g} t0={a('the people', 258)} x={150} y={100}><Head size={84} color={C.ivory}>The queue isn’t who <Hi g={g} t0={a('expect', 258)}>you’d expect</Hi>.</Head></Pop>
    <div style={{position: 'absolute', left: 150, top: 330, width: 1600}}>
      <Pill g={g} t0={a('nurses', 258)} text="Nurses" size={40} /><Pill g={g} t0={a('teaching assistants', 258)} text="Teaching assistants" size={40} />
      <Pill g={g} t0={a('pensioners', 258)} text="Pensioners" size={40} /><Pill g={g} t0={a('young mums', 258)} text="Young mums with prams" size={40} />
      <Pill g={g} t0={a('work uniforms', 258)} text="Straight from a shift" v="red" size={40} />
    </div>
  </>),
  B('7E', 'some banks', 270, '7', (g) => <>
    <Pop g={g} t0={a('kettle packs', 270)} x={170} y={140} tilt={-8}><Card w={700}><Kick>Kettle pack</Kick><Head size={58}>Food that only needs <Hi g={g} t0={a('boiling water', 270)}>boiling water</Hi></Head><Note>ITV News, Apr 2022 · Trussell</Note></Card></Pop>
    <Rubber g={g} t0={a('oven', 270)} text="OVEN OFF" x={300} y={600} rot={-6} />
    <Pop g={g} t0={a('others', 270)} x={1020} y={210} tilt={6}><Card w={700}><Kick>No-cook pack</Kick><Head size={58}>Food that doesn’t need cooking at all</Head></Card></Pop>
    <Rubber g={g} t0={a('gas', 280)} text="GAS CUT OFF" x={1120} y={640} rot={5} />
  </>),
  B('7F', 'this is one', 282, '7', (g) => <>
    <Pop g={g} t0={a('this is one', 282)} x={150} y={120}><Head size={90} color={C.ivory}>One of the <Hi g={g} t0={a('richest', 285)}>richest</Hi> countries on earth</Head></Pop>
    <Pop g={g} t0={a('millions of times', 285)} x={150} y={390} tilt={-4}><Card w={760} dark><Head size={70}>Millions of times a year…</Head></Card></Pop>
    <Pop g={g} t0={a('swallows', 290)} x={980} y={560} tilt={6}><Card w={780}><Head size={52}>…someone swallows their pride and asks <Hi g={g} t0={a('a stranger', 290)}>a stranger</Hi> for something to eat.</Head></Card></Pop>
  </>),

  /* ---------------- No. 6 · waiting to be seen ---------------- */
  bumper(6, A('number six', 297) - 6, <TextFront title="Our Health Service" sub="Greetings from Britain · est. 1948" a="#3E8FB0" b="#1E4F6B" />),
  B('6B', 'the nhs', 299, '6', (g) => <>
    <Pop g={g} t0={a('the nhs', 299)} x={170} y={130}><Card w={760}><Kick>Founded 5 July 1948</Kick><Head size={96}>The NHS</Head><Note>Britain’s proudest thing</Note></Card></Pop>
    <div style={{position: 'absolute', left: 1000, top: 200, width: 800}}>
      <Pill g={g} t0={a('free at the point', 300)} text="Free at the point of use" v="cream" size={38} />
      <Pill g={g} t0={a('after the war', 300)} text="Built after the war" size={38} />
      <Pill g={g} t0={a('turned away', 300)} text="Nobody turned away for being poor" size={38} />
    </div>
    <Line text="NHS founded 5 July 1948" />
  </>),
  B('6C', 'but right now', 307, '6', (g) => <>
    <Pop g={g} t0={a('millions of people', 307)} x={150} y={110}><Card w={800}><Kick>Waiting for treatment · England</Kick><Num g={g} t0={a('millions of people', 307)} to={7.38} dec={2} suf=" million" size={130} /><Head size={38}>waits on the list (about 6.24 million patients)</Head></Card></Pop>
    <Pop g={g} t0={a('more than', 313)} x={1030} y={300} tilt={6}><Card w={720}><Num g={g} t0={a('more than', 313)} to={116000} size={120} /><Head size={38}>waiting over a year (52+ weeks)</Head></Card></Pop>
    <div style={{position: 'absolute', left: 160, top: 640, width: 1600}}>
      <Pill g={g} t0={a('living in pain', 315)} text="Living in pain" size={36} /><Pill g={g} t0={a('unable to work', 315)} text="Unable to work" size={36} />
      <Pill g={g} t0={a('letter', 320)} text="Waiting for a letter that never comes" v="red" size={36} />
    </div>
    <Line text="NHS England, referral to treatment (RTT) waiting times, Sep 2026" />
  </>),
  B('6D', 'a and e', 326, '6', (g) => <>
    <Pop g={g} t0={a('a and e', 326)} x={150} y={110}><Head size={100} color={C.ivory}>A&amp;E, after dark</Head></Pop>
    <Pop g={g} t0={a('trolleys', 326)} x={150} y={330} tilt={-6}><Card w={520}><Head size={56}>Trolleys in corridors</Head><Note>For hours. Sometimes overnight.</Note></Card></Pop>
    <Pop g={g} t0={a('hard chairs', 330)} x={700} y={390}><Card w={520}><Head size={56}>Elderly people on hard chairs</Head></Card></Pop>
    <Pop g={g} t0={a('ambulances', 330)} x={1250} y={330} tilt={6}><Card w={520}><Head size={56}>Ambulances queued outside</Head></Card></Pop>
    <Rubber g={g} t0={a('nowhere', 335)} text="NOWHERE TO HAND OVER" x={520} y={740} rot={-4} size={54} />
  </>),
  B('6E', 'eight am', 340, '6', (g) => {
    const t0 = a('eight am', 340), sec = Math.max(0, Math.min(59, Math.floor((g - t0) / 30)));
    return <>
      <Pop g={g} t0={t0} x={560} y={110} tilt={0}><Card w={800} dark pad={40}><div style={{fontFamily: 'Type', fontSize: 120, textAlign: 'center', color: '#9CF2B0'}}>08:00:{String(sec).padStart(2, '0')}</div>
        {g >= a('already in', 345) && <div style={{fontFamily: 'Type', fontSize: 38, textAlign: 'center', color: '#9CF2B0', marginTop: 10}}>You are number 23 in the queue</div>}</Card></Pop>
      <Pop g={g} t0={a('behind every', 349)} x={330} y={560} tilt={-3}><Head size={80} color={C.ivory}>Behind every number is <Hi g={g} t0={a('a person', 349)}>a person</Hi>.</Head></Pop>
      <Pop g={g} t0={a('costs more than', 352)} x={600} y={740} tilt={0}><Pill g={g} t0={a('costs more than', 352)} text="For some, the wait costs more than time" v="red" size={34} /></Pop>
    </>;
  }),

  /* ---------------- No. 5 · growing up in one room ---------------- */
  bumper(5, A('number five', 356) - 6, <TextFront title="Home Sweet Home" sub="Greetings from Britain" a="#C98A5A" b="#7A4A2E" />),
  B('5B', 'imagine', 360, '5', (g) => <>
    <Pop g={g} t0={a('imagine', 360)} x={160} y={110} tilt={-5}><Card w={760}><Kick>One room</Kick>
      <div style={{position: 'relative', height: 420, border: `6px solid ${C.ink}`, borderRadius: 6, background: 'rgba(28,34,48,.05)'}}>
        {[['Mum', 'mum dad'], ['Dad', 'mum dad'], ['You', 'you and'], ['Siblings', 'siblings']].map(([t, ph], i) => g >= a(ph, 360) ? <div key={t} style={{position: 'absolute', left: 30 + (i % 2) * 340, top: 30 + Math.floor(i / 2) * 120, padding: '14px 26px', borderRadius: 10, background: i === 2 ? C.red : C.slate, color: C.ivory, fontFamily: 'Sans', fontWeight: 700, fontSize: 32}}>{t}</div> : null)}
        {g >= a('to a bed', 366) && <div style={{position: 'absolute', left: 30, bottom: 30, right: 30, height: 110, borderRadius: 10, background: C.kraft, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 34}}>2 TO A BED</div>}
      </div></Card></Pop>
    <div style={{position: 'absolute', left: 1010, top: 260, width: 800}}>
      <Pill g={g} t0={a('homework', 366)} text="No space for homework" size={38} />
      <Pill g={g} t0={a('kitchen', 370)} text="Shared kitchen down the hall" size={38} />
      <Pill g={g} t0={a('strangers', 370)} text="Used by strangers" v="red" size={38} />
    </div>
  </>),
  B('5C', 'temporary accommodation', 375, '5', (g) => <>
    <Pop g={g} t0={a('temporary accommodation', 375)} x={260} y={130} tilt={-3}><Card w={1400} pad={50}><Kick>Children in temporary accommodation · England</Kick><Num g={g} t0={a('hundred and sixty', 375)} to={178690} size={190} /><Head size={44}>children, 30 June 2026 (the VO’s “more than 160,000” is an older count)</Head></Card></Pop>
    <div style={{position: 'absolute', left: 300, top: 650, width: 1400}}>
      <Pill g={g} t0={a('for months', 380)} text="Some for months" size={38} /><Pill g={g} t0={a('for years', 380)} text="Some for years" v="red" size={38} />
    </div>
    <Line text="MHCLG, statutory homelessness statistics, temporary accommodation, Jun 2026" />
  </>),
  B('5D', 'families get placed', 384, '5', (g) => <>
    <Pop g={g} t0={a("b and b's", 386)} x={150} y={160} tilt={-7}><Card w={500}><Kick>Vacancies</Kick><Head size={70}>B&amp;Bs</Head></Card></Pop>
    <Pop g={g} t0={a('office blocks', 386)} x={710} y={220}><Card w={500}><Kick>Converted</Kick><Head size={70}>Old office blocks</Head></Card></Pop>
    <Pop g={g} t0={a('hostels', 386)} x={1270} y={160} tilt={7}><Card w={500}><Kick>Shared</Kick><Head size={70}>Hostels</Head></Card></Pop>
    <Pop g={g} t0={a('miles from', 388)} x={480} y={640} tilt={0}><Pill g={g} t0={a('miles from', 388)} text="Miles from their old school and friends" v="red" size={40} /></Pop>
  </>),
  B('5E', 'kids travel', 392, '5', (g) => <>
    <div style={{position: 'absolute', left: 160, top: 130, width: 1600}}>
      <Pill g={g} t0={a('hours a day', 392)} text="Hours a day just to get to class" size={42} />
      <Pill g={g} t0={a('unpacking', 396)} text="They stop unpacking" v="red" size={42} />
    </div>
    <Rubber g={g} t0={a('temporary is', 400)} text="TEMPORARY" x={700} y={360} rot={-7} size={96} />
    <Pop g={g} t0={a('only childhood', 401)} x={200} y={600} tilt={0}><Head size={68} color={C.ivory}>…for a lot of these children it’s <Hi g={g} t0={a('only childhood', 401)}>the only childhood</Hi> they’ll ever remember.</Head></Pop>
  </>),

  /* ---------------- No. 4 · the mould that kills (quiet) ---------------- */
  bumper(4, A('four the mold', 408) - 6),
  B('4B', 'in december', 410, '4', (g) => <>
    <Pop g={g} t0={a('in december', 410)} x={560} y={170} tilt={0}><Card w={800} pad={60} style={{textAlign: 'center'}}>
      <Head size={76}>Awaab Ishak</Head><div style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 38, marginTop: 18, color: C.slate}}>aged two</div>
      <div style={{fontFamily: 'Caslon', fontSize: 32, marginTop: 18, color: C.slate}}>died 21 December 2020 · Rochdale</div></Card></Pop>
  </>, true),
  B('4C', 'the coroner', 418, '4', (g) => <>
    <Pop g={g} t0={a('the coroner', 418)} x={260} y={140} tilt={-3}><Card w={1400} pad={56}><Kick>Coroner’s finding · 15 Nov 2022</Kick>
      <div style={{fontFamily: 'Type', fontSize: 46, lineHeight: 1.35}}>“…a severe respiratory condition caused due to <Hi g={g} t0={a('exposure', 418)}>prolonged exposure to mould</Hi> in his home environment.”</div>
      <Note>Senior Coroner Joanne Kearsley</Note></Card></Pop>
    <Line text="Prevention of Future Deaths report, Nov 2022" />
  </>),
  B('4D', 'his parents', 422, '4', (g) => <>
    <div style={{position: 'absolute', left: 170, top: 140, width: 900}}>
      <Pill g={g} t0={a('complained', 422)} text="Complaint" v="cream" size={40} /><Pill g={g} t0={a('again and again', 422)} text="Complaint" v="cream" size={40} /><Pill g={g} t0={a('again and again', 422) + 12} text="Complaint" v="cream" size={40} />
    </div>
    <Rubber g={g} t0={a('nothing meaningful', 426)} text="NOTHING MEANINGFUL DONE" x={220} y={360} rot={-5} size={58} />
    <Pop g={g} t0={a('walls and ceilings', 430)} x={260} y={600} tilt={0}><Head size={62} color={C.ivory}>A toddler breathed it in, <Hi g={g} t0={a('every single day', 430)} color="rgba(120,150,110,.8)">every single day</Hi>.</Head></Pop>
  </>),
  B('4E', 'his death led', 436, '4', (g) => <>
    <Pop g={g} t0={a('his death led', 436)} x={300} y={140} tilt={-4}><Card w={1300} pad={56}><Kick>In force 27 October 2025 · social housing, England</Kick><Head size={110}>Awaab’s Law</Head>
      <div style={{fontFamily: 'Caslon', fontSize: 40, marginTop: 20}}>Social landlords must deal with dangerous damp and mould within <Hi g={g} t0={a('strict time limits', 440)}>strict time limits</Hi>.</div></Card></Pop>
    <Line text="Social Housing (Regulation) Act 2023, s.42 · MHCLG" />
  </>),
  B('4F', 'but across britain', 446, '4', (g) => <>
    <Pop g={g} t0={a('black mould', 446)} x={170} y={110}><Head size={84} color={C.ivory}>Black mould up the bedroom walls</Head></Pop>
    <div style={{position: 'absolute', left: 170, top: 330, width: 1600}}>
      <Pill g={g} t0={a('wipe it down', 450)} text="Wipe it down" size={40} /><Pill g={g} t0={a('comes back', 450)} text="It comes back" v="red" size={40} />
      <Pill g={g} t0={a('they complain', 452)} text="Complain" size={40} /><Pill g={g} t0={a('they wait', 455)} text="Wait" size={40} />
      <Pill g={g} t0={a('windows stay shut', 455)} text="Windows shut" size={40} /><Pill g={g} t0={a('heating stays', 455)} text="Heating off" v="red" size={40} />
    </div>
    <Pop g={g} t0={a('mold wins', 460)} x={600} y={640} tilt={0}><Head size={90} color={C.ivory}>The mould <Hi g={g} t0={a('mold wins', 460)} color="rgba(120,150,110,.85)">wins again</Hi>.</Head></Pop>
  </>),

  /* ---------------- No. 3 · the children who go without ---------------- */
  bumper(3, A('three the children', 466) - 6, <TextFront title="Happy Days" sub="Greetings from Britain" a="#E3A33E" b="#B5532E" />),
  B('3B', 'more than four million', 468, '3', (g) => {
    const t1 = a('one in three', 470), t2 = a('one in two', 475);
    return <>
      <Pop g={g} t0={a('more than four million', 468)} x={150} y={110} tilt={-4}><Card w={760}><Kick>Children in poverty · UK</Kick><Num g={g} t0={a('more than four million', 468)} to={4.45} dec={2} suf=" million" size={120} /><Head size={40}>31% · after housing costs, 2023/24</Head><Note>Some areas: more than 1 in 2</Note></Card></Pop>
      <Pop g={g} t0={t1} x={1000} y={160} tilt={6}><Card w={760}><Kick>A class of 30</Kick>
        <div style={{display: 'flex', flexWrap: 'wrap', width: 600}}>{Array.from({length: 30}).map((_, i) => <Desk key={i} lit={(g >= t1 && i < 9) || (g >= t2 && i < 15)} />)}</div>
        <Head size={40}>{g >= t2 ? '…in some places, closer to 1 in 2' : '≈ 1 in 3'}</Head></Card></Pop>
      <Line text="DWP, Households Below Average Income 2023/24 · End Child Poverty Coalition" />
    </>;
  }),
  B('3C', 'what does that', 478, '3', (g) => <>
    <div style={{position: 'absolute', left: 160, top: 150, width: 1600}}>
      <Pill g={g} t0={a('hungry', 480)} text="Turning up to school hungry" size={42} />
      <Pill g={g} t0={a('cereal bars', 482)} text="Cereal bars in teachers’ drawers" v="cream" size={42} />
      <Pill g={g} t0={a('same shoes', 486)} text="Same shoes till the toes push through" size={42} />
      <Pill g={g} t0={a('not hungry', 492)} text="“I’m not hungry” at lunch" v="red" size={42} />
    </div>
    <Pop g={g} t0={a('no money', 495)} x={420} y={640} tilt={0}><Head size={76} color={C.ivory}>…because they know there’s <Hi g={g} t0={a('no money', 495)}>no money</Hi>.</Head></Pop>
  </>),
  B('3D', 'kids not inviting', 498, '3', (g) => <>
    <Pop g={g} t0={a('kids not inviting', 498)} x={160} y={120}><Head size={80} color={C.ivory}>Not inviting friends round</Head></Pop>
    <div style={{position: 'absolute', left: 160, top: 330, width: 1600}}>
      <Pill g={g} t0={a('school trips', 504)} text="School trips" strike={a('school trips', 504) + 6} v="cream" size={44} />
      <Pill g={g} t0={a('birthday parties', 504)} text="Birthday parties" strike={a('birthday parties', 504) + 6} v="cream" size={44} />
      <Pill g={g} t0={a('winter', 506)} text="A winter coat that fits" strike={a('winter', 506) + 10} v="cream" size={44} />
    </div>
  </>),
  B('3E', 'children as young', 509, '3', (g) => <>
    <Pop g={g} t0={a('children as young', 509)} x={150} y={110} tilt={-4}><Card w={820}><Kick>Aged seven</Kick><Head size={56}>Worrying about money, about bills, about whether Mum is okay</Head></Card></Pop>
    <div style={{position: 'absolute', left: 1040, top: 160, width: 760}}>
      <Pill g={g} t0={a('at school', 520)} text="How they do at school" size={36} />
      <Pill g={g} t0={a('healthy', 520)} text="How healthy they are" size={36} />
      <Pill g={g} t0={a('how long they live', 520)} text="How long they live" v="red" size={36} />
    </div>
    <Pop g={g} t0={a('written off', 526)} x={200} y={640} tilt={0}><Head size={74} color={C.ivory}>Some kids are <Hi g={g} t0={a('written off', 526)}>written off</Hi> before they’ve had a chance to start.</Head></Pop>
  </>),

  /* ---------------- No. 2 · the silent killer of young men (quiet, support line) ---------------- */
  bumper(2, A('number two', 531) - 6),
  B('2B', "here's", 535, '2', (g) => <>
    <Pop g={g} t0={a("here's", 535)} x={150} y={110} tilt={-4}><Card w={820}><Kick>Biggest killer of men under 50 · UK</Kick>
      <Pill g={g} t0={a('car crashes', 542)} text="Car crashes" strike={a('car crashes', 542) + 8} v="cream" size={44} /><br />
      <Pill g={g} t0={a('not cancer', 542)} text="Cancer" strike={a('not cancer', 542) + 8} v="cream" size={44} /><br />
      {g >= a('cancer suicide', 542) + 10 && <Head size={110} color={C.red}>Suicide</Head>}</Card></Pop>
    <Line text="CALM · Office for National Statistics" />
  </>),
  B('2C', 'around three quarters', 547, '2', (g) => {
    const t0 = a('around three quarters', 547);
    return <>
      <Pop g={g} t0={t0} x={150} y={130} tilt={-3}><Card w={900}><Kick>UK suicides</Kick><div style={{display: 'flex', gap: 30}}>{[0, 1, 2, 3].map((i) => <Person key={i} hot={g >= t0 + 8 + i * 6 && i < 3} />)}</div><Head size={52}>Around 3 in 4 are men</Head></Card></Pop>
      <div style={{position: 'absolute', left: 1130, top: 200, width: 700}}>
        <Pill g={g} t0={a('not their mates', 554)} text="Never told their mates" size={36} /><Pill g={g} t0={a('not their family', 554)} text="Not their family" size={36} />
        <Pill g={g} t0={a('not a doctor', 554)} text="Not a doctor" v="red" size={36} />
      </div>
      <Line text="ONS · National Records of Scotland · NISRA" />
    </>;
  }),
  B('2D', 'because a lot', 558, '2', (g) => <>
    {([['MAN UP', 'man up', 120, 120, -6], ['STOP MOANING', 'stop moaning', 820, 170, 4], ['GET ON WITH IT', 'get on with it', 200, 340, 3], ["BOYS DON'T CRY", "boys don't cry", 900, 380, -4]] as [string, string, number, number, number][]).map(([t, ph, x, y, r]) => <Rubber key={t} g={g} t0={a(ph, 559)} text={t} x={x} y={y} rot={r} size={60} color="#D8C7A8" />)}
    <Pop g={g} t0={a("i'm all right", 570)} x={660} y={560} tilt={0}><div style={{width: 600, height: 300, borderRadius: 150, background: C.ivory, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(0,0,0,.5)', border: `10px double ${C.red}`}}>
      <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 70, color: C.inkBlue}}>{g >= a('anything but', 570) ? 'I’m not.' : 'I’m all right, mate.'}</div></div></Pop>
  </>),
  B('2E', 'and then one day', 575, '2', (g) => <>
    <Pop g={g} t0={a('and then one day', 575)} x={300} y={300} tilt={0}><Head size={92} color={C.ivory}>“How did we <Hi g={g} t0={a('never saw', 575)}>never see it</Hi> coming?”</Head></Pop>
  </>),
  B('2F', "if you're watching", 580, '2', (g) => <>
    <Pop g={g} t0={a("if you're watching", 580)} x={410} y={130} tilt={0}><Card w={1100} pad={60} style={{textAlign: 'center'}}><Kick color={C.slate}>Please talk to someone</Kick><Head size={84}>Samaritans</Head>
      <div style={{fontFamily: 'CaslonD', fontSize: 150, color: C.red, margin: '10px 0'}}>116 123</div><Head size={36}>Free · any time · UK &amp; Ireland · samaritans.org</Head></Card></Pop>
    <Pop g={g} t0={a("you don't have to", 590)} x={420} y={760} tilt={0}><Head size={50} color={C.ivory}>You don’t have to be at breaking point to call.</Head></Pop>
  </>),

  /* ---------------- No. 1 · dying alone, and nobody noticing (quiet) ---------------- */
  bumper(1, A('number one', 597) - 6),
  B('1B', 'in january', 599, '1', (g) => <>
    <Pop g={g} t0={a('in january', 599)} x={150} y={140} tilt={-4}><Card w={760}><Kick>January 2006</Kick><Head size={70}>A flat in Wood Green, north London</Head><Note>Officials came to take it back over rent arrears</Note></Card></Pop>
    <Pop g={g} t0={a('joyce', 608)} x={1000} y={300} tilt={4}><Card w={760} pad={50} style={{textAlign: 'center'}}><Head size={72}>Joyce Carol Vincent</Head><div style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 36, color: C.slate, marginTop: 14}}>1965 – 2003</div></Card></Pop>
    <Line text="Press reports, 2006 · Dreams of a Life (2011, dir. Carol Morley)" />
  </>),
  B('1C', 'she was sitting', 610, '1', (g) => <>
    <div style={{position: 'absolute', left: 160, top: 150, width: 1000}}>
      <Pill g={g} t0={a('television', 612)} text="The TV still on" size={42} />
      <Pill g={g} t0={a('christmas presents', 612)} text="Christmas presents, wrapped, never given" v="cream" size={42} />
    </div>
    <Pop g={g} t0={a('more than two years', 618)} x={1080} y={360} tilt={6}><Card w={680}><Kick>She had been dead for</Kick><Num g={g} t0={a('more than two years', 618)} to={2} suf="+ years" size={140} /><Note>Believed to have died in December 2003</Note></Card></Pop>
  </>),
  B('1D', "she wasn't", 622, '1', (g) => <>
    <div style={{position: 'absolute', left: 160, top: 120, width: 1600}}>
      <Pill g={g} t0={a('thirty', 626)} text="In her thirties" size={40} /><Pill g={g} t0={a('friends', 628)} text="Friends" size={40} />
      <Pill g={g} t0={a('a family', 628)} text="Family" size={40} /><Pill g={g} t0={a('a career', 628)} text="A career" size={40} />
      <Pill g={g} t0={a('musicians', 630)} text="Met famous musicians" v="cream" size={40} />
    </div>
    <Pop g={g} t0={a('most crowded', 634)} x={200} y={470} tilt={0}><Head size={78} color={C.ivory}>One of the most crowded cities in the world, and <Hi g={g} t0={a('nobody came', 634)}>nobody came looking</Hi>.</Head></Pop>
  </>),
  B('1E', 'the bills went', 637, '1', (g) => <>
    <div style={{position: 'absolute', left: 160, top: 150, width: 1000}}>
      <Pill g={g} t0={a('bills went unpaid', 637)} text="Bills unpaid" size={44} /><Pill g={g} t0={a('post piled', 640)} text="Post piled up behind the door" v="cream" size={44} />
      <Pill g={g} t0={a('the smell', 643)} text="“The smell? The bins.”" size={44} />
    </div>
    <Pop g={g} t0={a('over two years', 645)} x={300} y={560} tilt={0}><Head size={84} color={C.ivory}>For over two years, the world <Hi g={g} t0={a('carried on', 645)}>carried on</Hi> without her.</Head></Pop>
  </>),
  B('1F', "she isn't", 650, '1', (g) => <>
    <Pop g={g} t0={a("she isn't", 650)} x={160} y={110}><Head size={92} color={C.ivory}>She isn’t the only one.</Head></Pop>
    <div style={{position: 'absolute', left: 160, top: 320, width: 1600}}>
      <Pill g={g} t0={a('days', 653)} text="Found days later" size={40} /><Pill g={g} t0={a('weeks', 653)} text="Weeks" size={40} /><Pill g={g} t0={a('sometimes months', 653)} text="Sometimes months" v="red" size={40} />
    </div>
    <Pop g={g} t0={a('elderly people', 659)} x={160} y={520} tilt={-3}><Card w={1500}><Head size={50}>Elderly people with no family nearby · people who drifted away · people who fell through <Hi g={g} t0={a('every crack', 665)}>every crack</Hi></Head></Card></Pop>
  </>),

  /* ---------------- outro ---------------- */
  B('O1', 'britain has', 671, 'O', (g) => <>
    {([['Sorry!', 'the cues', 160, 180], ['After you.', 'the politeness', 760, 300], ['You all right?', 'you all right', 1240, 160]] as [string, string, number, number][]).map(([t, ph, x, y]) =>
      <Pop key={t} g={g} t0={a(ph, 671)} x={x} y={y} tilt={0}><Card w={480} pad={30} style={{borderRadius: 40, textAlign: 'center'}}><Head size={58}>{t}</Head></Card></Pop>)}
    <Pop g={g} t0={a('nobody waits', 675)} x={330} y={600} tilt={0}><Head size={60} color={C.ivory}>…that nobody <Hi g={g} t0={a('waits to hear', 675)}>waits to hear the answer</Hi> to.</Head></Pop>
  </>),
  B('O2', 'but on the list', 677, 'O', (g) => <>
    <Pop g={g} t0={a('but on the list', 677)} x={250} y={300} tilt={0}><Head size={96} color={C.ivory}>How easy it is to <Hi g={g} t0={a('disappear', 680)}>disappear</Hi>, and have nobody notice.</Head></Pop>
  </>),
  B('O3', 'so maybe tonight', 686, 'O', (g) => <>
    <Pop g={g} t0={a('message that mate', 686)} x={130} y={200} tilt={-6}><Card w={520}><Kick>Tonight</Kick><Head size={56}>Message that mate you haven’t heard from</Head></Card></Pop>
    <Pop g={g} t0={a('knock', 690)} x={700} y={260}><Card w={520}><Kick>Tomorrow</Kick><Head size={56}>Knock on your elderly neighbour’s door</Head></Card></Pop>
    <Pop g={g} t0={a('ask someone', 692)} x={1270} y={200} tilt={6}><Card w={520}><Kick>Every day</Kick><Head size={56}>Ask how they are, and <Hi g={g} t0={a('actually wait', 692)}>actually wait</Hi></Head></Card></Pop>
  </>),
  B('O4', 'if this video', 697, 'O', (g) => <>
    <Pop g={g} t0={a('if this video', 697)} x={200} y={140} tilt={-4}><Card w={900} pad={50}><Kick>Your turn</Kick><Head size={80}>What darkest thing about British life did we miss?</Head><Note>Tell us in the comments</Note></Card></Pop>
    <Rubber g={g} t0={a('subscribe', 702)} text="SUBSCRIBE" x={1240} y={240} rot={-8} size={80} />
  </>),
];
