import React, { useState, useEffect } from 'react';
import { Terminal, Copy, CheckCircle, Search, FileText, Settings, Rocket, ExternalLink, RefreshCw, AlertCircle, Database } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [url, setUrl] = useState('https://example.com');
  const [isCrawling, setIsCrawling] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string>('idle'); // idle, running, completed, errored
  const [markdownOutput, setMarkdownOutput] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Poll for job status
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (jobId && jobStatus === 'running') {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/demo/crawl/${jobId}?limit=1`);
          const data = await res.json();
          
          if (data && data.status) {
            setJobStatus(data.status);
            if (data.status === 'completed') {
              // Fetch full results
              const fullRes = await fetch(`/api/demo/crawl/${jobId}?status=completed`);
              const fullData = await fullRes.json();
              
              if (fullData.records && fullData.records.length > 0) {
                // Combine markdown from all records
                const mdTokens = fullData.records.map((r: any) => `## URL: ${r.url}\n\n${r.markdown || 'No markdown available'}`);
                setMarkdownOutput(mdTokens.join('\n\n---\n\n'));
              } else {
                setMarkdownOutput('No content could be extracted.');
              }
              setIsCrawling(false);
            } else if (data.status === 'errored' || data.status === 'cancelled_due_to_limits' || data.status === 'cancelled_due_to_timeout') {
              setErrorMsg(`Job terminated with status: ${data.status}`);
              setIsCrawling(false);
            }
          }
        } catch (err: any) {
          console.error("Polling error", err);
          setErrorMsg("Error communicating with server while polling.");
          setJobStatus('errored');
          setIsCrawling(false);
        }
      }, 3000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobId, jobStatus]);

  const handleCrawl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    
    setIsCrawling(true);
    setJobId(null);
    setJobStatus('running');
    setMarkdownOutput('');
    setErrorMsg(null);

    try {
      const res = await fetch('/api/demo/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), limit: 5, depth: 2, render: false })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate crawl');
      }
      
      setJobId(data.jobId);
    } catch (err: any) {
      setErrorMsg(err.message);
      setJobStatus('errored');
      setIsCrawling(false);
    }
  };

  const copyToClipboard = () => {
    if (!markdownOutput) return;
    navigator.clipboard.writeText(markdownOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-zinc-950 font-sans">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute top-[20%] right-[20%] w-[30%] h-[30%] rounded-full bg-purple-900/10 blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-zinc-800/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
              <Database className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="font-semibold text-zinc-100 tracking-tight">Markdown<span className="text-zinc-500">API</span></span>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-400">
            <a href="#features" className="hover:text-zinc-100 transition-colors">Features</a>
            <a href="#docs" className="hover:text-zinc-100 transition-colors">Documentation</a>
            <a href="#pricing" className="hover:text-zinc-100 transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <button className="text-sm font-medium text-zinc-300 hover:text-white transition-colors">
              Sign In
            </button>
            <button className="text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-md transition-colors shadow-lg shadow-indigo-900/20">
              Get API Key
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-6 w-full py-20 pb-32">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono mb-4">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              v1.0 API Now Live
            </span>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight">
              AI Data Ingestion, <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                Perfected for RAG.
              </span>
            </h1>
            <p className="mt-6 text-lg text-zinc-400 max-w-2xl mx-auto">
              Extract perfectly formatted Markdown from any website. We handle the crawling, JS rendering, and HTML stripping. You get clean text for your LLMs.
            </p>
          </motion.div>
        </div>

        {/* Demo & Terminal Card Grid */}
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          
          {/* Interactive Request Card */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md overflow-hidden flex flex-col h-[550px] shadow-2xl shadow-black/50"
          >
            <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-zinc-400" />
                <span className="text-sm font-medium text-zinc-300">Live API Demo</span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col">
              <form onSubmit={handleCrawl} className="flex gap-3 mb-6">
                <div className="relative flex-1">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    required
                    disabled={isCrawling}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-4 pr-10 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors disabled:opacity-50"
                  />
                  <GlobeIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                </div>
                <button
                  type="submit"
                  disabled={isCrawling}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-6 py-3 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  {isCrawling ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Crawling...
                    </>
                  ) : (
                    <>
                      Extract
                    </>
                  )}
                </button>
              </form>

              {/* Status and Output Area */}
              <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden flex flex-col relative group text-sm font-mono">
                
                {jobStatus === 'running' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/50 backdrop-blur-sm z-10">
                    <div className="w-10 h-10 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
                    <p className="text-indigo-400 animate-pulse text-xs">Scraping site & converting to Markdown...</p>
                    <p className="text-zinc-500 text-xs mt-2 max-w-[200px] text-center">Depending on the site, this might take a few moments.</p>
                  </div>
                )}
                
                {errorMsg && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/90 z-10 p-6 text-center">
                    <AlertCircle className="w-8 h-8 text-red-500 mb-3" />
                    <p className="text-red-400 font-sans text-sm">{errorMsg}</p>
                    <button 
                      onClick={() => { setErrorMsg(null); setJobStatus('idle'); }}
                      className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-md text-xs font-sans text-white transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                <div className="p-3 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center text-xs text-zinc-500">
                  <span>Output Payload</span>
                  {markdownOutput && (
                    <button 
                      onClick={copyToClipboard}
                      className="hover:text-zinc-200 transition-colors flex items-center gap-1.5"
                    >
                      {copied ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                
                <div className="p-4 overflow-y-auto flex-1 whitespace-pre-wrap text-zinc-300 break-words leading-relaxed selection:bg-indigo-500/30">
                  {markdownOutput ? markdownOutput : (
                    <span className="text-zinc-600 italic">No output yet. Enter a URL to start extraction.</span>
                  )}
                </div>
              </div>

            </div>
          </motion.div>

          {/* API Integration Code Block */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col gap-6"
          >
            <div className="rounded-2xl border border-zinc-800 bg-black overflow-hidden shadow-2xl shadow-black/50">
              <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
                <Terminal className="w-4 h-4 text-zinc-500" />
                <span className="text-sm font-mono text-zinc-400">cURL Integration</span>
              </div>
              <div className="p-6 text-sm font-mono text-zinc-300 leading-relaxed overflow-x-auto">
<pre><code><span className="text-pink-400">curl</span> -X POST https://api.markdownservice.com/v1/crawl \
  -H <span className="text-green-400">"Authorization: Bearer sk_live_..."</span> \
  -H <span className="text-green-400">"Content-Type: application/json"</span> \
  -d '{"{"}
    <span className="text-blue-400">"url"</span>: <span className="text-green-400">"https://example.com"</span>,
    <span className="text-blue-400">"limit"</span>: <span className="text-purple-400">10</span>,
    <span className="text-blue-400">"depth"</span>: <span className="text-purple-400">2</span>
  {"}"}'</code></pre>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/30 flex flex-col gap-2">
                 <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                   <FileText className="w-4 h-4 text-emerald-400" />
                 </div>
                 <h3 className="text-sm font-medium text-zinc-200 mt-2">Clean Markdown</h3>
                 <p className="text-xs text-zinc-500 leading-relaxed">Strips navbars, footers, and scripts automatically.</p>
               </div>
               <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/30 flex flex-col gap-2">
                 <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                   <Rocket className="w-4 h-4 text-blue-400" />
                 </div>
                 <h3 className="text-sm font-medium text-zinc-200 mt-2">JS Rendering</h3>
                 <p className="text-xs text-zinc-500 leading-relaxed">Executes React, Vue, and SPA logic before extracting.</p>
               </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

function GlobeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
      />
    </svg>
  );
}
