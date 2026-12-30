// Text logo: NLC / GLR / bar / RESOURCES. Sizes: sm (player, admin), md (header), lg (welcome gate).
const sizes = {
  sm: { nlc: "text-[26px]", glr: "text-[14px] tracking-[6px] pl-[6px]", bar: "w-[78px] h-[2px] my-[4px]", res: "text-[7px] tracking-[3.2px] pl-[3.2px]" },
  md: { nlc: "text-[38px]", glr: "text-[20px] tracking-[8px] pl-[8px]", bar: "w-[112px] h-[2px] mt-[7px] mb-[6px]", res: "text-[10px] tracking-[4.5px] pl-[4.5px]" },
  lg: { nlc: "text-[96px] tracking-[8px] pl-[8px]", glr: "text-[46px] tracking-[20px] pl-[20px] mt-1", bar: "w-[260px] h-[3px] mt-4 mb-3", res: "text-[20px] tracking-[10.5px] pl-[10.5px]" },
} as const;

export function Logo({ size = "md" }: { size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span className="flex flex-col items-center text-off" aria-label="NLC GLR Resources">
      <span aria-hidden className={`font-display font-bold leading-[0.9] tracking-[3px] ${s.nlc}`}>NLC</span>
      <span aria-hidden className={`font-display leading-none text-teal ${s.glr}`}>GLR</span>
      <span aria-hidden className={`block bg-off ${s.bar}`} />
      <span aria-hidden className={`font-semibold ${s.res}`}>RESOURCES</span>
    </span>
  );
}
