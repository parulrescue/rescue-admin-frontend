import { CheckCircle2, PawPrint } from "lucide-react";

/**
 * Split-screen layout for sign-in / sign-up / password pages.
 * Left: brand panel (desktop only). Right: the form.
 *
 *   <AuthLayout logo={Logo} brandName="Animal Rescue" title="Welcome back" subtitle="Sign in to continue"
 *               footer={<>No account? <Link…>Sign up</Link></>}>
 *     <form>…</form>
 *   </AuthLayout>
 */
export default function AuthLayout({
  logo: Logo,
  brandName,
  headline = "Every rescue, tracked from the first call to a safe arrival.",
  highlights = [],
  title,
  subtitle,
  children,
  footer,
}) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Brand panel */}
      <aside className="relative hidden w-[44%] max-w-xl overflow-hidden bg-[#0f1e3d] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(96,165,250,0.25),transparent_45%),radial-gradient(circle_at_80%_90%,rgba(59,130,246,0.2),transparent_40%)]" />
        <PawPrint className="pointer-events-none absolute -bottom-10 -right-10 h-72 w-72 rotate-12 text-white/[0.04]" />
        <div className="relative flex items-center gap-3">
          <Logo className="h-12 w-12 rounded-xl ring-2 ring-white/20" />
          <span className="text-lg font-bold text-white">{brandName}</span>
        </div>
        <div className="relative">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">{headline}</h2>
          {highlights.length > 0 && (
            <ul className="mt-8 space-y-3.5">
              {highlights.map((h) => (
                <li key={h} className="flex items-start gap-3 text-[15px] text-brand-100">
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-brand-300" />
                  {h}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="relative text-sm text-brand-200/70">© {new Date().getFullYear()} {brandName}</p>
      </aside>

      {/* Form */}
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:bg-white">
        <div className="w-full max-w-[26rem]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo className="h-11 w-11 rounded-xl shadow-sm ring-1 ring-slate-200" />
            <span className="text-lg font-bold text-slate-900">{brandName}</span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 lg:border-0 lg:p-0 lg:shadow-none">
            {(title || subtitle) && (
              <div className="mb-6">
                {title && <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>}
                {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
              </div>
            )}
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
