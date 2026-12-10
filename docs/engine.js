/* Deterministic numerical helpers shared by the 24-node demonstration. */
(function(root){'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
 function random(seed){let n=seed>>>0;const next=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};return next;}
 root.DTB={clamp,wrap,random};
})(typeof window!=='undefined'?window:globalThis);
