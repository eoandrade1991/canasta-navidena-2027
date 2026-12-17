import { Suspense } from "react";
import UnsubscribeClient from "@/components/marketing/UnsubscribeClient";

export const dynamic = "force-dynamic";

export default function UnsubscribePage() {
  return (
    <Suspense>
      <UnsubscribeClient />
    </Suspense>
  );
}
