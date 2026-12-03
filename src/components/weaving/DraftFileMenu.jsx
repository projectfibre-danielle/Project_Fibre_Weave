import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { FileText, Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { draftFromText } from '@/lib/draftFile';
import { draftToWif } from '@/lib/wif';

export default function DraftFileMenu({ draft, title, notes, onImport }) {
  const inputRef = useRef(null);

  const handleExport = async () => {
    try {
      const wif = draftToWif(draft, title, notes);
      const safeName = (title || 'draft').trim().replace(/[^\w-]+/g, '_') || 'draft';
      const filename = `${safeName}.wif`;
      const blob = new Blob([wif], { type: 'text/plain;charset=utf-8' });
      const file = new File([blob], filename, { type: 'text/plain' });

      // iPads have no download folder — hand the file to the share sheet instead
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          toast.success('WIF file saved');
          return;
        } catch {
          // cancelled or unavailable — fall back to a normal download
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('WIF file saved');
    } catch {
      toast.error('Could not export .wif file.');
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = draftFromText(await file.text(), file.name);
      onImport(parsed);
      toast.success('Draft file opened! ✨');
    } catch (err) {
      toast.error('Could not read that file.');
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".wif,.json,text/plain,application/json"
        className="hidden"
        onChange={handleFile}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
            <FileText className="w-3.5 h-3.5" /> File
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" /> Save as .wif
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => inputRef.current?.click()} className="gap-2">
            <Upload className="w-4 h-4" /> Open .wif file
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
