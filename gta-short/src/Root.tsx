import {Composition} from 'remotion';
import {GtaShort} from './GtaShort';
import {GtaShort40} from './GtaShort40';
import {GtaCountdown} from './GtaCountdown';
import {GlTest} from './GlTest';
import {LaunchNight} from './LaunchNight';
import {EverySin} from './EverySin';
import {BritRules} from './BritRules';
import {BadgeBillboard} from './BadgeBillboard';
import {SaVsSix, SA6_FRAMES} from './SaVsSix';
import {FiveVsSix, V56_FRAMES} from './FiveVsSix';
import {JackOfHearts, JOH_FRAMES} from './JackOfHearts';
import {JigglePhysics, JIG_FRAMES} from './JigglePhysics';
import {VigilantCase, VC1_FRAMES} from './VigilantCase';
import {BarsBreakdown, BARS_FRAMES} from './BarsBreakdown';
import {SjTally, SJ_FRAMES} from './SjTally';
import {ZkNews, ZK_FRAMES} from './ZkNews';
import {PwLong, PW_FRAMES} from './PwLong';
import {PwThumb} from './PwThumb';
import {MandyShort, MD_FRAMES} from './MandyShort';
import {M24Lyrics, M24_FRAMES} from './M24Lyrics';
import {FbSplit, FB_FRAMES} from './FbSplit';
import {FbSplit2, FB2_FRAMES} from './FbSplit2';
import {FbSplit3, FB3_FRAMES} from './FbSplit3';
import {FbSplit4, FB4_FRAMES} from './FbSplit4';
import {LeonidaEp1, EP1_FRAMES} from './ls/Ep1';
import {LsThumb} from './ls/LsThumb';
import {NpcShort, NS_FRAMES} from './ls/NpcShort';
import {SixStar, SIX_FRAMES} from './ls/SixStar';
import {Bench as VcBench} from './vc/Bench';
import {VcGallery} from './vc/Gallery';
import {VcPart1, P1_VO, P1_TAIL} from './vc/Part1';
import {VcFull, FULL_DUR} from './vc/Full';
import {VcThumb} from './vc/Thumb';
import {AgentReel, AB_FRAMES} from './AgentReel';
import {BmR} from './bm/Test';
import {BmThumb} from './bm/Thumb';
import {GpFilm, GP_DUR} from './gp/Film';
import {GpThumb} from './gp/Thumb';
import {GpThumb2} from './gp/Thumb2';
import {GxFilm, GX_DUR} from './gx/Film';
import {GoatSlides, GoatLogo, GoatGrid} from './goat/Comps';
import {OneLastSunrise, SUN_DUR} from './within/Sunrise';
import {GoatReel1, R1_DUR} from './goat/reel/Reel1';
import {GoatReel2, R2_DUR} from './goat/reel/Reel2';
import {GoatReel3, R3_DUR} from './goat/reel/Reel3';
import {GoatReel4, R4_DUR} from './goat/reel/Reel4';
import {GoatReel5, R5_DUR} from './goat/reel/Reel5';
import {GoatReel6, R6_DUR} from './goat/reel/Reel6';
import {GoatReel7, R7_DUR} from './goat/reel/Reel7';
import {GoatReel8, R8_DUR} from './goat/reel/Reel8';
import {GoatReel9, R9_DUR} from './goat/reel/Reel9';
import {GoatReel10, R10_DUR} from './goat/reel/Reel10';
import {GoatReel11, R11_DUR} from './goat/reel/Reel11';
import {GoatReel12, R12_DUR} from './goat/reel/Reel12';
import {GoatReel13, R13_DUR} from './goat/reel/Reel13';
import {GoatReel14, R14_DUR} from './goat/reel/Reel14';
import {GoatReel15, R15_DUR} from './goat/reel/Reel15';
import {GoatReel16, R16_DUR} from './goat/reel/Reel16';
import {GoatReel17, R17_DUR} from './goat/reel/Reel17';
import {GoatReel18, R18_DUR} from './goat/reel/Reel18';
import {GoatReel19, R19_DUR} from './goat/reel/Reel19';
import {NightComp, NIGHT_DUR, STORIES} from './goat/tl/stories';
import {PTComp, PT_DUR, PT_STORIES} from './goat/pt';
import {OfComp, OF_STORIES} from './goat/of';
import {BBTest} from './goat/bb/Test';
import {BB} from './goat/bb';
import {DownEscalator, NR_DUR} from './nr/Escalator';
import {StepOff, SO_DUR} from './nr/StepOff';
import {NV} from './goat/nv';
import {FAM} from './fam';
import {NvPoses} from './goat/nv/Poses';
import {BritFilm} from './brit/BritFilm';
import {TOTAL_F as BRIT_TOTAL} from './brit/timeline';
import {BmFilm, BM_DUR, rFrames} from './bm/Film';

