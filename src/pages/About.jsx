import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import ProfileMenu from '@/components/account/ProfileMenu';

// Clean section structure so copy updates are easy to adjust anytime.
const ABOUT_PARAGRAPHS = [
  'Welcome to Project Fibre: Weave. My name is Danielle, and I started Project Fibre: Weave as a weaver looking for drafting tools that were affordable yet robust. I wanted a quick, efficient draft editor that could also help weavers plan their projects and support them while winding on their warping boards or mills, dressing the loom, and actively weaving.',
  'Because of that, Project Fibre: Weave does more than import, export, and edit WIF files for multishaft weaving drafts. It also helps calculate the yardage, threading repeats, and treadling repeats needed for a project, and includes a reed sleying plan to make figuring out a pattern much easier when your EPI doesn’t match your reed’s DPI.',
  'The Warping Companion helps keep track of warp color orders as you wind your warp and guides you through complex threading sequences at the loom. The Weaving Companion makes it easy to mark where you left off and see what comes next. Finally, a Completed Project Card lets you look back at your project’s actual measurements before and after wet finishing, helping you track your real shrinkage and take-up over time.',
  'Whether you’re building quick drafts with straight draw or point draw tools, or relying on the warping and weaving companions, Project Fibre: Weave is built to support everyone from brand-new weavers to seasoned pros. I hope you enjoy this little project.',
];

export default function About() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex-1 bg-background p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
          >
            <Link to={isAuthenticated ? '/library' : '/'}>
              <ArrowLeft className="h-3.5 w-3.5" />
              {isAuthenticated ? 'Back to library' : 'Back to home'}
            </Link>
          </Button>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="font-heading text-sm text-foreground hover:text-primary transition-colors"
            >
              Project Fibre: Weave
            </Link>
            <ProfileMenu />
          </div>
        </div>

        <article className="manila-folder rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6 md:p-8">
          <header className="space-y-2 border-b border-border/70 pb-4">
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-primary">
              Made by a weaver, for weavers
            </p>
            <h1 className="font-heading text-2xl md:text-3xl text-foreground">
              About Project Fibre: Weave
            </h1>
          </header>

          <div className="space-y-4 font-body text-sm leading-relaxed text-muted-foreground">
            {ABOUT_PARAGRAPHS.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            <p className="pt-1 font-medium text-foreground">Happy Weaving, Weavers!</p>
            <div className="space-y-0.5">
              <p>Sincerely,</p>
              <p className="font-heading text-base font-semibold text-foreground">Danielle</p>
              <p className="text-xs text-muted-foreground">Founder of Project Fibre</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-5">
            <Button asChild size="sm" className="rounded-full gap-1.5">
              <Link to={isAuthenticated ? '/editor' : '/login'} state={isAuthenticated ? { newDraft: true } : undefined}>
                {isAuthenticated ? 'Start a New Draft' : 'Sign in to Start Weaving'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
            >
              <a href="https://ko-fi.com/projectfibre" target="_blank" rel="noopener noreferrer">
                <Heart className="h-3.5 w-3.5" /> Giving Fibre
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <a href="https://projectfibre.com" target="_blank" rel="noopener noreferrer">
                Project Fibre Overview
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <a href="https://blog.projectfibre.com" target="_blank" rel="noopener noreferrer">
                Blog
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <Link to="/contact">Contact</Link>
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
