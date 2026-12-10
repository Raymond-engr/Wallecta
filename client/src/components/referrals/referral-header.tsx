/** Figma 76:1796 to 76:1798. Holds the page's only h1. */
export function ReferralHeader() {
  return (
    <header className="pt-[5px]">
      <p className="text-xs font-semibold leading-[18px] text-navy">Referrals</p>
      <h1 className="mt-[5px] text-4xl font-semibold leading-9 text-navy">Refer &amp; Earn</h1>
      <p className="mt-[3px] max-w-[560px] text-base leading-[normal] text-navy/60">
        Invite your friends and family to Wallecta. Get rewarded for every successful referral. The more you refer, the
        more you earn!
      </p>
    </header>
  );
}
