import * as React from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  GitBranch,
  Users,
  CheckSquare,
  BarChart3,
  ShieldCheck,
  FileText,
  FolderKanban,
  AlertCircle,
  Lock,
  Menu,
  X,
} from "lucide-react"
import { Logo } from "@/components/common/Logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const CORE_CAPABILITIES = [
  {
    icon: FolderKanban,
    title: "Project Management",
    description:
      "Organize academic and software projects with clear milestones, technology stacks, deadlines, and dedicated workspaces per project.",
  },
  {
    icon: GitBranch,
    title: "GitHub Integration",
    description:
      "Connect public or private repositories via GitHub App authorization. Synchronize commits, pull requests, reviews, and issues idempotently.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description:
      "Create teams, share unique join codes, and enforce role-based access across Team Leaders, Members, and Faculty Reviewers.",
  },
  {
    icon: CheckSquare,
    title: "Task Management",
    description:
      "Track work across Kanban boards and list views with priorities, deadlines, comments, deliverable submissions, and full audit history.",
  },
  {
    icon: BarChart3,
    title: "Collaboration Insights",
    description:
      "Combine repository activity with internal task completion to view workload distribution, participation trends, and weekly activity.",
  },
  {
    icon: FileText,
    title: "Evidence-Based Reports",
    description:
      "Generate structured PDF project reports summarizing repository activity, task progress, workload balance, and model limitations.",
  },
]

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Sign in & form your team",
    description:
      "Authenticate with GitHub OAuth, complete your academic or team profile, and create a team or join with an invitation code.",
  },
  {
    step: "02",
    title: "Connect your repository & tasks",
    description:
      "Create a project workspace, submit your GitHub repository URL for verification, and manage internal deliverables and tasks.",
  },
  {
    step: "03",
    title: "Review collaboration patterns",
    description:
      "CollabTrace processes recorded repository and task activity, surfaces unusual patterns with supporting evidence, and exports reports.",
  },
]

