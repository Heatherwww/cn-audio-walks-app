import Script from "next/script";

export default function Home() {
  return (
    <>
      <div id="app" className="app-shell" />
      <Script src="/app.js?v=20260825-full-library-audio" strategy="afterInteractive" />
      <Script id="cn-audio-walks-sw" strategy="afterInteractive">
        {`
          if ("serviceWorker" in navigator) {
            window.addEventListener("load", () => {
              navigator.serviceWorker.register("/service-worker.js").catch(() => {});
            });
          }
        `}
      </Script>
    </>
  );
}
