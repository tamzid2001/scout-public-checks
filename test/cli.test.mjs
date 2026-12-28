import {test} from "node:test";
import assert from "node:assert/strict";
import {options} from "../cli.mjs";

test("the CLI cannot be pointed at other hosts or arbitrary paths", () => {
  const settings=options(["--width=393","--surface=images","--json"]);
  assert.deepEqual(settings,{surfaces:["images"],widths:[393],json:true});
  assert.equal(options([]).surfaces.length,4);
  for(const arg of ["--surface=images/test","--surface=/","--width=1","--surface","--surface=images?user=1","--origin=https://example.com"]){
    assert.throws(()=>options([arg]));
  }
  assert.throws(()=>options(["--surface=images","--surface=images"]));
});
