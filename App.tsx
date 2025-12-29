import React, { useState, useEffect } from 'react';
import { 
  Scenario, 
  RoleType, 
  TranslationResult, 
  SourceSegment,
  ArtifactStatus
} from './types';
import { translateInput } from './services/geminiService';
import RoleCard from './components/RoleCard';
import { 
  Send, Sparkles, RefreshCw, Box, GraduationCap, 
  LayoutGrid, Share2, Layers
} from 'lucide-react';

// Initial Mock Data Structure
const INITIAL_PRODUCT_DATA: TranslationResult = {
  executive: { role: RoleType.EXECUTIVE, summary: "Waiting for input...", artifacts: [] },
  pm: { role: RoleType.PRODUCT_MANAGER, summary: "Waiting for input...", artifacts: [] },
  developer: { role: RoleType.DEVELOPER, summary: "Waiting for input...", artifacts: [] },
  designer: { role: RoleType.DESIGNER, summary: "Waiting for input...", artifacts: [] }
};

const INITIAL_ACADEMIC_DATA: TranslationResult = {
  researcher: { role: RoleType.RESEARCHER, summary: "Waiting for topic...", artifacts: [] },
  peer: { role: RoleType.PEER_REVIEWER, summary: "Waiting for topic...", artifacts: [] },
  executive: { role: RoleType.EXECUTIVE, summary: "Waiting for topic...", artifacts: [] }
};

