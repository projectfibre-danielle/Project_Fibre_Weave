import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { FileText, Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { draftFromText } from '@/lib/draftFile';
import { draftToWif } from '@/lib/wif';

export default function DraftFileMenu({
  draft,
  title,
  notes,
  author = '',
  projectNotes = null,
  sinkingShaft = false,
  countermarch = false,
  multipleTreadles = false,
  onImport,
  onOpenFile,
}) {
  const inputRef = useRef(null);

  const handleExport = ({ asLiftplan = false } = {}) => {
    try {
      const wif = draftToWif(draft, title, notes, {
        author,
        projectNotes,
        sinkingShaft,
        countermarch,
        multipleTreadles,
        asLiftplan,
        doubleWidth: Boolean(projectNotes?.double_width),
        foldSide: projectNotes?.fold_side === 'right' ? 'right' : 'left',
      });
      const safeName = (title || 'draft').trim().replace(/[^\w-]+/g, '_') || 'draft';
      const filename = asLiftplan ? `${safeName}_liftplan.wif` : `${safeName}.wif`;

      // Use application/octet-stream + anchor download so iOS/iPadOS Safari saves
      // a single valid .wif file instead of creating a duplicate .txt document.
      const blob = new Blob([wif], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast.success(asLiftplan ? 'Liftplan WIF 1.1 saved' : 'WIF file saved');
    } catch {
      toast.error(asLiftplan ? 'Could not export liftplan .wif file.' : 'Could not export .wif file.');
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (onOpenFile) {
      onOpenFile(file);
      return;
    }
    try {
      const parsed = draftFromText(await file.text(), file.name);
      onImport(parsed);
      toast.success('Draft file opened! ✨');
    } catch {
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
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuItem onClick={() => handleExport({ asLiftplan: false })} className="gap-2">
            <Download className="w-4 h-4" /> Save as .wif
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleExport({ asLiftplan: true })} className="gap-2">
            <Download className="w-4 h-4" /> Save as Liftplan (.wif)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => inputRef.current?.click()} className="gap-2">
            <Upload className="w-4 h-4" /> Open .wif file
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
