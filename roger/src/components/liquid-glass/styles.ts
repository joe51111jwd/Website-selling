import { useInsertionEffect } from "react";

/** All kit CSS. Injected once at runtime so no CSS import is needed (works in Vite, Next.js app and pages router). */
export const LIQUID_GLASS_CSS = `
:where(.lg){position:relative;isolation:isolate;border-radius:var(--lg-radius,24px);background:var(--lg-tint,rgba(255,255,255,.08));
-webkit-backdrop-filter:var(--lg-backdrop);backdrop-filter:var(--lg-backdrop);
box-shadow:inset 0 1px 1px rgba(255,255,255,.5),inset 0 -1px 1px rgba(255,255,255,.1),inset 0 0 0 .5px rgba(255,255,255,.2),inset 0 0 24px rgba(255,255,255,.06),var(--lg-drop,0 12px 32px -10px rgba(12,18,40,.35),0 2px 6px rgba(12,18,40,.08));
transform:translateZ(0);}
.lg:where([data-shadow="false"]){--lg-drop:0 0 0 transparent}
.lg__defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}
.lg__rim,.lg__shine{position:absolute;inset:0;border-radius:inherit;pointer-events:none}
.lg__rim{z-index:2;padding:1px;
background:linear-gradient(var(--lg-rim-angle,135deg),rgba(255,255,255,.9),rgba(255,255,255,.25) 22%,rgba(255,255,255,0) 45%,rgba(255,255,255,0) 60%,rgba(255,255,255,.22) 82%,rgba(255,255,255,.7));
-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);
opacity:var(--lg-rim-o,.9)}
.lg__rim::after{content:"";position:absolute;inset:-1px;border-radius:inherit;
box-shadow:inset 3px 0 6px -4px rgba(255,110,170,var(--lg-chroma,.45)),inset -3px 0 6px -4px rgba(80,170,255,var(--lg-chroma,.45)),inset 0 3px 6px -5px rgba(255,236,170,calc(var(--lg-chroma,.45) * .8)),inset 0 -3px 6px -5px rgba(120,255,220,calc(var(--lg-chroma,.45) * .6))}
.lg__shine{z-index:1;opacity:var(--lg-shine-o,.2);transition:opacity .4s ease;mix-blend-mode:soft-light;
background:radial-gradient(var(--lg-shine-size,160px) circle at var(--lg-mx,30%) var(--lg-my,-30%),rgba(255,255,255,.9),rgba(255,255,255,0) 70%)}
.lg[data-hover="true"]{--lg-shine-o:.85}
.lg__content{position:relative;z-index:3;border-radius:inherit;display:inherit;flex-direction:inherit;flex-wrap:inherit;align-items:inherit;justify-content:inherit;gap:inherit;width:100%;height:100%;box-sizing:border-box}
.lg-btn{appearance:none;border:0;margin:0;font:inherit;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;
padding:0 20px;height:44px;font-size:15px;font-weight:550;letter-spacing:-.01em;transition:transform .45s cubic-bezier(.3,1.6,.5,1),filter .2s;-webkit-tap-highlight-color:transparent}
.lg-btn:active{transform:scale(.94)}
.lg-btn[data-size="sm"]{height:34px;padding:0 14px;font-size:13px}
.lg-btn[data-size="lg"]{height:54px;padding:0 28px;font-size:17px}
.lg-btn[data-icon="true"]{padding:0;width:44px}
.lg-btn:focus-visible,.lg-tab:focus-visible,.lg-menu__item:focus-visible,.lg-toggle:focus-visible{outline:2px solid rgba(255,255,255,.9);outline-offset:3px}
.lg-btn:disabled{opacity:.45;cursor:default}
.lg-tabbar{display:inline-flex;padding:5px;gap:2px}
.lg-tab{appearance:none;background:none;border:0;font:inherit;color:inherit;cursor:pointer;position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
min-width:72px;height:54px;padding:0 14px;border-radius:999px;font-size:11.5px;font-weight:600;opacity:.72;transition:opacity .25s,transform .4s cubic-bezier(.3,1.6,.5,1)}
.lg-tab[data-compact="true"]{height:38px;flex-direction:row;font-size:14px;gap:6px}
.lg-tab[aria-selected="true"]{opacity:1}
.lg-tab:active{transform:scale(.92)}
.lg-tab__ind{position:absolute;top:5px;z-index:1;pointer-events:none}
.lg-nav{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 18px}
.lg-menu{position:relative;display:inline-block}
.lg-menu__panel{position:absolute;top:calc(100% + 10px);min-width:220px;padding:6px;z-index:50;transform-origin:top var(--lg-menu-origin,left);
transition:transform .5s cubic-bezier(.3,1.5,.5,1),opacity .2s ease,filter .3s ease}
.lg-menu__panel[data-align="right"]{right:0;--lg-menu-origin:right}
.lg-menu__panel[data-state="closed"]{transform:scale(.6) translateY(-12px);opacity:0;filter:blur(6px);pointer-events:none}
.lg-menu__item{appearance:none;border:0;background:none;font:inherit;color:inherit;width:100%;display:flex;align-items:center;gap:10px;text-align:left;
padding:10px 12px;border-radius:14px;font-size:14.5px;cursor:pointer;transition:background .15s}
.lg-menu__item:hover,.lg-menu__item:focus-visible{background:rgba(255,255,255,.22)}
.lg-menu__item[data-destructive="true"]{color:#ff5a5f}
.lg-menu__sep{height:1px;margin:5px 10px;background:currentColor;opacity:.14}
.lg-menu__icon{width:18px;display:inline-flex;justify-content:center;opacity:.85}
.lg-toggle{appearance:none;border:0;padding:0;background:none;cursor:pointer;position:relative;display:inline-block;width:64px;height:30px;-webkit-tap-highlight-color:transparent}
.lg-toggle__track{position:absolute;inset:0;transition:background .3s ease}
.lg-toggle__knob{position:absolute;top:2px;left:2px;height:26px;width:38px;transition:transform .5s cubic-bezier(.3,1.5,.5,1),width .35s cubic-bezier(.3,1.5,.5,1)}
.lg-toggle[aria-checked="true"] .lg-toggle__knob{transform:translateX(22px)}
.lg-toggle[data-pressed="true"] .lg-toggle__knob{transform:scale(1.35)}
.lg-toggle[aria-checked="true"][data-pressed="true"] .lg-toggle__knob{transform:translateX(22px) scale(1.35)}
.lg-toggle:disabled{opacity:.45;cursor:default}
.lg-morph{cursor:pointer;display:flex;align-items:center;justify-content:center}
@media (prefers-reduced-motion:reduce){
.lg-btn,.lg-tab,.lg-menu__panel,.lg-toggle__knob,.lg-toggle__track,.lg__shine,.lg-tab__ind{transition:none!important}
}
`;

let injected = false;
const useIso = typeof window !== "undefined" ? useInsertionEffect : () => {};

export function useLiquidGlassStyles(): void {
  useIso(() => {
    if (injected || typeof document === "undefined") return;
    if (document.getElementById("liquid-glass-kit-css")) {
      injected = true;
      return;
    }
    const el = document.createElement("style");
    el.id = "liquid-glass-kit-css";
    el.textContent = LIQUID_GLASS_CSS;
    document.head.appendChild(el);
    injected = true;
  }, []);
}
