import cron from "node-cron";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const CRON_SECRET = process.env.CRON_SECRET || "";

async function triggerEndpoint(path: string, label: string) {
  const endpoint = `${APP_URL.replace(/\/$/, "")}${path}`;
  console.log(`[CRON:${label}] Ejecutando -> ${endpoint}`);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CRON_SECRET}`,
      },
    });
    const data = await res.json();
    console.log(`[CRON:${label}] Respuesta (${res.status}):`, data);
  } catch (error) {
    console.error(`[CRON:${label}] Error llamando al endpoint:`, error);
  }
}

console.log(
  "🎄 Worker de Cron Job iniciado (Canasta Navideña 2027 - America/Guayaquil):"
);
console.log("   • Revisión diaria de cuotas atrasadas: 08:00 AM todos los días");
console.log("   • Receta navideña mensual con Gemini IA: 09:00 AM el día 15 de cada mes");

// 1. Todos los días a las 08:00 AM hora de Ecuador — Revisión de cuotas atrasadas
cron.schedule(
  "0 8 * * *",
  () => {
    void triggerEndpoint("/api/cron/check-overdue", "ATRASOS");
  },
  {
    timezone: "America/Guayaquil",
  }
);

// 2. El día 15 de cada mes a las 09:00 AM hora de Ecuador — Receta navideña mensual con Gemini IA
cron.schedule(
  "0 9 15 * *",
  () => {
    void triggerEndpoint("/api/cron/monthly-recipe", "RECETA_MENSUAL");
  },
  {
    timezone: "America/Guayaquil",
  }
);