export const FPS = 30;
export const Root = () => (
  <>
    <Composition id="OneLastSunrise" component={OneLastSunrise} durationInFrames={SUN_DUR} fps={30} width={1080} height={1920} />
      <Composition id="BmFilm" component={BmFilm} durationInFrames={Math.round(BM_DUR * 30)} fps={30} width={1920} height={1080} />
    {STORIES.map((_, i) => <Composition key={i} id={`GoatNight${i + 1}`} component={NightComp(i)} durationInFrames={NIGHT_DUR} fps={30} width={1080} height={1920} />)}
    {PT_STORIES.map((_, i) => <Composition key={`pt${i}`} id={`GoatPT${i + 1}`} component={PTComp(i)} durationInFrames={PT_DUR} fps={30} width={1080} height={1920} />)}
    {OF_STORIES.map((st, i) => <Composition key={`of${i}`} id={`GoatOF${i + 1}`} component={OfComp(i)} durationInFrames={st.dur} fps={30} width={1080} height={1920} />)}
    <Composition id="BritFilm" component={BritFilm} durationInFrames={BRIT_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="NvPoses" component={NvPoses} durationInFrames={60} fps={30} width={1080} height={1920} />
    {FAM.map((b, i) => <Composition key={`fam${i}`} id={`Fam${i + 1}`} component={b.Comp} durationInFrames={b.dur} fps={30} width={1080} height={1920} />)}
    {NV.map((b, i) => <Composition key={`nv${i}`} id={`GoatNV${i + 1}`} component={b.Comp} durationInFrames={b.dur} fps={30} width={1080} height={1920} />)}
    <Composition id="BBTest" component={BBTest} durationInFrames={90} fps={30} width={1080} height={1920} />
    {BB.map((b, i) => <Composition key={`bb${i}`} id={`GoatBB${i + 1}`} component={b.Comp} durationInFrames={b.dur} fps={30} width={1080} height={1920} />)}
    <Composition id="DownEscalator" component={DownEscalator} durationInFrames={NR_DUR} fps={30} width={1080} height={1920} />
      <Composition id="StepOff" component={StepOff} durationInFrames={SO_DUR} fps={30} width={1080} height={1920} defaultProps={{debug: false}} />
      <Composition id="StepOffQA" component={StepOff} durationInFrames={SO_DUR} fps={30} width={1080} height={1920} defaultProps={{debug: true}} />
    <Composition id="GoatReel12" component={GoatReel12} durationInFrames={R12_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel13" component={GoatReel13} durationInFrames={R13_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel14" component={GoatReel14} durationInFrames={R14_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel15" component={GoatReel15} durationInFrames={R15_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel16" component={GoatReel16} durationInFrames={R16_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel17" component={GoatReel17} durationInFrames={R17_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel18" component={GoatReel18} durationInFrames={R18_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel19" component={GoatReel19} durationInFrames={R19_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel11" component={GoatReel11} durationInFrames={R11_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel10" component={GoatReel10} durationInFrames={R10_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel9" component={GoatReel9} durationInFrames={R9_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel8" component={GoatReel8} durationInFrames={R8_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel7" component={GoatReel7} durationInFrames={R7_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel6" component={GoatReel6} durationInFrames={R6_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel5" component={GoatReel5} durationInFrames={R5_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel4" component={GoatReel4} durationInFrames={R4_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel3" component={GoatReel3} durationInFrames={R3_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel2" component={GoatReel2} durationInFrames={R2_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatReel1" component={GoatReel1} durationInFrames={R1_DUR} fps={30} width={1080} height={1920} />
    <Composition id="GoatSlides" component={GoatSlides} durationInFrames={63} fps={30} width={1080} height={1350} />
    <Composition id="GoatLogo" component={GoatLogo} durationInFrames={3} fps={30} width={1080} height={1080} />
    <Composition id="GoatGrid" component={GoatGrid} durationInFrames={1} fps={30} width={1080} height={2090} />
    <Composition id="GxFilm" component={GxFilm} durationInFrames={Math.round(GX_DUR * 30)} fps={30} width={1920} height={1080} />
    <Composition id="GpThumb2" component={GpThumb2} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="GpThumb" component={GpThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="GpFilm" component={GpFilm} durationInFrames={Math.round(GP_DUR * 30)} fps={30} width={1920} height={1080} />
    <Composition id="BmThumb" component={BmThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="BmR" component={BmR} durationInFrames={225} fps={30} width={1920} height={1080} defaultProps={{which: 'r1' as const}} calculateMetadata={({props}) => ({durationInFrames: rFrames(props.which)})} />
    <Composition id="AgentReel" component={AgentReel} durationInFrames={AB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NpcShort" component={NpcShort} durationInFrames={NS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="VcGallery" component={VcGallery} durationInFrames={360} fps={30} width={1920} height={1080} />
    <Composition id="VcBench" component={VcBench} durationInFrames={300} fps={30} width={1920} height={1080} />
    <Composition id="VcThumb" component={VcThumb} durationInFrames={1} fps={30} width={1280} height={720} defaultProps={{v: 'A' as const}} />
    <Composition id="VcFull" component={VcFull} durationInFrames={Math.ceil(FULL_DUR * 30)} fps={30} width={1920} height={1080} />
    <Composition id="VcPart1" component={VcPart1} durationInFrames={Math.ceil((P1_VO + P1_TAIL) * 30)} fps={30} width={1920} height={1080} />
    <Composition id="SixStar" component={SixStar} durationInFrames={SIX_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LsThumb" component={LsThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="LeonidaEp1" component={LeonidaEp1} durationInFrames={EP1_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="FbSplit4" component={FbSplit4} durationInFrames={FB4_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FbSplit3" component={FbSplit3} durationInFrames={FB3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FbSplit2" component={FbSplit2} durationInFrames={FB2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FbSplit" component={FbSplit} durationInFrames={FB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="M24Lyrics" component={M24Lyrics} durationInFrames={M24_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MandyShort" component={MandyShort} durationInFrames={MD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PwThumb" component={PwThumb} durationInFrames={1} fps={30} width={1280} height={720} defaultProps={{v: 'A' as const}} />
    <Composition id="PwLong" component={PwLong} durationInFrames={PW_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="ZkNews" component={ZkNews} durationInFrames={ZK_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="SjTally" component={SjTally} durationInFrames={SJ_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BarsBreakdown" component={BarsBreakdown} durationInFrames={BARS_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="VigilantCase" component={VigilantCase} durationInFrames={VC1_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="JigglePhysics" component={JigglePhysics} durationInFrames={JIG_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="JackOfHearts" component={JackOfHearts} durationInFrames={JOH_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FiveVsSix" component={FiveVsSix} durationInFrames={V56_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="SaVsSix" component={SaVsSix} durationInFrames={SA6_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BadgeBillboard" component={BadgeBillboard} durationInFrames={2340} fps={FPS} width={1080} height={1920} />
    <Composition id="BritRules" component={BritRules} durationInFrames={2091} fps={FPS} width={1080} height={1920} />
    <Composition id="EverySin" component={EverySin} durationInFrames={1731} fps={FPS} width={1080} height={1920} />
    <Composition id="LaunchNight" component={LaunchNight} durationInFrames={903} fps={FPS} width={1080} height={1920} />
    <Composition id="GlTest" component={GlTest} durationInFrames={30} fps={30} width={540} height={960} />
    <Composition id="GtaCountdown" component={GtaCountdown} durationInFrames={35 * FPS} fps={FPS} width={1080} height={1920} />
    <Composition id="GtaShort40" component={GtaShort40} durationInFrames={40 * FPS} fps={FPS} width={1080} height={1920} />
    <Composition id="GtaShort" component={GtaShort} durationInFrames={20 * FPS} fps={FPS} width={1080} height={1920} />
  </>
);
