import {galleries, directories} from "./policy.mjs";

export function options(args) {
  const result={surfaces:[...galleries,...directories], widths:[393,1440], json:false};
  const seen=new Set();
  for(const arg of args){
    const name=arg.split("=")[0];
    if(seen.has(name)) throw new Error("Duplicate option");
    seen.add(name);
    if(arg==="--json") result.json=true;
    else if(name==="--surface" && result.surfaces.includes(arg.slice(10))) result.surfaces=[arg.slice(10)];
    else if(/^--width=(393|1440)$/.test(arg)) result.widths=[Number(arg.slice(8))];
    else throw new Error("Unrecognized option");
  }
  return result;
}