const USE_CASES = [
  {
    title: "Student Project Teams",
    description:
      "Keep capstone and semester coursework organized in one place with clear task ownership, deliverable links, and shared visibility.",
  },
  {
    title: "Team Leaders",
    description:
      "Monitor upcoming deadlines, verify repository synchronization, balance task assignments, and address bottlenecks early.",
  },
  {
    title: "Faculty & Coordinators",
    description:
      "Review authorized project reports and evidence-based collaboration summaries without relying solely on raw commit counts.",
  },
  {
    title: "Software Engineering Teams",
    description:
      "Connect GitHub workflows with internal task tracking to understand peer-review participation and delivery consistency.",
  },
]

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  return (
    <div className="min-h-dvh bg-page text-neutral-900">
      {/* 1. Navigation bar & 2. Logo */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-page/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link to="/login">Sign In</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/login">
                Get Started
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </Button>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile landing navigation"
            className="flex flex-col gap-1 border-t border-neutral-100 bg-white px-4 py-3 text-sm text-neutral-700 md:hidden"
          >
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-2 py-2 hover:bg-neutral-50"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-2 py-2 hover:bg-neutral-50"
            >
              How It Works
            </a>
            <a
              href="#privacy"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-2 py-2 hover:bg-neutral-50"
            >
              Privacy
            </a>
            <a
              href="#use-cases"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-2 py-2 hover:bg-neutral-50"
            >
              Use Cases
            </a>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-2 py-2 font-medium text-neutral-900 hover:bg-neutral-50 sm:hidden"
            >
              Sign In
            </Link>
          </nav>
        )}
      </header>

      <main>
        {/* 3. Product introduction, 4. Main headline, 5. Short description, 6 & 7 CTAs */}
        <section className="px-3 py-3 sm:px-6 sm:py-6">
          <div className="hero-frame relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#EE9A48_0%,#E8872F_55%,#B8692A_100%)] p-4 text-white shadow-[0_18px_50px_rgba(115,59,18,0.12)] sm:p-7 lg:p-10">
            <span aria-hidden="true" className="pointer-events-none absolute -top-5 left-5 select-none whitespace-nowrap font-display text-[clamp(5rem,15vw,14rem)] leading-none tracking-[-0.06em] text-white/[0.12]">
              COLLABTRACE
            </span>
            <p className="absolute right-8 top-7 hidden font-mono text-[11px] uppercase tracking-[0.14em] text-white/60 lg:block">
              &lt;section&gt;
            </p>
            <div className="relative grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10">
              <div className="min-w-0 py-5 sm:px-3 sm:py-10 lg:py-12">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-white/80">
                  &lt;h1&gt;
                </p>
                <Badge variant="outline" className="mb-5 max-w-full whitespace-normal border-white/35 bg-white/15 text-left text-[9px] leading-relaxed text-white sm:text-xs">
                  Team Collaboration & Project Intelligence Platform
                </Badge>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-white/85">
                  TEAM COLLABORATION &amp; PROJECT INTELLIGENCE
                </p>
                <h1 className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
                  Understand Teamwork. Detect Patterns. Improve Collaboration.
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                  CollabTrace helps student teams, team leaders, and faculty organize collaborative projects, connect GitHub repositories, manage internal tasks, and review recorded collaboration patterns with transparent, evidence-based insights.
                </p>
                <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  <Button size="lg" className="w-full sm:w-auto" asChild>
                    <Link to="/login">
                      Get Started
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <a
                    href="#preview"
                    className="inline-flex min-h-10 items-center text-sm font-medium text-white underline decoration-white/70 underline-offset-4 transition-colors hover:decoration-white focus-visible:outline-white"
                  >
                    Explore Platform
                  </a>
                </div>
                <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-white/60">
                  &lt;/h1&gt;
                </p>
              </div>

              <aside className="min-w-0 rounded-[28px] bg-surface p-4 text-neutral-900 shadow-[0_12px_36px_rgba(70,34,8,0.12)] sm:p-6">
                <nav aria-label="Landing navigation" className="flex flex-wrap gap-x-4 gap-y-2 border-b border-neutral-200 pb-4 text-xs font-medium text-neutral-600 sm:gap-x-5">
                  <a href="#features" className="transition-colors hover:text-brand-deep">Features</a>
                  <a href="#how-it-works" className="transition-colors hover:text-brand-deep">How It Works</a>
                  <a href="#privacy" className="transition-colors hover:text-brand-deep">Privacy</a>
                  <a href="#use-cases" className="transition-colors hover:text-brand-deep">Use Cases</a>
                </nav>
                <p className="mt-4 text-sm leading-relaxed text-neutral-600">
                  A clear view of team progress, project work, and collaboration evidence—built for thoughtful human review.
                </p>
                <div id="preview" className="mt-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    <span>CollabTrace Workspace — Interface Preview</span>
                    <span>Sample Layout</span>
                  </div>
                  <div className="rounded-2xl border border-neutral-200 bg-surface-muted p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">Project Workspace</p>
                        <h2 className="mt-1 text-base font-semibold">Smart Attendance Telemetry</h2>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-emerald-700">Synced</span>
                    </div>
                    <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-neutral-600">
                      <span>Repository · Synced (main)</span>
                      <span className="font-medium text-neutral-900">14 / 20 Completed</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                      <div className="h-full w-2/3 rounded-full bg-brand" />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600">
                      <span>Task Progress</span>
                      <span className="font-medium text-neutral-900">Kanban & Deliverables</span>
                    </div>
                    <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">Task Tracking</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant="info">Gateway retry queue · In Progress</Badge>
                      <Badge variant="warning">Faculty export docs · Review</Badge>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand-deep">Collaboration Review</p>
                      <Badge variant="outline">Human Review Required</Badge>
                    </div>
                    <h2 className="mt-2 text-sm font-semibold">Evidence-Based Findings</h2>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                      Unusual activity patterns are paired with timestamps, historical baselines, and model limitations—never automated judgments.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
            <p aria-hidden="true" className="absolute bottom-5 right-7 hidden font-mono text-[11px] uppercase tracking-[0.14em] text-white/60 lg:block">
              &lt;/section&gt;
            </p>
          </div>
        </section>

        {/* 9, 11, 12, 13, 14, 15 Feature explanation & core modules */}
        <section id="features" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
                Built for structured teamwork, not vanity metrics
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Every module works together—from team formation and GitHub synchronization to internal task deliverables and transparent collaboration analysis.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_CAPABILITIES.map((cap) => {
                const Icon = cap.icon
                return (
                  <Card key={cap.title} className="bg-white">
                    <CardHeader>
                      <div className="mb-2 flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-700">
                        <Icon className="size-4" />
                      </div>
                      <CardTitle className="text-base">{cap.title}</CardTitle>
                      <CardDescription className="text-xs leading-relaxed text-neutral-600">
                        {cap.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* 10. How It Works */}
        <section id="how-it-works" className="border-y border-neutral-200 bg-neutral-50/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
                How CollabTrace works
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                A straightforward workflow from GitHub sign-in to actionable project reports.
              </p>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-neutral-200 bg-white p-6"
                >
                  <span className="text-xs font-semibold tracking-wider text-neutral-400">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-neutral-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 16. Privacy and Transparency section */}
        <section id="privacy" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <Badge variant="outline" className="mb-3">
                  Privacy & Responsible Analytics
                </Badge>
                <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
                  Transparent by design. Never a black-box verdict.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                  CollabTrace separates GitHub login authentication from repository authorization, uses HttpOnly cookie sessions, and never equates commit counts with work quality.
                </p>
                <div className="mt-6 space-y-3 text-sm text-neutral-700">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-neutral-900" />
                    <span>
                      <strong>Minimum OAuth scopes:</strong> Login requests only basic identity and email; private repository access uses explicit GitHub App installation.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-neutral-900" />
                    <span>
                      <strong>Neutral anomaly reporting:</strong> Machine learning flags unusual patterns with supporting observations and model limitations—never accusations.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 size-4 shrink-0 text-neutral-900" />
                    <span>
                      <strong>Member right of context:</strong> Every team member can inspect findings on their own recorded activity and add context for reviewers.
                    </span>
                  </div>
                </div>
              </div>

              <Card className="bg-neutral-50/70">
                <CardHeader>
                  <CardTitle className="text-base">What CollabTrace does—and does not do</CardTitle>
                  <CardDescription>
                    Clear boundaries for academic and engineering integrity.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-neutral-700">
                  <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
                    <p className="font-semibold text-neutral-900">Recorded activity ≠ contribution quality</p>
                    <p className="mt-1 text-neutral-600">
                      Design discussions, pair programming, and offline research matter. CollabTrace avoids misleading commit leaderboards.
                    </p>
                  </div>
                  <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
                    <p className="font-semibold text-neutral-900">Insufficient-data awareness</p>
                    <p className="mt-1 text-neutral-600">
                      When a project has too little history, the platform reports insufficient data instead of fabricating certainty.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* 17. Use Cases */}
        <section id="use-cases" className="border-t border-neutral-200 bg-neutral-50/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
                Designed for every role in a project
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                Role-based views keep teams focused on what they need to coordinate and review.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {USE_CASES.map((uc) => (
                <Card key={uc.title} className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-sm">{uc.title}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed text-neutral-600">
                      {uc.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 18. Footer */}
      <footer className="border-t border-neutral-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <Logo size="sm" />
            <p className="mt-2 text-xs text-neutral-500">
              Understand Teamwork. Detect Patterns. Improve Collaboration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-500">
            <a href="#features" className="hover:text-neutral-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-neutral-900">
              How It Works
            </a>
            <a href="#privacy" className="hover:text-neutral-900">
              Privacy & Transparency
            </a>
            <Link to="/login" className="font-medium text-neutral-900 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
