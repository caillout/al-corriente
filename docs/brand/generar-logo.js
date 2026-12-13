const sharp = require('sharp');
const fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const W='stroke="#fff" fill="none" stroke-linecap="round" stroke-linejoin="round"';
// glyph: "a" whose right stem + tail form a checkmark; centered on 256,256
const glyph=(s=1.04,color='#fff')=>`<g transform="translate(256 256) scale(${s}) translate(-274 -285)"><circle cx="214" cy="290" r="84" stroke-width="56" stroke="${color}" fill="none"/><path d="M306 196 V372 L418 252" stroke-width="56" stroke="${color}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const defs=`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12b76a"/><stop offset="1" stop-color="#05603a"/></linearGradient><radialGradient id="h" cx="0.25" cy="0.15" r="0.85"><stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
const icon=(rx=114,s=1.04)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}<rect width="512" height="512" rx="${rx}" fill="url(#g)"/><rect width="512" height="512" rx="${rx}" fill="url(#h)"/>${glyph(s)}</svg>`;
// favicon: bolder glyph, less padding for 16px legibility
const fav=icon(112,1.16);
const png=(svg,n)=>sharp(Buffer.from(svg),{density:300}).resize(n,n).png().toBuffer();
function ico(bufs){const n=bufs.length;const head=Buffer.alloc(6+16*n);head.writeUInt16LE(0,0);head.writeUInt16LE(1,2);head.writeUInt16LE(n,4);let off=6+16*n;const sizes=[16,32,48];
 bufs.forEach((b,i)=>{const e=6+16*i;const sz=sizes[i];head.writeUInt8(sz%256,e);head.writeUInt8(sz%256,e+1);head.writeUInt8(0,e+2);head.writeUInt8(0,e+3);head.writeUInt16LE(1,e+4);head.writeUInt16LE(32,e+6);head.writeUInt32LE(b.length,e+8);head.writeUInt32LE(off,e+12);off+=b.length;});
 return Buffer.concat([head,...bufs]);}
(async()=>{
 const out=path.join(ROOT,'public/brand');fs.mkdirSync(out,{recursive:true});
 // app router conventions
 fs.writeFileSync(path.join(ROOT,'src/app/favicon.ico'),ico([await png(fav,16),await png(fav,32),await png(fav,48)]));
 fs.writeFileSync(path.join(ROOT,'src/app/icon.svg'),fav);
 // apple: full-bleed square (iOS rounds it)
 fs.writeFileSync(path.join(ROOT,'src/app/apple-icon.png'),await png(icon(0,1.0),180));
 // PWA / brand assets
 for (const n of [192,512,1024]) fs.writeFileSync(path.join(out,`alcorriente-icon-${n}.png`),await png(icon(),n));
 fs.writeFileSync(path.join(out,'alcorriente-icon.svg'),icon());
 fs.writeFileSync(path.join(out,'alcorriente-icon-maskable-512.png'),await png(icon(0,0.8),512));
 // mono glyph for UI
 fs.writeFileSync(path.join(out,'alcorriente-mark-mono.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${glyph(1.2,'currentColor')}</svg>`);
 // wordmark lockup (transparent bg)
 const lock=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2050 512"><g transform="translate(40 56) scale(0.78125)">${defs}<rect width="512" height="512" rx="114" fill="url(#g)"/><rect width="512" height="512" rx="114" fill="url(#h)"/>${glyph()}</g><text x="500" y="345" font-family="Segoe UI" font-weight="700" font-size="250" letter-spacing="-6" fill="#053321">Al Corriente</text></svg>`;
 fs.writeFileSync(path.join(out,'alcorriente-logo.svg'),lock);
 await sharp(Buffer.from(lock),{density:200}).resize(2050,512).png().toFile(path.join(out,'alcorriente-logo.png'));
 // Open Graph 1200x630
 const og=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">${defs}<rect width="1200" height="630" fill="#f6fef9"/><circle cx="1130" cy="40" r="260" fill="#d1fadf" opacity="0.7"/><circle cx="1040" cy="640" r="180" fill="#a6f4c5" opacity="0.45"/>
 <g transform="translate(80 110) scale(0.5)"><rect width="512" height="512" rx="114" fill="url(#g)"/><rect width="512" height="512" rx="114" fill="url(#h)"/>${glyph()}</g>
 <text x="370" y="262" font-family="Segoe UI" font-weight="700" font-size="128" letter-spacing="-4" fill="#053321">Al Corriente</text>
 <text x="84" y="440" font-family="Segoe UI" font-weight="600" font-size="52" fill="#05603a">Tus abonos se cobran solos por CoDi.</text>
 <text x="84" y="510" font-family="Segoe UI" font-size="34" fill="#344054">El negocio y su cliente ven la misma cuenta. Sin intereses.</text></svg>`;
 await sharp(Buffer.from(og)).resize(1200,630).png().toFile(path.join(ROOT,'src/app/opengraph-image.png'));
 // preview sheet
 const p=(f,n)=>sharp(f).resize(n,n).png().toBuffer();
 await sharp({create:{width:1240,height:1180,channels:4,background:'#ffffff'}}).composite([
  {input:path.join(ROOT,'src/app/opengraph-image.png'),left:20,top:20},
  {input:await png(icon(),256),left:20,top:680},
  {input:await sharp(await png(fav,16)).resize(96,96,{kernel:'nearest'}).toBuffer(),left:300,top:680},
  {input:await png(fav,16),left:420,top:720},{input:await png(fav,32),left:460,top:712},
  {input:await sharp(path.join(out,'alcorriente-logo.png')).resize(700).toBuffer(),left:520,top:690},
  {input:path.join(ROOT,'src/app/apple-icon.png'),left:300,top:800},
 ]).png().toFile(path.join(__dirname,'preview.png'));
})();
