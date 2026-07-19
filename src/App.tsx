import { useEffect, useMemo, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Analytics } from "@vercel/analytics/react";
import type { RootState, AppDispatch } from "./store";
import {
  setSelectedTool,
  setSearchQuery,
  setActiveCategory,
  setIsDragging,
  addJobs,
  updateJobProgress,
  updateJobStatus,
  completeJob,
  removeJob,
  clearQueue,
  addHistory,
  clearHistory,
  type ToolJob,
  type HistoryRecord,
} from "./store";
import { convertFileClientSide } from "./utils/conversionEngine";
import { getFormatByExt, POPULAR_CONVERTERS } from "./utils/formats";
import { ConversionItem, FileCategory } from "./types";
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  FolderSync,
  Image as ImageIcon,
  Layers,
  Search,
  Table,
  Trash2,
  UploadCloud,
} from "lucide-react";

type Tool = (typeof POPULAR_CONVERTERS)[number];
type JobStatus = "queued" | "converting" | "done" | "error";

const CATEGORY_LABELS: Record<string, string> = {
  document: "Documents",
  image: "Images",
  spreadsheet: "Spreadsheets",
  data: "Data",
  text: "Text",
  archive: "Archives",
  audio_video: "Audio / Video",
  other: "Other",
};

function labelForExt(ext: string) {
  const format = getFormatByExt(ext);
  if (!format) return ext.toUpperCase();
  if (ext === "docx") return "Word";
  if (ext === "jpg" || ext === "jpeg") return "JPG";
  return format.name.replace(/ Document| Image| Spreadsheet| Data| Webpage| Vector/g, "");
}

