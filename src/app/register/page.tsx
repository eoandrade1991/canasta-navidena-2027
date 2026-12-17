import { getActiveCombos } from "@/lib/catalog";
import { getSystemSettings } from "@/lib/subscriptions";
import { getSiteConfig } from "@/lib/site-config";
import RegisterForm from "@/components/auth/RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ combo?: string; ref?: string }>;
}) {
  const params = await searchParams;
  const [combos, siteConfig] = await Promise.all([
    getActiveCombos(),
    getSiteConfig(),
  ]);

  let dueDayOfMonth = 10;
  try {
    const settings = await getSystemSettings();
    dueDayOfMonth = settings.dueDayOfMonth;
  } catch {
    dueDayOfMonth = 10;
  }

  return (
    <RegisterForm
      combos={combos}
      initialComboCode={params.combo}
      initialReferralCode={params.ref}
      dueDayOfMonth={dueDayOfMonth}
      siteConfig={siteConfig}
    />
  );
}
