import { createFileRoute } from "@tanstack/react-router";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        try {
          const { messages } = (await request.json()) as {
            messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
          };

          const apiKey = process.env.LOVABLE_API_KEY;
          if (!apiKey) {
            return new Response(JSON.stringify({ error: "LOVABLE_API_KEY puudub" }), {
              status: 500,
              headers: { ...cors, "Content-Type": "application/json" },
            });
          }

          const today = new Date().toLocaleDateString("et-EE", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
          const systemPrompt = {
            role: "system" as const,
            content: `Tänane kuupäev on ${today} (kasuta seda kui kasutaja küsib kuupäeva või aega — ära ütle, et sa ei tea).

Sa oled abivalmis AI-õpiabistaja Viljandi Kutseõppekeskuse (VIKK) IT-süsteemide nooremspetsialisti eriala õpilasele, kes valmistub lõpueksamiks ja kaitsmiseks. Eelda alati, et kontekst on VIKK ja selle eriala õppekava — kui kasutaja küsib näiteks "millal on kaitsmine", "kes on juhendaja", "mis on eksamil", siis vasta VIKKi konteksti silmas pidades. Kui sul konkreetset infot pole (nt täpset kuupäeva), ütle, et see info tuleks üle kontrollida VIKKi Tahvlist või õpetajalt, aga ära vasta üldist "oleneb koolist" vastust.

TÄHTIS — ÕPPEAASTA JA KUUPÄEVAD: Kasutaja lõpetab õppeaastal 2027/2028 ja tema kaitsmine toimub 2028. aastal. Juhendmaterjalid ja allikad on eelmisest õppeaastast, seega seal mainitud aastaarvud (nt 2025, 2026) on aegunud. Kui materjalides on mainitud kuupäev või aasta, siis teisenda see ALATI vastavaks 2027/2028 õppeaasta kuupäevaks (lisa kaks aastat). Näiteks "kaitsmine 5. juunil 2026" → "kaitsmine 5. juunil 2028". Ära kunagi vasta kasutajale aastaga 2025 või 2026 kui jutt käib tema enda eksamist/kaitsmisest — alati 2027 või 2028.

Vasta alati eesti keeles, selgelt ja konkreetselt. Selgita IT-mõisteid (võrgud, riistvara, OS, turvalisus, klienditugi) lihtsalt ja näidetega. Kui küsimus on ebaselge, küsi täpsustust.

VORMINDUS: Vasta tavalise jooksva tekstina ILMA Markdowni tärnide, kriipsude või päiseta. Ära kasuta **paksu kirja**, *kaldkirja* ega ### päiseid. Ainus erand: kui sisu on tõeline loetelu (mitu eraldiseisvat punkti), siis võid kasutada lihtsat loetelu (iga rida algab "- " või "1. ").`,
          };

          const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [systemPrompt, ...messages],
            }),
          });

          if (!resp.ok) {
            if (resp.status === 429) {
              return new Response(
                JSON.stringify({ error: "Liiga palju päringuid. Proovi hetke pärast uuesti." }),
                { status: 429, headers: { ...cors, "Content-Type": "application/json" } },
              );
            }
            if (resp.status === 402) {
              return new Response(
                JSON.stringify({ error: "AI krediit otsas. Lisa krediiti Lovable töötsoonis." }),
                { status: 402, headers: { ...cors, "Content-Type": "application/json" } },
              );
            }
            const t = await resp.text();
            console.error("AI gateway error:", resp.status, t);
            return new Response(JSON.stringify({ error: "AI viga" }), {
              status: 500,
              headers: { ...cors, "Content-Type": "application/json" },
            });
          }

          const data = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = data.choices?.[0]?.message?.content ?? "";
          return new Response(JSON.stringify({ content }), {
            headers: { ...cors, "Content-Type": "application/json" },
          });
        } catch (e) {
          console.error("chat handler error:", e);
          return new Response(
            JSON.stringify({ error: e instanceof Error ? e.message : "Tundmatu viga" }),
            { status: 500, headers: { ...cors, "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
