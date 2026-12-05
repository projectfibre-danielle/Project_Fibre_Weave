import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import TangledSquirrel404 from '@/components/weaving/TangledSquirrel404';

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.replace(/^\/+/, '');

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-background">
      <div className="manila-folder max-w-lg w-full rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-sm space-y-5">
        <TangledSquirrel404 />

        <div className="space-y-1.5">
          <p className="font-body text-xs font-semibold uppercase tracking-widest text-primary tabular-nums">
            Error 404 · Project Fibre: Weave
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
            Page Not Found
          </h1>
          <p className="font-body text-sm text-muted-foreground leading-relaxed">
            {pageName ? (
              <>
                Looks like <span className="font-medium text-foreground">&quot;{pageName}&quot;</span> got
                tangled in the yarn basket and wandered off the loom.
              </>
            ) : (
              'Looks like this thread got tangled in the yarn basket and wandered off the loom.'
            )}
          </p>
        </div>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="rounded-full gap-1.5 px-6">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" /> Back to main workspace
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
