"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { FolderOpen, Trash2, Wand2, FileText, Image as ImageIcon, BadgeCheck, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader, Skeleton } from "@/components/ui/misc";
import { deleteProject, listProjects, type SavedProject } from "@/lib/library";
import { timeAgo } from "@/lib/utils";

export default function LibraryPage() {
  const [items, setItems] = useState<SavedProject[]>();
  const [q, setQ] = useState("");

  useEffect(() => {
    listProjects().then(setItems).catch(() => setItems([]));
  }, []);

  const remove = async (id: string) => {
    await deleteProject(id);
    setItems((all) => all?.filter((p) => p.id !== id));
    toast("Project deleted");
  };

  const shown = items?.filter((p) => p.topic.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Library" description="Every project you've forged, saved on this device.">
        <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3">
          <Search className="h-4 w-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter projects…" className="w-44 bg-transparent text-sm outline-none placeholder:text-muted" />
        </div>
      </PageHeader>

      {!items && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}</div>}

      {items && items.length === 0 && (
        <Card className="grid place-items-center px-6 py-20 text-center">
          <FolderOpen className="mb-4 h-10 w-10 text-muted" />
          <h2 className="font-display text-xl font-semibold">No projects yet</h2>
          <p className="mt-1 text-sm text-muted">Projects are saved here automatically as you forge.</p>
          <Link href="/dashboard" className="mt-6"><Button><Wand2 /> Find a trend</Button></Link>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown?.map((p, i) => {
          const cover = p.thumbnail || p.variations[0];
          const texts = p.texts.filter((t) => t.text).length;
          return (
            <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="group flex h-full flex-col overflow-hidden">
                <Link href={`/studio?project=${p.id}`} className="relative block aspect-video overflow-hidden bg-violet-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {cover && <img src={cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  {p.paid && <Badge tone="success" className="absolute right-3 top-3 bg-bg/80"><BadgeCheck className="h-3 w-3" /> Exported</Badge>}
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <Link href={`/studio?project=${p.id}`} className="line-clamp-2 font-medium hover:text-violet">{p.topic}</Link>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> {texts} texts</span>
                    <span className="flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> {(p.thumbnail ? 1 : 0) + p.variations.length} images</span>
                    <span>{p.tone}</span>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-xs text-muted">Edited {timeAgo(p.updatedAt)} ago</span>
                    <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(p.id)}><Trash2 /></Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
