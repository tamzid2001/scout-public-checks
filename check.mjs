import {chromium} from "playwright-core";
import {allowed, galleries, origin, viewport} from "./policy.mjs";
import {options} from "./cli.mjs";

const help = [
  "npm run check -- [--surface=images|videos|devices|agents/infrastructure]",
  "                 [--width=393|1440] [--json]",
  "Runs in temporary logged-out Chrome contexts. No website credentials required.",
].join("\n");

function requireTrue(value) {
  if (!value) throw new Error("Check failed");
}

async function inspect(browser, surface, width) {
  const start=performance.now();
  const context=await browser.newContext({...viewport(width),acceptDownloads:false,permissions:[]});
  const result={surface,width,passed:false,step:"network"};
  let navigations=0;
  let writes=0;
  try {
    const target=origin+"/studio/"+surface;
    context.setDefaultTimeout(10000);
    await context.routeWebSocket("**/*", ws=>ws.close());
    await context.route("**/*", async route=>{
      const req=route.request();
      const resource=req.resourceType();
      if(resource==="document") navigations++;
      if(req.method()!=="GET") writes++;
      if(!allowed(req.url(),req.method(),resource) ||
          (resource==="document" && (req.url()!==target || navigations!==1))) {
        await route.abort();
        return;
      }
      try {
        const response=await route.fetch({maxRedirects:0,timeout:15000});
        const status=response.status();
        if(status>=300 && status<400) {
          await route.abort();
          return;
        }
        const headers=response.headers();
        delete headers["set-cookie"];
        await route.fulfill({status,headers,body:await response.body()});
      } catch {
        await route.abort().catch(()=>{});
      }
    });
    result.step="open";
    const page=await context.newPage();
    const response=await page.goto(target,{waitUntil:"domcontentloaded",timeout:28000});
    result.status=response?.status();
    requireTrue(result.status===200 && page.url()===target);

    if(galleries.includes(surface)) {
      const video=surface==="videos";
      const title=video?"Blue hour":"Coast road";
      const kind=video?"Video":"Image";
      const prompt=page.getByRole("textbox",{name:kind+" prompt",exact:true});
      result.step="gallery";
      const first=page.getByRole("button",{name:"Preview "+title,exact:true});
      await first.waitFor();
      await prompt.waitFor();
      requireTrue(await prompt.isEditable() && (await prompt.inputValue())==="");
      const previews=page.getByRole("button",{name:/^Preview /});
      result.examples=await previews.count();
      requireTrue(result.examples>1);

      result.step="open example";
      await first.click();
      const review=page.getByRole("dialog",{name:title,exact:true});
      await review.waitFor();
      if(video) {
        result.step="play example";
        const player=review.locator("video");
        await player.waitFor();
        requireTrue(await player.evaluate(el=>el.controls && el.paused));
        await player.focus();
        await player.press("Space");
        await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(
          el=>el.ended && el.videoWidth>0 && el.duration>0 && el.duration<30));
      } else {
        result.step="load artwork";
        const art=review.locator("img").first();
        await art.waitFor();
        await art.evaluate(el=>el.decode());
        requireTrue(await art.evaluate(el=>el.naturalWidth>0 && el.naturalHeight>0));
      }
      result.step="stage draft";
      await review.getByRole("button",{name:"Use prompt",exact:true}).click();
      result.step="return to gallery";
      await review.waitFor({state:"hidden"});
      result.step="read draft";
      await page.waitForFunction(field=>field?.value?.trim().length>10, await prompt.elementHandle());
      result.step="clear draft";
      await prompt.fill("");
      requireTrue((await prompt.inputValue())==="");
    } else if(surface==="devices") {
      result.step="device settings";
      await page.getByRole("heading",{name:"This browser",exact:true}).waitFor();
      for(const [name,path] of [[/Microphone/,"device"],[/Files and images/,"storage"]]){
        const link=page.getByRole("link",{name});
        await link.waitFor();
        requireTrue(await link.getAttribute("href")==="/studio/settings/"+path);
      }
    } else {
      result.step="directory without API access";
      const search=page.getByRole("searchbox",{name:"Search providers",exact:true});
      await search.waitFor();
      requireTrue(await search.isEditable());
      await page.getByRole("button",{name:"Retry search",exact:true}).waitFor();
    }
    result.step="layout";
    requireTrue(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    requireTrue(page.url()===target && context.pages().length===1);
    result.passed=true;
    result.step="complete";
  } catch {
    // Never print response bodies, draft content, cookies, page text or browser traces.
    result.passed=false;
  } finally {
    await context.close();
  }
  result.blockedNonGets=writes;
  result.ms=Math.round(performance.now()-start);
  return result;
}

async function main(){
  const args=process.argv.slice(2);
  if(args.length===1 && args[0]==="--help"){console.log(help);return;}
  const {surfaces,widths,json}=options(args);
  const results=[];
  const browser=await chromium.launch({channel:"chrome",headless:true,chromiumSandbox:true});
  try {
    for(const width of widths) for(const name of surfaces){
      const row=await inspect(browser,name,width);
      results.push(row);
      if(!json) console.log(row.passed?"PASS":"FAIL",name,width+"px",row.status??"-",row.step,row.ms+"ms");
    }
  } finally {
    await browser.close();
  }
  const passed=results.filter(row=>row.passed).length;
  if(json) console.log(JSON.stringify({passed,results},null,2));
  else console.log(passed+" of "+results.length+" checks passed.");
  if(passed!==results.length) process.exitCode=1;
}

main().catch(()=>{
  console.error("Unable to run. Check options, Node.js 24, installed dependencies and Google Chrome.");
  process.exitCode=2;
});
