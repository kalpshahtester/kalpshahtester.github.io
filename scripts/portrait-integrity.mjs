import assert from "node:assert/strict";

// Detect incomplete files even when their format signatures look valid.
export function pngDimensions(bytes) {
  assert.deepEqual([...bytes.subarray(0,8)], [137,80,78,71,13,10,26,10], "Invalid PNG signature");
  assert.ok(bytes.length >= 45 && bytes.toString("ascii",12,16)==="IHDR", "PNG header is missing");
  const width=bytes.readUInt32BE(16), height=bytes.readUInt32BE(20);
  assert.ok(width>0 && height>0, "Invalid PNG dimensions");
  let offset=8, hasData=false;
  while(offset+12<=bytes.length){
    const length=bytes.readUInt32BE(offset), type=bytes.toString("ascii",offset+4,offset+8);
    const end=offset+12+length;
    assert.ok(end<=bytes.length, "PNG is truncated within "+type);
    if(type==="IDAT") hasData=true;
    if(type==="IEND"){
      assert.ok(length===0 && hasData && end===bytes.length, "PNG is incomplete or has trailing data");
      return {width,height};
    }
    offset=end;
  }
  throw new Error("PNG is incomplete: IEND missing");
}
export function assertCompleteWebP(bytes) {
  assert.ok(bytes.length>=20 && bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP", "Invalid WebP signature");
  assert.equal(bytes.readUInt32LE(4)+8, bytes.length, "WebP is truncated or has trailing data");
}
