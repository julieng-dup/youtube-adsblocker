import assert from "node:assert/strict";
import "../core.js";
const {classify,pair,mediaRule,defaults,trackingRules}=globalThis.Lab;
const a="JHTPTIF5iTPobVdB",h="vXAcV0o7-LOsngtw";
const e=classify("https://www.youtube.com/api/stats/atr?el=adunit&cpn="+a+"&host_cpn="+h);
assert.equal(pair(e),true);
assert.equal(e.cpn,a);assert.equal(e.host,h);
assert.equal(pair(classify("https://www.youtube.com/api/stats/playback?el=adunit&cpn="+a)),false);
assert.equal(classify("https://www.youtube.com/ptracking?pltype=adhost&cpn="+a).ad,true);
assert.equal(classify("https://www.youtube.com/api/stats/watchtime?el=detailpage&cpn="+h).ad,false);
assert.equal(classify("https://rr1.googlevideo.com/videoplayback?cpn="+a).media,true);
assert.equal(classify("https://example.com/videoplayback?cpn="+a),null);
assert.equal(classify("https://www.youtube.com/youtubei/v1/player"),null);
assert.equal(pair(classify("https://www.youtube.com/atr?el=adunit&cpn="+a+"&host_cpn="+a)),false);
const rule=mediaRule(100,42,a),regex=new RegExp(rule.condition.regexFilter);
assert.equal(regex.test("?cpn="+a+"&x=1"),true);
assert.equal(regex.test("?cpn="+h),false);
assert.equal(regex.test("?cpn="+a+"x"),false);
assert.deepEqual(rule.condition.tabIds,[42]);
assert.throws(()=>mediaRule(100,42,"foo.*"));
assert.equal(Object.keys(defaults).filter(k=>defaults[k]).length,2);
assert.equal(trackingRules.length,4);
console.log("17 assertions OK");
const first={},second={};let retry=Lab.nextSkip({},first,100);assert.equal(retry.action,'click');retry=Lab.nextSkip(retry,first,500);assert.equal(retry.action,null);retry=Lab.nextSkip(retry,first,1100);assert.equal(retry.action,'sequence');for(let i=2;i<8;i++)retry=Lab.nextSkip(retry,first,100+i*1000);assert.equal(retry.attempts,8);assert.equal(Lab.nextSkip(retry,first,10000).action,null);assert.equal(Lab.nextSkip(retry,second,10001).action,'click');assert.equal(Lab.nextSkip(retry,null,10002).attempts,0);console.log('Retry tests OK');

let nativeCalls=0;const nativeMock={classList:{contains:x=>x==='ad-showing'},skipAd(){nativeCalls++;}};assert.equal(Lab.nativeSkipPlayer(nativeMock),'called');assert.equal(nativeCalls,1);assert.equal(Lab.nativeSkipPlayer(null),'no-player');assert.equal(Lab.nativeSkipPlayer({classList:{contains:()=>false}}),'not-ad');assert.equal(Lab.nativeSkipPlayer({classList:nativeMock.classList}),'unavailable');assert.equal(Lab.nativeSkipPlayer({...nativeMock,skipAd(){throw Error();}}),'exception');console.log('Native guards OK');

const previousAd={ad:true,src:'blob:a',duration:15,time:14,seeking:false};assert.equal(Lab.newAdMedia(previousAd,{...previousAd,time:0}),true);assert.equal(Lab.newAdMedia(previousAd,{...previousAd,duration:20}),true);assert.equal(Lab.newAdMedia(previousAd,{...previousAd,src:'blob:b'}),true);assert.equal(Lab.newAdMedia(previousAd,{...previousAd,ad:false,time:0}),false);assert.equal(Lab.newAdMedia(previousAd,{...previousAd,time:0,seeking:true}),false);assert.equal(Lab.newAdMedia(previousAd,{...previousAd,time:14.2}),false);console.log('Ad transition checks OK');
