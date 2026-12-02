import type { Metadata } from "next";
import "./product.css";

export const metadata: Metadata = {
  title: "XURVYNA White-Label OTT Software",
  description: "A configurable web and Android OTT software product by ZXH OFFICIAL, offered under a non-exclusive software licence.",
  alternates: { canonical: "/product" },
};

const features = [
  { number: "01", title: "Movies & Series", text: "Catalog discovery, title details, search, seasons and episode navigation through configurable metadata and playback services.", status: "Core module" },
  { number: "02", title: "Live TV", text: "HLS playback workflow for buyer-provided, authorized channel sources. Channel availability depends on the buyer's providers.", status: "Provider-configured" },
  { number: "03", title: "Multi-server Playback", text: "Multiple playback adapters are present. Each external provider must be independently tested and may change its service at any time.", status: "External services" },
  { number: "04", title: "Android Application", text: "A separately bundled React Native application with a GitHub Actions release APK build workflow.", status: "Build workflow" },
  { number: "05", title: "Native Downloads", text: "Background transfer queue with progress, pause, resume, retry and saved-file management for valid direct HTTPS media URLs.", status: "Source-dependent" },
  { number: "06", title: "Short Drama", text: "ShortMax discovery, search, details and episode listing through a server-side APIShort proxy. Playback is only available if the provider returns a media URL.", status: "API key required" },
];

export default function ProductPage() {
  return (
    <main className="xp-page">
      <nav className="xp-nav">
        <a className="xp-brand" href="/"><span className="xp-mark">X</span><span>XURVYNA <small>BY ZXH OFFICIAL</small></span></a>
        <div className="xp-nav-links"><a href="#features">Features</a><a href="#delivery">Handover</a><a href="#licence">Licence</a></div>
        <a className="xp-nav-cta" href="https://zxh-official-movies-hub.vercel.app/" target="_blank" rel="noreferrer">Live demo ↗</a>
      </nav>

      <section className="xp-hero">
        <div className="xp-orb xp-orb-one"/><div className="xp-orb xp-orb-two"/>
        <div className="xp-eyebrow"><span/> WHITE-LABEL OTT SOFTWARE · WEB + ANDROID</div>
        <h1>Your OTT.<br/><em>Your brand.</em><br/>Your platform.</h1>
        <p className="xp-lead">XURVYNA is a configurable OTT software foundation for teams that want to deploy their own branded movies, series and live-TV experience.</p>
        <div className="xp-actions"><a className="xp-primary" href="https://zxh-official-movies-hub.vercel.app/" target="_blank" rel="noreferrer">Explore live demo <span>↗</span></a><a className="xp-secondary" href="#delivery">Explore the software package</a></div>
        <div className="xp-proof-row"><span>WEB APPLICATION</span><i/><span>NATIVE ANDROID SOURCE</span><i/><span>NON-EXCLUSIVE LICENCE</span></div>
      </section>

      <section className="xp-metrics" aria-label="Product scope">
        <div><strong>Web</strong><span>Next.js application</span></div>
        <div><strong>Android</strong><span>React Native app</span></div>
        <div><strong>API-ready</strong><span>Buyer-owned credentials</span></div>
        <div><strong>One-time</strong><span>Source and setup handover</span></div>
      </section>

      <section className="xp-section" id="features">
        <div className="xp-section-heading"><div><span className="xp-eyebrow">PRODUCT CAPABILITIES</span><h2>One platform.<br/><em>Multiple experiences.</em></h2></div><p>The product is designed as a reusable software foundation. Integrations that depend on external providers remain configurable and subject to independent verification.</p></div>
        <div className="xp-feature-grid">{features.map(feature=><article className="xp-feature" key={feature.number}><div className="xp-feature-top"><span>{feature.number}</span><small>{feature.status}</small></div><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>

      <section className="xp-delivery" id="delivery">
        <div><span className="xp-eyebrow">WHAT THE BUYER RECEIVES</span><h2>A clean handover.<br/><em>No operating burden.</em></h2><p>Each licensed buyer receives the agreed software package and setup documentation. The default sale includes one-time handover only.</p></div>
        <div className="xp-delivery-list"><div><b>01</b><span><strong>Web source code</strong><small>Next.js application and server routes</small></span><i>Included</i></div><div><b>02</b><span><strong>Android source</strong><small>React Native project and APK workflow</small></span><i>Included</i></div><div><b>03</b><span><strong>Deployment guide</strong><small>Environment setup and Vercel instructions</small></span><i>Included</i></div><div><b>04</b><span><strong>Technical documentation</strong><small>Provider matrix and acceptance checklist</small></span><i>Included</i></div><div><b>05</b><span><strong>One-time handover</strong><small>Source access and setup walkthrough document</small></span><i>Included</i></div></div>
      </section>

      <section className="xp-licence" id="licence"><span className="xp-eyebrow">COMMERCIAL MODEL</span><h2>One codebase.<br/><em>Multiple licences.</em></h2><div className="xp-licence-grid"><article><span>LICENCE TYPE</span><strong>Non-exclusive</strong><p>ZXH OFFICIAL retains ownership of the underlying software and may license it to multiple buyers.</p></article><article><span>AFTER-SALE</span><strong>One-time handover</strong><p>No ongoing maintenance, hosting, provider management or updates are included unless separately agreed.</p></article><article><span>BUYER CONTROL</span><strong>Bring your own stack</strong><p>Buyers configure their own hosting, API keys, content permissions and third-party provider accounts.</p></article></div></section>

      <section className="xp-boundaries"><span className="xp-eyebrow">TRANSPARENT PRODUCT SCOPE</span><h2>Software is included.<br/><em>Business guarantees are not.</em></h2><div className="xp-boundary-grid"><p>No guaranteed revenue, users, subscribers or commercial performance.</p><p>No guarantee of third-party streaming uptime, source availability or successful downloads.</p><p>Buyers are responsible for content rights, API subscriptions, hosting and compliance with provider terms.</p><p>Only features that pass the release acceptance checklist should be represented as verified.</p><p>Branding and white-label changes are source-level customizations; a no-code CMS/admin dashboard is not included unless separately built and agreed.</p></div></section>

      <footer className="xp-footer"><div className="xp-brand"><span className="xp-mark">X</span><span>XURVYNA <small>ZXH OFFICIAL</small></span></div><p>Created by <strong>ZULQARNAIN X HAIDER</strong><br/>Premium white-label OTT software.</p><a href="/">Open XURVYNA application ↗</a></footer>
    </main>
  );
}
