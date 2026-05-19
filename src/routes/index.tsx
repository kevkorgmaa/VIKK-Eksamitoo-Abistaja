import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "VIKK Eksamitöö Abirakendus" },
      {
        name: "description",
        content:
          "Eksamiks valmistumise abirakendus IT-süsteemide nooremspetsialistile, koos AI-õpiabistajaga.",
      },
    ],
  }),
});

function Index() {
  return (
    <iframe
      src="/eksamitoo.html"
      title="VIKK Eksamitöö Abirakendus"
      style={{ border: 0, width: "100vw", height: "100vh", display: "block" }}
    />
  );
}
