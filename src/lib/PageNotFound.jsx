import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.replace(/^\/+/, '');

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-background">
      <div className="manila-folder max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-5">
        <div className="space-y-2">
          <p className="font-body text-xs font-semibold uppercase tracking-widest text-primary">
            Project Fibre: Weave
          </p>
          <h1 className="font-heading text-6xl font-bold tabular-nums text-foreground/25">404</h1>
        </div>

        <div className="space-y-2">
          <h2 className="font-heading text-xl font-bold text-foreground">
            Page not found
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {pageName
              ? <>The page <span className="font-medium text-foreground">&quot;{pageName}&quot;</span> could not be found.</>
              : 'That page could not be found.'}
          </p>
        </div>

        <div className="pt-2">
          <Button asChild variant="outline" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
