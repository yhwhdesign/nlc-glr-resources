// Text logo: NLC / GLR / bar / RESOURCES. Sizes: sm (player, admin), md (header), lg (welcome gate).
//
// Spacing: every line is trimmed to its capital letters (text-box-trim), so `gap` is the real
// visible space between the letters and the bar. NLC→GLR, GLR→bar and bar→RESOURCES all use
// the same gap. (Browsers without text-box-trim, e.g. older Firefox, show slightly larger gaps.)
//
// Centering: letter-spacing adds space after the last letter too, so each line gets matching
// left padding (pl = tracking) to keep the letters truly centered.
const sizes = {
  sm: { gap: "gap-[5px]", nlc: "text-[26px] tracking-[2px] pl-[2px]", glr: "text-[14px] tracking-[6px] pl-[6px]", bar: "w-[78px] h-[2px]", res: "text-[7px] tracking-[3.2px] pl-[3.2px]" },
  md: { gap: "gap-[8px]", nlc: "text-[38px] tracking-[3px] pl-[3px]", glr: "text-[20px] tracking-[8px] pl-[8px]", bar: "w-[112px] h-[2px]", res: "text-[10px] tracking-[4.5px] pl-[4.5px]" },
  lg: { gap: "gap-[18px]", nlc: "text-[96px] tracking-[8px] pl-[8px]", glr: "text-[46px] tracking-[20px] pl-[20px]", bar: "w-[260px] h-[3px]", res: "text-[20px] tracking-[10.5px] pl-[10.5px]" },
} as const;

const trim = "leading-none [text-box:trim-both_cap_alphabetic]";

export function Logo({ size = "md" }: { size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span className={`flex flex-col items-center text-off ${s.gap}`} aria-label="NLC GLR Resources">
      <span aria-hidden className={`font-display font-bold ${trim} ${s.nlc}`}>NLC</span>
      <span aria-hidden className={`font-display text-teal ${trim} ${s.glr}`}>GLR</span>
      <span aria-hidden className={`block bg-off ${s.bar}`} />
      <span aria-hidden className={`font-semibold ${trim} ${s.res}`}>RESOURCES</span>
    </span>
  );
}
