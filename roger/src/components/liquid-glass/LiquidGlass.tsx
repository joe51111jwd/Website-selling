"use client";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { displacementMap } from "./displacement";
import { useLiquidGlassStyles } from "./styles";
import { useRefractionSupport } from "./support";

const useIsoLayout = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface LiquidGlassProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  children?: ReactNode;
  /** Element to render, e.g. "button", "nav", "section". Default "div". */
  as?: ElementType;
  /** Corner radius in px, or "pill" for fully round ends. Default 24. */
  radius?: number | "pill";
  /** Refraction strength. 0 is flat frosted glass, 1 is iOS like, 1.5 is dramatic. Default 1. */
  intensity?: number;
  /** Width of the bending rim in px. Default: 30% of the short side, 10 to 40px. */
  bezel?: number;
  /** Blur in px applied before bending. Keep low (0 to 4) for clear glass. Default 1.5. */
  blur?: number;
  /** Backdrop saturation multiplier. Default 1.5. */
  saturation?: number;
  /** Red/blue split at the rim, 0 to 1. Default 0.35. */
  aberration?: number;
  /** Slight lens zoom over the whole surface, 0 to 1. Default 0.05. */
  magnify?: number;
  /** Fill color layered over the glass. Default rgba(255,255,255,0.08). */
  tint?: string;
  /** Strength of the colored edge tint, 0 to 1. Default 0.45. */
  chroma?: number;
  /** Outer drop shadow. Default true. */
  shadow?: boolean;
  /** Specular highlight follows the pointer. Default true. */
  interactive?: boolean;
  /** "auto" refracts where supported (Chromium), "off" forces the fallback. Default "auto". */
  refraction?: "auto" | "on" | "off";
  /** Displacement map resolution, map px per CSS px. Lower is faster. Default 1. */
  mapDensity?: number;
  /** Fallback blur in px for Safari and Firefox. Default 16. */
  fallbackBlur?: number;
  /** Passed through when `as="button"`. */
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Size = { w: number; h: number };

function setRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T) => {
    for (const r of refs) {
      if (typeof r === "function") r(node);
      else if (r && typeof r === "object") (r as React.MutableRefObject<T>).current = node;
    }
  };
}

/**
 * The base Liquid Glass surface. Bends the backdrop through an SVG
 * displacement filter (Chromium), with blur, saturation, a specular rim,
 * colored edge tint and a pointer reactive highlight. Other browsers get
 * a frosted fallback with the same rim and highlight.
 */
export const LiquidGlass = forwardRef<HTMLElement, LiquidGlassProps>(function LiquidGlass(
  {
    children,
    as,
    radius = 24,
    intensity = 1,
    bezel,
    blur = 1.5,
    saturation = 1.5,
    aberration = 0.25,
    magnify = 0.05,
    tint = "rgba(255,255,255,0.08)",
    chroma = 0.45,
    shadow = true,
    interactive = true,
    refraction = "auto",
    mapDensity = 1,
    fallbackBlur = 16,
    className,
    style,
    onPointerMove,
    onPointerLeave,
    onPointerEnter,
    ...rest
  },
  ref,
) {
  useLiquidGlassStyles();
  const Tag = (as ?? "div") as ElementType;
  const local = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const supported = useRefractionSupport();
  const refract = refraction === "on" || (refraction === "auto" && supported);
  const rawId = useId();
  const filterId = "lg-" + rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  useIsoLayout(() => {
    const el = local.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const r = radius === "pill" ? Math.min(size.w, size.h) / 2 : Math.min(radius, Math.min(size.w, size.h) / 2 || radius);
  const bz = bezel ?? Math.max(10, Math.min(40, Math.min(size.w, size.h) * 0.3));

  const map = useMemo(() => {
    if (!refract || size.w < 2 || size.h < 2 || intensity <= 0) return "";
    return displacementMap({ width: size.w, height: size.h, radius: r, bezel: bz, magnify, density: mapDensity });
  }, [refract, size.w, size.h, r, bz, magnify, mapDensity, intensity]);

  const scale = Math.max(0, intensity) * bz * 0.9;
  const ab = Math.max(0, Math.min(1, aberration)) * 0.08;
  const useFilter = refract && !!map;

  const backdrop = useFilter
    ? `url(#${filterId})`
    : `blur(${fallbackBlur}px) saturate(${saturation}) brightness(1.05)`;

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      onPointerMove?.(e);
      if (!interactive) return;
      const el = local.current;
      if (!el) return;
      const b = el.getBoundingClientRect();
      el.style.setProperty("--lg-mx", `${e.clientX - b.left}px`);
      el.style.setProperty("--lg-my", `${e.clientY - b.top}px`);
      const ang = Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2));
      el.style.setProperty("--lg-rim-angle", `${(ang * 180) / Math.PI + 270}deg`);
    },
    [interactive, onPointerMove],
  );

  const vars = {
    "--lg-radius": `${radius === "pill" ? 9999 : radius}px`,
    "--lg-tint": tint,
    "--lg-backdrop": backdrop,
    "--lg-chroma": String(chroma),
    ...style,
  } as CSSProperties;

  return (
    <Tag
      ref={setRefs(ref, local)}
      className={"lg" + (className ? " " + className : "")}
      data-shadow={shadow ? "true" : "false"}
      data-refract={useFilter ? "true" : "false"}
      style={vars}
      onPointerMove={handleMove}
      onPointerEnter={(e: React.PointerEvent<HTMLElement>) => {
        onPointerEnter?.(e);
        if (interactive && local.current) local.current.dataset.hover = "true";
      }}
      onPointerLeave={(e: React.PointerEvent<HTMLElement>) => {
        onPointerLeave?.(e);
        if (interactive && local.current) local.current.dataset.hover = "false";
      }}
      {...rest}
    >
      {useFilter && (
        <svg className="lg__defs" aria-hidden="true" focusable="false">
          <defs>
            <filter
              id={filterId}
              x="0"
              y="0"
              width={size.w}
              height={size.h}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur in="SourceGraphic" stdDeviation={Math.max(0, blur)} edgeMode="duplicate" result="soft" />
              <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
              <feDisplacementMap in="soft" in2="map" scale={scale * (1 + ab)} xChannelSelector="R" yChannelSelector="G" result="dr" />
              <feDisplacementMap in="soft" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result="dg" />
              <feDisplacementMap in="soft" in2="map" scale={scale * (1 - ab)} xChannelSelector="R" yChannelSelector="G" result="db" />
              <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
              <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rgb" />
              <feColorMatrix in="rgb" type="saturate" values={String(saturation)} />
            </filter>
          </defs>
        </svg>
      )}
      <span className="lg__shine" aria-hidden="true" />
      <span className="lg__rim" aria-hidden="true" />
      <div className="lg__content">{children}</div>
    </Tag>
  );
});
