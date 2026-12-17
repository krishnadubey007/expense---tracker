import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

export type InfoPageType = 'privacy' | 'terms' | 'about' | 'contact';

interface InfoPagesProps {
  page: InfoPageType;
  onBack: () => void;
}

export function InfoPages({ page, onBack }: InfoPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <section className="max-w-[860px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#161E2E] hover:bg-[#1E293B] border border-white/10 text-sm font-medium text-slate-200 transition-colors cursor-pointer mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to PlayGrid Arcade</span>
      </button>

      <div className="bg-[#131926] border border-white/8 rounded-2xl p-6 sm:p-10 space-y-6 text-slate-300 text-sm sm:text-base leading-relaxed">
        {page === 'privacy' && (
          <>
            <header className="border-b border-white/8 pb-4">
              <p className="text-xs font-medium text-amber-400 mb-1">Legal & Compliance</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Privacy Policy
              </h1>
              <p className="text-xs text-slate-400 mt-1">Last updated: December 2026</p>
            </header>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                1. Local Storage & Game Scores
              </h2>
              <p>
                PlayGrid Arcade does not require account registration or subscriptions. High scores, play counts, and sound preferences are stored locally in your browser via localStorage and never leave your device.
              </p>

              <h2 className="font-display text-lg font-semibold text-white">
                2. Google AdSense & Advertising Cookies
              </h2>
              <p>
                We use Google AdSense and third-party advertising partners to display ads that keep all browser games completely free. Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to this website or other websites.
              </p>
              <p>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to PlayGrid Arcade and other sites on the Internet. Users may opt out of personalized advertising by visiting{' '}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 underline hover:text-amber-300"
                >
                  Google Ads Settings
                </a>{' '}
                or{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 underline hover:text-amber-300"
                >
                  aboutads.info
                </a>
                .
              </p>

              <h2 className="font-display text-lg font-semibold text-white">
                3. Contact Regarding Privacy
              </h2>
              <p>
                If you have any questions about this Privacy Policy or data handling, please reach out through our Contact page.
              </p>
            </div>
          </>
        )}

        {page === 'terms' && (
          <>
            <header className="border-b border-white/8 pb-4">
              <p className="text-xs font-medium text-amber-400 mb-1">Legal & Compliance</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Terms of Service
              </h1>
              <p className="text-xs text-slate-400 mt-1">Last updated: December 2026</p>
            </header>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                1. Free-to-Play Access
              </h2>
              <p>
                All games hosted on PlayGrid Arcade are provided free of charge for personal, non-commercial entertainment. Access is supported by pre-roll and display advertisements.
              </p>

              <h2 className="font-display text-lg font-semibold text-white">
                2. Fair Use & Availability
              </h2>
              <p>
                Users agree not to tamper with ad delivery scripts, scrape automated game assets, or disrupt portal availability. We may update, add, or modify titles at any time to improve performance and gameplay quality.
              </p>

              <h2 className="font-display text-lg font-semibold text-white">
                3. Disclaimer
              </h2>
              <p>
                Games are provided &quot;as is&quot; without warranties of any kind. Local browser scores may reset if you clear site data or switch devices.
              </p>
            </div>
          </>
        )}

        {page === 'about' && (
          <>
            <header className="border-b border-white/8 pb-4">
              <p className="text-xs font-medium text-amber-400 mb-1">PlayGrid Arcade</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                About PlayGrid Arcade
              </h1>
            </header>

            <div className="space-y-4">
              <p>
                PlayGrid Arcade is an independent browser gaming portal built for instant, lightweight entertainment on desktop and mobile devices—with zero paywalls, zero downloads, and zero account friction.
              </p>
              <p>
                Our library spans fast-paced 3-lane endless runners like Temple Dash, classic arcade challenges like Brick Breaker Pro and Space Invader Strike, and timeless logic puzzles like 2048 Classic and Memory Flip Match.
              </p>
              <p>
                Short pre-roll sponsor clips and non-intrusive display banners allow every title to stay 100% free for players worldwide.
              </p>
            </div>
          </>
        )}

        {page === 'contact' && (
          <>
            <header className="border-b border-white/8 pb-4">
              <p className="text-xs font-medium text-amber-400 mb-1">Support & Partnerships</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Contact Us
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Questions about games, bug reports, or advertising inquiries? Send us a message below.
              </p>
            </header>

            {submitted ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-5 flex items-start gap-3 text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Message Received</p>
                  <p className="text-sm text-slate-300 mt-1">
                    Thank you for contacting PlayGrid Arcade. Our team reviews inquiries within 1–2 business days.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Verma"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D131F] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D131F] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D131F] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );
}