const App: React.FC = () => {
  const [scenario, setScenario] = useState<Scenario>(Scenario.PRODUCT_DEV);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [data, setData] = useState<TranslationResult>(INITIAL_PRODUCT_DATA);
  const [sourceSegments, setSourceSegments] = useState<SourceSegment[]>([]);
  const [activeSourceId, setActiveSourceId] = useState<string | null>(null);

  // Initialize data on scenario switch
  useEffect(() => {
    // Reset context and data completely when switching scenarios to avoid undefined keys
    setSourceSegments([]);
    setData(scenario === Scenario.PRODUCT_DEV ? INITIAL_PRODUCT_DATA : INITIAL_ACADEMIC_DATA);
  }, [scenario]);

  const handleTranslate = async () => {
    if (!inputText.trim() || isProcessing) return;
    
    setIsProcessing(true);
    // Clear previous segments to reset view
    setSourceSegments([]); 

    try {
      const { data: result, segments } = await translateInput(inputText, scenario);
      setData(result);
      setSourceSegments(segments);
    } catch (error) {
      console.error("Translation failed:", error);
      alert("Failed to translate. Please check API Key.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Status Machine Logic
  const handleUpdateStatus = (role: RoleType, artifactId: string, status: ArtifactStatus) => {
    setData(prev => {
      const newData = { ...prev };
      const roleKey = Object.keys(newData).find(k => newData[k as keyof TranslationResult]?.role === role) as keyof TranslationResult;
      
      if (roleKey && newData[roleKey]) {
        newData[roleKey]!.artifacts = newData[roleKey]!.artifacts.map(a => 
          a.id === artifactId ? { ...a, status } : a
        );
      }
      return newData;
    });
  };

  // Save edited content
  const handleSaveArtifact = (role: RoleType, artifactId: string, newContent: string) => {
    setData(prev => {
      const newData = { ...prev };
      const roleKey = Object.keys(newData).find(k => newData[k as keyof TranslationResult]?.role === role) as keyof TranslationResult;
      
      if (roleKey && newData[roleKey]) {
        newData[roleKey]!.artifacts = newData[roleKey]!.artifacts.map(a => 
          a.id === artifactId ? { ...a, content: newContent } : a
        );
      }
      return newData;
    });
  };

  // Butterfly Effect Simulation & Edit Trigger
  const handleEditArtifact = (role: RoleType) => {
    // If Designer is edited, warn Developer
    if (role === RoleType.DESIGNER) {
      setData(prev => {
        const newData = { ...prev };
        if (newData.developer) {
          newData.developer = { ...newData.developer, hasDependencyWarning: true };
        }
        return newData;
      });
      // Show warning after a short delay to simulate "impact analysis"
      // Note: In a real app this would happen after Save, but for demo we trigger on Edit entry
      // to make sure the user sees the connection.
    } 
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleTranslate();
    }
  };

  const renderProductCards = () => (
    <>
      <RoleCard 
        data={data.executive || INITIAL_PRODUCT_DATA.executive!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId}
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
      <RoleCard 
        data={data.pm || INITIAL_PRODUCT_DATA.pm!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
      <RoleCard 
        data={data.designer || INITIAL_PRODUCT_DATA.designer!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
      <RoleCard 
        data={data.developer || INITIAL_PRODUCT_DATA.developer!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
    </>
  );

  const renderAcademicCards = () => (
    <>
      <RoleCard 
        data={data.researcher || INITIAL_ACADEMIC_DATA.researcher!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
      <RoleCard 
        data={data.peer || INITIAL_ACADEMIC_DATA.peer!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
      <RoleCard 
        data={data.executive || INITIAL_ACADEMIC_DATA.executive!} 
        loading={isProcessing} 
        activeSourceId={activeSourceId} 
        onUpdateStatus={handleUpdateStatus}
        onEditArtifact={handleEditArtifact}
        onSaveArtifact={handleSaveArtifact}
      />
    </>
  );

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-200 overflow-hidden font-sans selection:bg-indigo-500/30">
      
      {/* Navbar */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md flex items-center justify-between px-6 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight text-white">OmniView <span className="text-slate-500 font-normal px-1 rounded bg-slate-800 text-xs align-middle">v2.0 Beta</span></h1>
        </div>

        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-800">
           <button 
            onClick={() => setScenario(Scenario.PRODUCT_DEV)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-all ${
              scenario === Scenario.PRODUCT_DEV 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
           >
             <Box className="w-3.5 h-3.5" /> Product
           </button>
           <button 
            onClick={() => setScenario(Scenario.ACADEMIC_RESEARCH)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-all ${
              scenario === Scenario.ACADEMIC_RESEARCH 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
           >
             <GraduationCap className="w-3.5 h-3.5" /> Research
           </button>
        </div>

        <div className="flex items-center gap-3">
           <div className="flex items-center gap-1 text-xs text-slate-500 mr-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              Gemini 2.0 Flash
           </div>
           <button className="p-2 text-slate-400 hover:text-white transition-colors bg-slate-800 rounded-md border border-slate-700">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workbench Area */}
      <main className="flex-1 p-4 lg:p-6 overflow-hidden relative flex flex-col gap-6">
        
        {/* Top: Source Context (Traceability Area) */}
        {sourceSegments.length > 0 && (
           <div className="shrink-0 bg-slate-900/50 border border-slate-800 rounded-xl p-4 backdrop-blur-sm animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <LayoutGrid className="w-3 h-3" /> Project Context (Hover to Trace)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sourceSegments.map((seg) => (
                  <span 
                    key={seg.id}
                    onMouseEnter={() => setActiveSourceId(seg.id)}
                    onMouseLeave={() => setActiveSourceId(null)}
                    className={`cursor-crosshair text-sm px-2 py-1 rounded transition-all duration-200 border ${
                      activeSourceId === seg.id 
                        ? 'bg-yellow-400/20 border-yellow-400/50 text-yellow-100 shadow-[0_0_15px_rgba(250,204,21,0.2)]' 
                        : 'bg-slate-800/50 border-transparent text-slate-300 hover:bg-slate-700 hover:border-slate-600'
                    }`}
                  >
                    {seg.text}
                  </span>
                ))}
              </div>
           </div>
        )}

        {/* Center: Bento Grid */}
        <div className="flex-1 min-h-0 pb-2">
           <div className={`grid gap-4 h-full ${
             scenario === Scenario.PRODUCT_DEV 
               ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' 
               : 'grid-cols-1 md:grid-cols-3'
           }`}>
             {scenario === Scenario.PRODUCT_DEV ? renderProductCards() : renderAcademicCards()}
           </div>
        </div>
      </main>

      {/* Footer: Input */}
      <footer className="bg-slate-900 border-t border-slate-800 p-4 z-20">
        <div className="max-w-4xl mx-auto">
          {sourceSegments.length === 0 ? (
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
              <div className="relative flex bg-slate-950 rounded-xl border border-slate-700 shadow-2xl overflow-hidden">
                 <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={scenario === Scenario.PRODUCT_DEV ? "Describe your product requirement (e.g. 'We need a gamified dashboard for sales...')" : "Enter research topic..."}
                  className="w-full bg-transparent text-slate-200 p-4 outline-none resize-none placeholder-slate-500 min-h-[60px]"
                  rows={2}
                 />
                 <div className="flex items-end p-2 bg-slate-950">
                   <button 
                    onClick={handleTranslate}
                    disabled={isProcessing || !inputText.trim()}
                    className={`p-3 rounded-lg flex items-center justify-center transition-all ${
                      isProcessing || !inputText.trim() 
                        ? 'bg-slate-800 text-slate-600 cursor-not-allowed' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg hover:shadow-indigo-500/25'
                    }`}
                   >
                     {isProcessing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                   </button>
                 </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center items-center gap-4 text-slate-400 text-sm">
               <button 
                 onClick={() => setSourceSegments([])} 
                 className="flex items-center gap-2 hover:text-white transition-colors"
               >
                 <RefreshCw className="w-4 h-4" /> Start New Session
               </button>
               <span>|</span>
               <span className="flex items-center gap-2">
                 <Sparkles className="w-4 h-4 text-purple-400" /> 
                 V2 Workspace Active
               </span>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};

export default App;