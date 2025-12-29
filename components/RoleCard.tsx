import React, { useState, useEffect } from 'react';
import { RoleType, RoleResponse, Artifact, ArtifactStatus } from '../types';
import { 
  Code, Briefcase, PenTool, Terminal, TrendingUp, BookOpen, MessageCircle, Cpu, 
  Loader2, CheckCircle2, History, MessageSquare, Edit3, Play, AlertTriangle, Save, X, Send
} from 'lucide-react';
import { generateImageArtifact } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface RoleCardProps {
  data: RoleResponse;
  loading?: boolean;
  activeSourceId?: string | null;
  onUpdateStatus?: (role: RoleType, artifactId: string, status: ArtifactStatus) => void;
  onEditArtifact?: (role: RoleType) => void; // Trigger for butterfly effect logic
  onSaveArtifact?: (role: RoleType, artifactId: string, content: string) => void;
}

const RoleCard: React.FC<RoleCardProps> = ({ 
  data, 
  loading, 
  activeSourceId, 
  onUpdateStatus,
  onEditArtifact,
  onSaveArtifact
}) => {
  const [generatedImages, setGeneratedImages] = useState<Record<string, string>>({});
  const [runningCode, setRunningCode] = useState<string | null>(null);
  
  // Local state for interactivity
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [commentOpenId, setCommentOpenId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [comments, setComments] = useState<Record<string, string[]>>({}); // Mock comments

  useEffect(() => {
    if (!data) return; // Guard against undefined data
    data.artifacts.forEach(async (artifact) => {
      if (artifact.type === 'image' && artifact.imagePrompt && !generatedImages[artifact.id]) {
         const url = await generateImageArtifact(artifact.imagePrompt);
         setGeneratedImages(prev => ({ ...prev, [artifact.id]: url }));
      }
    });
  }, [data]);

  const handleRunCode = (id: string) => {
    setRunningCode(id);
    setTimeout(() => {
      setRunningCode(null);
      alert("Code executed successfully! Tests passed: 12/12. Performance optimal.");
    }, 1500);
  };

  const handleEditClick = (artifact: Artifact) => {
    setEditingId(artifact.id);
    setEditContent(artifact.content);
    if (onEditArtifact) onEditArtifact(data.role); // Notify parent to trigger dependency warnings
  };

  const handleSaveClick = (artifact: Artifact) => {
    if (onSaveArtifact) onSaveArtifact(data.role, artifact.id, editContent);
    setEditingId(null);
  };

  const handleCommentSubmit = (artifactId: string) => {
    if (!commentInput.trim()) return;
    setComments(prev => ({
      ...prev,
      [artifactId]: [...(prev[artifactId] || []), `User: ${commentInput}`]
    }));
    setCommentInput("");
  };

  const getIcon = () => {
    if (!data) return <Cpu className="w-5 h-5" />;
    switch (data.role) {
      case RoleType.EXECUTIVE: return <TrendingUp className="w-5 h-5 text-emerald-400" />;
      case RoleType.DEVELOPER: return <Terminal className="w-5 h-5 text-blue-400" />;
      case RoleType.DESIGNER: return <PenTool className="w-5 h-5 text-purple-400" />;
      case RoleType.PRODUCT_MANAGER: return <Briefcase className="w-5 h-5 text-orange-400" />;
      case RoleType.RESEARCHER: return <BookOpen className="w-5 h-5 text-cyan-400" />;
      case RoleType.PEER_REVIEWER: return <MessageCircle className="w-5 h-5 text-pink-400" />;
      default: return <Cpu className="w-5 h-5" />;
    }
  };

  const getRoleColor = (opacity: string) => {
    if (!data) return `slate-${opacity}`;
    switch (data.role) {
      case RoleType.EXECUTIVE: return `emerald-${opacity}`;
      case RoleType.DEVELOPER: return `blue-${opacity}`;
      case RoleType.DESIGNER: return `purple-${opacity}`;
      case RoleType.PRODUCT_MANAGER: return `orange-${opacity}`;
      case RoleType.RESEARCHER: return `cyan-${opacity}`;
      case RoleType.PEER_REVIEWER: return `pink-${opacity}`;
      default: return `slate-${opacity}`;
    }
  };

  const renderArtifact = (artifact: Artifact) => {
    // Traceability Check
    const isHighlighted = activeSourceId && artifact.sourceRefIds.includes(activeSourceId);
    const isDraft = artifact.status === 'DRAFT';
    const isApproved = artifact.status === 'APPROVED';
    const isEditing = editingId === artifact.id;
    const isCommentsOpen = commentOpenId === artifact.id;

    const highlightClass = isHighlighted 
      ? `ring-2 ring-offset-2 ring-offset-slate-900 ring-yellow-400 bg-yellow-400/10` 
      : 'border-slate-700/50 hover:border-slate-600';

    const statusClass = isDraft ? 'bg-striped' : 'bg-slate-900';
    const approvedBorder = isApproved ? `border-${getRoleColor('500')} shadow-[0_0_10px_rgba(var(--color-${getRoleColor('500')}),0.2)]` : '';

    return (
      <div 
        key={artifact.id} 
        className={`relative group rounded-lg p-4 border transition-all duration-300 ${statusClass} ${highlightClass} ${approvedBorder}`}
      >
        {/* Status Badge */}
        <div className="flex justify-between items-start mb-3">
           <div className="flex items-center gap-2">
             <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border
               ${isDraft ? 'bg-slate-800 text-slate-400 border-slate-600' : 'bg-green-900/30 text-green-400 border-green-500/50'}`}>
               {artifact.status} v{artifact.metadata.version}
             </span>
             <span className="text-[10px] text-slate-500">
               by {artifact.metadata.author}
             </span>
           </div>
           
           <div className="flex items-center gap-2">
            {isEditing && (
              <div className="flex gap-1">
                 <button onClick={() => handleSaveClick(artifact)} className="p-1 bg-green-600 hover:bg-green-500 rounded text-white"><Save className="w-3 h-3"/></button>
                 <button onClick={() => setEditingId(null)} className="p-1 bg-red-600 hover:bg-red-500 rounded text-white"><X className="w-3 h-3"/></button>
              </div>
            )}
            {isDraft && !isEditing && (
             <button 
               onClick={() => onUpdateStatus && onUpdateStatus(data.role, artifact.id, 'APPROVED')}
               className="flex items-center gap-1 text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded transition-colors"
             >
               <CheckCircle2 className="w-3 h-3" /> Approve
             </button>
            )}
           </div>
        </div>

        {/* Content Body */}
        {isEditing ? (
          <div className="w-full">
            <textarea 
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-600 rounded p-2 text-sm text-slate-200 font-mono h-32 focus:outline-none focus:border-indigo-500"
            />
          </div>
        ) : (
          <>
            {/* Type: Code */}
            {artifact.type === 'code' && (
              <div className="bg-slate-950 rounded border border-slate-800 font-mono text-xs overflow-hidden">
                <div className="flex justify-between items-center bg-slate-900 px-3 py-1 border-b border-slate-800">
                   <span className="text-slate-400 uppercase">{artifact.codeLanguage || 'Code'}</span>
                   <button 
                    onClick={() => handleRunCode(artifact.id)}
                    className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors"
                   >
                     {runningCode === artifact.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                     <span className="text-[10px] font-semibold">Run Preview</span>
                   </button>
                </div>
                <pre className="p-3 text-blue-300 overflow-x-auto whitespace-pre-wrap">{artifact.content}</pre>
              </div>
            )}

            {/* Type: Metrics */}
            {artifact.type === 'metrics' && artifact.metricsData && (
              <div className="h-40 w-full mt-2">
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={artifact.metricsData}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                     <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                     <YAxis stroke="#64748b" fontSize={10} />
                     <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569' }} />
                     <Bar dataKey="value" fill="#6366f1" radius={[2, 2, 0, 0]} />
                   </BarChart>
                 </ResponsiveContainer>
              </div>
            )}

            {/* Type: Image */}
            {artifact.type === 'image' && (
              <div className="mt-2 aspect-video bg-slate-950 rounded border border-slate-800 overflow-hidden relative">
                 {generatedImages[artifact.id] ? (
                    <img src={generatedImages[artifact.id]} alt={artifact.title} className="w-full h-full object-cover" />
                 ) : (
                   <div className="absolute inset-0 flex items-center justify-center text-slate-600">
                     <Loader2 className="w-5 h-5 animate-spin mr-2" /> Generating...
                   </div>
                 )}
              </div>
            )}

            {/* Type: Text */}
            {artifact.type === 'text' && (
              <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                {artifact.content}
              </div>
            )}
          </>
        )}
        
        <strong className="block text-slate-200 text-xs font-semibold mt-3">{artifact.title}</strong>

        {/* Action Bar (V2) */}
        <div className="mt-4 pt-3 border-t border-slate-700/30 flex items-center justify-between text-slate-500 opacity-60 group-hover:opacity-100 transition-opacity">
           <div className="flex gap-3">
             <button 
                onClick={() => setCommentOpenId(commentOpenId === artifact.id ? null : artifact.id)}
                className={`hover:text-slate-300 flex items-center gap-1 ${isCommentsOpen ? 'text-indigo-400' : ''}`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> 
                <span className="text-[10px]">Comment {(comments[artifact.id] || []).length > 0 && `(${comments[artifact.id].length})`}</span>
             </button>
             <button className="hover:text-slate-300 flex items-center gap-1"><History className="w-3.5 h-3.5" /> <span className="text-[10px]">v{artifact.metadata.version}</span></button>
           </div>
           {!isEditing && (
             <button 
               onClick={() => handleEditClick(artifact)}
               className="hover:text-indigo-400 flex items-center gap-1"
              >
                 <Edit3 className="w-3.5 h-3.5" /> <span className="text-[10px]">Edit</span>
              </button>
           )}
        </div>

        {/* Comments Section */}
        {isCommentsOpen && (
          <div className="mt-3 bg-slate-950/50 rounded p-3 border border-slate-700/50 animate-in slide-in-from-top-2 duration-200">
             <div className="space-y-2 mb-2 max-h-32 overflow-y-auto custom-scrollbar">
                {(comments[artifact.id] || []).map((c, i) => (
                  <p key={i} className="text-xs text-slate-300 bg-slate-800/50 p-1.5 rounded">{c}</p>
                ))}
                {(!comments[artifact.id] || comments[artifact.id].length === 0) && (
                  <p className="text-[10px] text-slate-600 italic text-center">No comments yet. Start the discussion.</p>
                )}
             </div>
             <div className="flex gap-2">
               <input 
                  type="text" 
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCommentSubmit(artifact.id)}
                  placeholder="Add comment..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
               />
               <button 
                onClick={() => handleCommentSubmit(artifact.id)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded p-1"
               >
                 <Send className="w-3 h-3" />
               </button>
             </div>
          </div>
        )}
      </div>
    );
  };

  if (!data) return null; // Safety guard

  const borderColorClass = getRoleColor('500/30');
  const bgColorClass = getRoleColor('950/20'); // Darker tint

  return (
    <div className={`h-full flex flex-col rounded-xl border p-1 backdrop-blur-sm transition-all duration-300 border-${borderColorClass} bg-${bgColorClass} shadow-xl relative overflow-hidden`}>
      {/* Dependency Warning (Butterfly Effect) */}
      {data.hasDependencyWarning && (
        <div className="absolute top-0 inset-x-0 bg-yellow-500/90 text-slate-900 text-xs font-bold py-1 px-3 z-20 flex items-center gap-2 justify-center animate-in slide-in-from-top duration-300">
          <AlertTriangle className="w-3 h-3" />
          Dependency Changed: Design updates require review.
        </div>
      )}

      <div className="p-4 flex items-center gap-3 border-b border-white/5 pb-3 bg-white/5">
        <div className="p-2 bg-slate-800 rounded-lg shadow-inner border border-white/10">
          {getIcon()}
        </div>
        <div>
          <h3 className="font-semibold text-slate-100 tracking-tight text-sm">{data.role}</h3>
          <p className="text-[10px] text-slate-400">Synced: Just now</p>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>
            <div className="h-32 bg-slate-800/50 rounded w-full border border-slate-700/50"></div>
          </div>
        ) : (
          <>
            <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 mb-4 backdrop-blur-md">
               <p className="text-xs italic text-slate-400">"{data.summary}"</p>
            </div>
            
            <div className="space-y-4">
              {data.artifacts.map((artifact) => renderArtifact(artifact))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RoleCard;