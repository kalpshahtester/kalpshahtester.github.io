import fs from "node:fs";
const pages=["index.html","projects/saucedemo.html","projects/makemytrip.html"];
const links=new Set(pages.flatMap(p=>[...fs.readFileSync(p,"utf8").matchAll(/href="(https:\/\/github\.com\/[^"]+)"/g)].map(m=>m[1])));
let broken=0, unknown=0;
for (const url of links) {
  try {
    const res=await fetch(url,{method:"HEAD",redirect:"follow",signal:AbortSignal.timeout(15000),headers:{"User-Agent":"Kalp-portfolio-link-audit"}});
    if([404,410].includes(res.status)){broken++; console.error("Broken:",res.status,url);}
    else if(!res.ok){unknown++;console.warn("Unverified:",res.status,url);}
    else console.log("Accessible:",res.status,url);
  } catch(e){unknown++;console.warn("Unverified:",url,e.message);}
}
console.log(`GitHub link check: ${links.size} checked, ${broken} broken, ${unknown} unverified. External services can restrict automated checks.`);
if(broken)process.exitCode=1;
