import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FolderOpen } from 'lucide-react';
import ProfileMenu from '@/components/account/ProfileMenu';

export default function DraftMissing() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'prerender-status-code');
    meta.setAttribute('content', '404');
    document.head.appendChild(meta);
    return () => document.head.removeChild(meta);
  }, []);

  return (
    <div className="relative flex-1 bg-background p-3 md:p-6">
      <div className="mx-auto mb-4 flex max-w-5xl justify-end">
        <ProfileMenu />
      </div>
      <div className="manila-folder mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <FolderOpen className="mx-auto mb-3 h-6 w-6 text-primary/50" />
        <h1 className="font-heading text-xl font-bold text-foreground">Draft not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">This draft is no longer in your library.</p>
        <Button asChild size="sm" className="mt-4 rounded-full">
          <Link to="/library">Back to library</Link>
        </Button>
      </div>
    </div>
  );
}