function outputName(fileName: string, targetExt: string) {
  return `${fileName.replace(/\.[^/.]+$/, "")}.${targetExt}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

function acceptedExtensions(from: string) {
  if (from === "jpg") return ["jpg", "jpeg"];
  if (from === "yaml") return ["yaml", "yml"];
  return [from];
}

function fileExtension(fileName: string) {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

const DEFAULT_TOOL = POPULAR_CONVERTERS.find((tool) => tool.id === "docx-to-pdf") || POPULAR_CONVERTERS[0];

export default function App() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toolSlug } = useParams<{ toolSlug?: string }>();

  const {
    queue,
    history,
    selectedTool,
    searchQuery,
    activeCategory,
    isDragging,
  } = useSelector((state: RootState) => state.app);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const completedCount = useMemo(() => queue.filter((job) => job.status === "done").length, [queue]);
  const currentTool = selectedTool || DEFAULT_TOOL;
  const acceptList = acceptedExtensions(currentTool.from);

  // Determine current screen based on route
  const isHome = location.pathname === "/";
  const isTools = location.pathname === "/tools";
  const isHistory = location.pathname === "/history";
  const isTool = !!toolSlug;

  const categories = useMemo(() => {
    const filtered = POPULAR_CONVERTERS.filter((tool) => {
      const needle = searchQuery.trim().toLowerCase();
      if (!needle) return true;
      return [tool.title, tool.description, tool.from, tool.to, tool.category].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });

    const categoryFilter = activeCategory === "all" ? filtered : filtered.filter((t) => t.category === activeCategory);

    return categoryFilter.reduce<Record<string, Tool[]>>((groups, tool) => {
      const key = tool.category;
      groups[key] = groups[key] || [];
      groups[key].push(tool);
      return groups;
    }, {});
  }, [searchQuery, activeCategory]);

  // Sync tool from URL slug
  useEffect(() => {
    if (toolSlug) {
      const tool = POPULAR_CONVERTERS.find((t) => t.id === toolSlug);
      if (tool) {
        dispatch(setSelectedTool(tool));
      }
    }
  }, [toolSlug, dispatch]);

  const openTool = (tool: Tool) => {
    dispatch(setSelectedTool(tool));
    dispatch(clearQueue());
    navigate(`/tool/${tool.id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addFiles = (files: File[]) => {
    const valid = files.filter((file) => acceptList.includes(fileExtension(file.name)));
    const nextJobs: ToolJob[] = valid.map((file) => ({
      id: crypto.randomUUID(),
      file,
      status: "queued" as JobStatus,
      progress: 0,
    }));
    dispatch(addJobs(nextJobs));
  };

  const convertJob = async (id: string) => {
    const target = queue.find((job) => job.id === id);
    if (!target) return;

    dispatch(updateJobStatus({ id, status: "converting" }));
    dispatch(updateJobProgress({ id, progress: 7 }));

    const originalExt = fileExtension(target.file.name) || currentTool.from;
    const sourceFormat = getFormatByExt(originalExt);
    const conversionItem: ConversionItem = {
      id,
      file: target.file,
      name: target.file.name,
      originalSize: target.file.size,
      originalExt,
      originalCategory: (sourceFormat?.category || currentTool.category || "other") as FileCategory,
      targetExt: currentTool.to,
      status: "converting",
      progress: 7,
      options: {},
    };

    try {
      const result = await convertFileClientSide(conversionItem, (progress) => {
        dispatch(updateJobProgress({ id, progress }));
      });
      const outputUrl = URL.createObjectURL(result.blob);

      const record: HistoryRecord = {
        id,
        toolTitle: currentTool.title,
        fileName: target.file.name,
        outputName: outputName(target.file.name, currentTool.to),
        from: currentTool.from,
        to: currentTool.to,
        size: target.file.size,
        outputSize: result.blob.size,
        createdAt: Date.now(),
      };

      dispatch(
        completeJob({
          id,
          outputBlob: result.blob,
          outputUrl,
          outputSize: result.blob.size,
          outputText: result.text,
          outputDataUrl: result.dataUrl,
        }),
      );
      dispatch(addHistory(record));
    } catch (error) {
      dispatch(updateJobStatus({ id, status: "error", error: error instanceof Error ? error.message : "Failed" }));
    }
  };

  const convertAll = async () => {
    const pending = queue.filter((job) => job.status === "queued" || job.status === "error");
    for (const job of pending) {
      await convertJob(job.id);
    }
  };

  const downloadJob = (job: ToolJob) => {
    if (!job.outputUrl) return;
    const link = document.createElement("a");
    link.href = job.outputUrl;
    link.download = outputName(job.file.name, currentTool.to);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleRemoveJob = (id: string) => {
    dispatch(removeJob(id));
  };

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/tools", label: "Tools" },
    { path: "/history", label: "History" },
  ];

  return (
    <div className="min-h-screen bg-[#f8f8f7] text-[#05060a]">
      <Analytics />
      <Header navItems={navItems} currentPath={location.pathname} onNavigate={(path) => navigate(path)} />

      {/* Home Screen */}
      {isHome && (
        <HomeScreen onOpenTool={openTool} onNavigate={(path) => navigate(path)} />
      )}

      {/* Tools Screen */}
      {isTools && (
        <ToolsScreen
          categories={categories}
          searchQuery={searchQuery}
          activeCategory={activeCategory}
          onSearch={(q) => dispatch(setSearchQuery(q))}
          onCategoryChange={(c) => dispatch(setActiveCategory(c))}
          onOpenTool={openTool}
        />
      )}

      {/* Tool Screen */}
      {isTool && (
        <ToolScreen
          tool={currentTool}
          queue={queue}
          completedCount={completedCount}
          acceptList={acceptList}
          inputRef={inputRef}
          isDragging={isDragging}
          onSetDragging={(v) => dispatch(setIsDragging(v))}
          onAddFiles={addFiles}
          onConvertJob={convertJob}
          onConvertAll={convertAll}
          onDownloadJob={downloadJob}
          onRemoveJob={handleRemoveJob}
          onBack={() => navigate("/tools")}
        />
      )}

      {/* History Screen */}
      {isHistory && (
        <HistoryScreen
          history={history}
          onClear={() => dispatch(clearHistory())}
        />
      )}

      <Footer />
    </div>
  );
}

// Header Component
function Header({ navItems, currentPath, onNavigate }: { navItems: { path: string; label: string }[]; currentPath: string; onNavigate: (path: string) => void }) {
  return (
    <header className="border-b border-[#dfdfe2] bg-white">
      <div className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-6 sm:px-10 lg:px-16">
        <button onClick={() => onNavigate("/")} className="flex items-center gap-4 text-left">
          <span className="flex h-12 w-12 items-center justify-center bg-[#05060a] text-white">
            <FileText className="h-6 w-6" strokeWidth={2.35} />
          </span>
          <span>
            <span className="block font-display text-xl font-black leading-none tracking-[-0.04em]">
              FORMAT<span className="text-[#ef3b36]">/</span>FILES
            </span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.35em] text-[#73747e]">
              ALL FORMATS . V1
            </span>
          </span>
        </button>

        <nav className="flex items-center gap-6 font-display text-base font-bold">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className={`transition ${
                currentPath === item.path ? "bg-[#05060a] px-5 py-2.5 text-white" : "text-[#54545d] hover:text-[#05060a]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

// Home Screen
function HomeScreen({ onOpenTool, onNavigate }: { onOpenTool: (tool: Tool) => void; onNavigate: (path: string) => void }) {
  return (
    <main>
      <section className="grid-paper border-b border-[#dfe0e3]">
        <div className="mx-auto max-w-[1400px] px-6 py-20 sm:px-10 lg:px-16 lg:py-28">
          <div className="max-w-[900px]">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-[#73747e]">
              UNIVERSAL CONVERSION . LOCAL-FIRST . FORMAT ENGINE
            </p>
            <h1 className="mt-6 font-display text-4xl font-black leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
              Format every
              <br />
              <span className="text-[#ef3b36]">file</span>. Fast.
              <br />
              No nonsense.
            </h1>
            <p className="mt-10 max-w-[700px] font-display text-lg leading-[1.5] tracking-[-0.01em] text-[#555864]">
              Convert PDFs, Word docs, images, JSON, CSV, Markdown, and web files with a focused tool for every format pair.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <button
                onClick={() => onNavigate("/tools")}
                className="bg-[#05060a] px-7 py-4 font-display text-base font-bold text-white hover:bg-[#1a1b1f]"
              >
                Browse all tools
              </button>
              <button
                onClick={() => onOpenTool(DEFAULT_TOOL)}
                className="border-2 border-[#05060a] px-7 py-4 font-display text-base font-bold text-[#05060a] hover:bg-[#05060a] hover:text-white"
              >
                Start with DOCX to PDF
              </button>
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-6 font-mono text-xs uppercase tracking-[0.28em] text-[#686a73]">
              <span className="flex items-center gap-3">
                <span className="h-2 w-2 bg-[#ef3b36]" /> FORMAT-TRUE
              </span>
              <span className="text-[#a2a4ab]">-&gt;</span>
              <span className="flex items-center gap-3">
                <span className="h-2 w-2 bg-[#05060a]" /> BATCH READY
              </span>
              <span className="text-[#a2a4ab]">-&gt;</span>
              <span className="flex items-center gap-3">
                <span className="h-2 w-2 bg-[#05060a]" /> HISTORY KEPT
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-16">
          <div className="flex flex-col gap-4 border-b border-[#dfe0e3] pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-[#73747e]">POPULAR START POINTS</p>
              <h2 className="mt-3 font-display text-4xl font-black tracking-[-0.04em]">Pick a tool.</h2>
            </div>
            <button onClick={() => onNavigate("/tools")} className="font-display text-base font-bold text-[#ef3b36]">
              See category-wise tools -&gt;
            </button>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {POPULAR_CONVERTERS.filter((tool) => tool.popular).slice(0, 8).map((tool) => (
              <ToolCard key={tool.id} tool={tool} onOpen={() => onOpenTool(tool)} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

// Tools Screen
function ToolsScreen({
  categories,
  searchQuery,
  activeCategory,
  onSearch,
  onCategoryChange,
  onOpenTool,
}: {
  categories: Record<string, Tool[]>;
  searchQuery: string;
  activeCategory: string;
  onSearch: (q: string) => void;
  onCategoryChange: (c: string) => void;
  onOpenTool: (tool: Tool) => void;
}) {
  const categoryTabs = [
    { id: "all", label: "All Tools", icon: <Layers className="h-3.5 w-3.5" /> },
    { id: "document", label: "Documents", icon: <FileText className="h-3.5 w-3.5" /> },
    { id: "image", label: "Images", icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: "spreadsheet", label: "Spreadsheets", icon: <Table className="h-3.5 w-3.5" /> },
    { id: "data", label: "Data", icon: <FolderSync className="h-3.5 w-3.5" /> },
  ];

  return (
    <main className="bg-[#f8f8f7] py-16">
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-16">
        <div className="grid-paper border border-[#dfe0e3] px-6 py-10 sm:px-8 lg:px-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-[#73747e]">ALL TOOLS . CATEGORY-WISE</p>
          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="font-display text-3xl font-black leading-none tracking-[-0.04em] sm:text-4xl">
              Every converter,
              <br /> separated.
            </h1>
            <label className="flex min-w-[300px] items-center gap-3 border-2 border-[#05060a] bg-white px-4 py-3">
              <Search className="h-5 w-5" />
              <input
                value={searchQuery}
                onChange={(e) => onSearch(e.target.value)}
                placeholder="Search PDF, PNG, CSV..."
                className="w-full bg-transparent font-display text-base outline-none"
              />
            </label>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {categoryTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onCategoryChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 font-display text-sm font-bold transition ${
                activeCategory === tab.id
                  ? "bg-[#05060a] text-white"
                  : "bg-white text-[#54545d] border border-[#dfe0e3] hover:border-[#05060a]"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-12 space-y-14">
          {Object.keys(categories).length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-mono text-sm uppercase tracking-[0.32em] text-[#73747e]">No tools found.</p>
            </div>
          ) : (
            Object.entries(categories).map(([category, tools]) => (
              <section key={category}>
                <div className="mb-6 flex items-center gap-4">
                  <span className="flex h-9 w-9 items-center justify-center bg-[#05060a] text-white">
                    <Layers className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#73747e]">CATEGORY</p>
                    <h2 className="font-display text-2xl font-black tracking-[-0.04em]">
                      {CATEGORY_LABELS[category] || category}
                    </h2>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {tools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} onOpen={() => onOpenTool(tool)} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </main>
  );
}

// Tool Screen
function ToolScreen({
  tool,
  queue,
  completedCount,
  acceptList,
  inputRef,
  isDragging,
  onSetDragging,
  onAddFiles,
  onConvertJob,
  onConvertAll,
  onDownloadJob,
  onRemoveJob,
  onBack,
}: {
  tool: Tool;
  queue: ToolJob[];
  completedCount: number;
  acceptList: string[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  isDragging: boolean;
  onSetDragging: (v: boolean) => void;
  onAddFiles: (files: File[]) => void;
  onConvertJob: (id: string) => Promise<void>;
  onConvertAll: () => Promise<void>;
  onDownloadJob: (job: ToolJob) => void;
  onRemoveJob: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <main>
      <section className="grid-paper border-b border-[#dfe0e3]">
        <div className="mx-auto max-w-[1400px] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
          <button onClick={onBack} className="mb-8 font-mono text-[11px] uppercase tracking-[0.32em] text-[#73747e] hover:text-[#05060a]">
            &lt;- BACK TO TOOLS
          </button>
          <div className="max-w-[800px]">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-[#73747e]">
              {CATEGORY_LABELS[tool.category]} . {tool.from.toUpperCase()} -&gt; {tool.to.toUpperCase()} . V1
            </p>
            <h1 className="mt-5 font-display text-3xl font-black leading-[1.05] tracking-[-0.04em] sm:text-4xl lg:text-5xl">
              Convert {labelForExt(tool.from)}
              <br />
              to <span className="text-[#ef3b36]">{tool.to.toUpperCase()}</span>. Fast.
              <br />
              No nonsense.
            </h1>
            <p className="mt-8 max-w-[650px] font-display text-base leading-[1.5] tracking-[-0.01em] text-[#555864]">
              Drop any <span className="font-mono text-[#05060a]">.{tool.from}</span> file and we'll hand back a clean{" "}
              <span className="font-mono text-[#05060a]">.{tool.to}</span> output. Batch supported.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#f8f8f7] py-16 sm:py-20">
        <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-16">
          <DropSelector
            isDragging={isDragging}
            setIsDragging={onSetDragging}
            inputRef={inputRef}
            acceptList={acceptList}
            tool={tool}
            addFiles={onAddFiles}
          />

          {queue.length > 0 && (
            <QueuePanel
              queue={queue}
              tool={tool}
              completedCount={completedCount}
              onConvertJob={onConvertJob}
              onConvertAll={onConvertAll}
              onDownloadJob={onDownloadJob}
              onRemoveJob={onRemoveJob}
            />
          )}
        </div>
      </section>
    </main>
  );
}

// History Screen
function HistoryScreen({ history, onClear }: { history: HistoryRecord[]; onClear: () => void }) {
  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#f8f8f7] py-16">
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-16">
        <div className="flex flex-col gap-4 border-b border-[#dfe0e3] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-[#73747e]">HISTORY KEPT</p>
            <h1 className="mt-3 font-display text-3xl font-black tracking-[-0.04em]">Converted files.</h1>
          </div>
          {history.length > 0 && (
            <button onClick={onClear} className="bg-[#05060a] px-5 py-3 font-display text-sm font-bold text-white hover:bg-[#1a1b1f]">
              Delete history
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-mono text-sm uppercase tracking-[0.32em] text-[#73747e]">No files converted yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#dfe0e3] bg-white">
            {history.map((item) => (
              <div key={item.id} className="grid gap-3 px-6 py-6 lg:grid-cols-[1fr_240px_140px] lg:items-center">
                <div>
                  <p className="font-display text-lg font-black tracking-[-0.03em]">{item.outputName}</p>
                  <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.25em] text-[#73747e]">
                    {item.toolTitle} . FROM {item.fileName}
                  </p>
                </div>
                <p className="font-mono text-[12px] uppercase tracking-[0.25em] text-[#73747e]">
                  {formatBytes(item.size)} -&gt; {formatBytes(item.outputSize)} . {formatDate(item.createdAt)}
                </p>
                <span className="font-display text-sm font-black text-[#ef3b36]">{item.to.toUpperCase()} READY</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

// Tool Card Component
function ToolCard({ tool, onOpen }: { tool: Tool; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group border border-[#dfe0e3] bg-white p-5 text-left transition hover:border-[#05060a]">
      <div className="mb-5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-[#73747e]">
        <span className="bg-[#05060a] px-2.5 py-1.5 text-white text-[10px]">{tool.from}</span>
        <ArrowRight className="h-4 w-4 text-[#a2a4ab]" />
        <span className="bg-[#ef3b36] px-2.5 py-1.5 text-white text-[10px]">{tool.to}</span>
      </div>
      <h3 className="font-display text-lg font-black leading-none tracking-[-0.03em] group-hover:text-[#ef3b36]">
        {tool.title}
      </h3>
      <p className="mt-3 min-h-[52px] font-display text-sm leading-[1.45] text-[#555864]">{tool.description}</p>
      <div className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-[#05060a]">
        OPEN TOOL <ArrowRight className="h-4 w-4" />
      </div>
    </button>
  );
}

// Drop Selector Component
function DropSelector({
  isDragging,
  setIsDragging,
  inputRef,
  acceptList,
  tool,
  addFiles,
}: {
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  acceptList: string[];
  tool: Tool;
  addFiles: (files: File[]) => void;
}) {
  return (
    <div
      className={`mx-auto flex min-h-[400px] max-w-[1000px] cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-14 text-center transition ${
        isDragging ? "border-[#ef3b36] bg-white" : "border-[#05060a] bg-[#fbfbfa] hover:bg-white"
      }`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <input
        ref={inputRef}
        className="hidden"
        type="file"
        multiple
        accept={acceptList.map((ext) => `.${ext}`).join(",")}
        onChange={(e) => addFiles(Array.from(e.target.files || []))}
      />
      <span className="flex h-20 w-20 items-center justify-center border border-[#dadbe0] bg-[#f8f8f7]">
        <UploadCloud className="h-10 w-10" strokeWidth={2.2} />
      </span>
      <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.38em] text-[#73747e]">STEP 01 - UPLOAD</p>
      <h2 className="mt-5 font-display text-2xl font-black tracking-[-0.04em] sm:text-3xl">
        Drop your {labelForExt(tool.from)} files here
      </h2>
      <p className="mt-5 max-w-[600px] font-display text-sm leading-[1.5] tracking-[-0.01em] text-[#555864]">
        Drag & drop one or more{acceptList.map((ext) => (
          <span key={ext} className="font-mono text-[#05060a]"> .{ext}</span>
        ))} files. Or click to browse.
      </p>
      <button className="mt-10 inline-flex items-center gap-3 bg-[#ef3b36] px-8 py-4 font-display text-base font-bold text-white transition hover:bg-[#db302c]">
        <FileText className="h-5 w-5" /> Browse files
      </button>
      <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.35em] text-[#9b9da6]">
        MAX 25 MB PER FILE . BATCH SUPPORTED
      </p>
    </div>
  );
}

// Queue Panel Component
function QueuePanel({
  queue,
  tool,
  completedCount,
  onConvertJob,
  onConvertAll,
  onDownloadJob,
  onRemoveJob,
}: {
  queue: ToolJob[];
  tool: Tool;
  completedCount: number;
  onConvertJob: (id: string) => Promise<void>;
  onConvertAll: () => Promise<void>;
  onDownloadJob: (job: ToolJob) => void;
  onRemoveJob: (id: string) => void;
}) {
  return (
    <div className="mx-auto mt-10 max-w-[1000px] border border-[#dfdfe2] bg-white">
      <div className="flex flex-col gap-4 border-b border-[#dfdfe2] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#73747e]">STEP 02 - CONVERT</p>
          <h3 className="mt-1.5 font-display text-xl font-black tracking-[-0.03em]">Queued files</h3>
        </div>
        <button
          onClick={onConvertAll}
          className="bg-[#05060a] px-6 py-3 font-display text-sm font-bold text-white disabled:opacity-40 hover:bg-[#1a1b1f]"
          disabled={queue.every((job) => job.status === "done" || job.status === "converting")}
        >
          Convert all
        </button>
      </div>

      <div className="divide-y divide-[#e5e5e7]">
        {queue.map((job) => (
          <div key={job.id} className="grid gap-4 px-6 py-5 lg:grid-cols-[1fr_180px_200px] lg:items-center">
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold tracking-[-0.02em]">{job.file.name}</p>
              <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.25em] text-[#73747e]">
                {formatBytes(job.file.size)} . {job.status} {job.error ? `. ${job.error}` : ""}
              </p>
            </div>
            <div className="h-1.5 bg-[#e7e8eb]">
              <div className="h-full bg-[#ef3b36] transition-all" style={{ width: `${job.progress}%` }} />
            </div>
            <div className="flex items-center justify-end gap-2">
              {job.status === "done" ? (
                <button
                  onClick={() => onDownloadJob(job)}
                  className="inline-flex items-center gap-1.5 bg-[#05060a] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#1a1b1f]"
                >
                  <Download className="h-4 w-4" /> {tool.to.toUpperCase()}
                </button>
              ) : (
                <button
                  onClick={() => onConvertJob(job.id)}
                  disabled={job.status === "converting"}
                  className="bg-[#ef3b36] px-4 py-2 font-display text-xs font-bold text-white disabled:opacity-50 hover:bg-[#db302c]"
                >
                  Convert
                </button>
              )}
              <button onClick={() => onRemoveJob(job.id)} className="p-2 text-[#555864] hover:text-[#05060a]">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {completedCount > 0 && (
        <div className="flex items-center gap-2 border-t border-[#dfdfe2] px-6 py-4 font-mono text-[11px] uppercase tracking-[0.25em] text-[#73747e]">
          <Check className="h-4 w-4 text-[#ef3b36]" /> {completedCount} file ready. History kept.
        </div>
      )}
    </div>
  );
}

// Footer Component
function Footer() {
  return (
    <footer className="border-t border-[#dfe0e3] bg-[#f8f8f7]">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-6 py-8 font-mono text-[11px] uppercase tracking-[0.32em] text-[#73747e] sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-16">
        <span>FORMAT/FILES . BUILT FOR GETTING WORK OUT THE DOOR.</span>
        <span className="normal-case tracking-normal">Use History -&gt; Delete to remove conversion records anytime.</span>
      </div>
    </footer>
  );
}
