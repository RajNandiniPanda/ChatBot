import React, { useState } from 'react';
import { AccountPlan } from '../types';
import { EditIcon, RefreshIcon, FileTextIcon, TrendingUpIcon, TargetIcon, UsersIcon, ShieldIcon, SparklesIcon } from './Icons';

interface AccountPlanDisplayProps {
  plan: AccountPlan | null;
  onUpdateSection: (sectionName: string, instructions: string) => void;
  isLoading: boolean;
  lastUpdatedSection?: string | null;
}

export const AccountPlanDisplay: React.FC<AccountPlanDisplayProps> = ({ plan, onUpdateSection, isLoading, lastUpdatedSection }) => {
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');

  if (!plan) {
    return (
      <div className="h-full flex flex-col items-center justify-center relative">
        {/* Requested Gradient Glow behind the box matching AI icon colors */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gradient-to-br from-indigo-500 via-sky-400 to-emerald-400 opacity-20 blur-[90px] rounded-full pointer-events-none"></div>

        <div className="relative w-full max-w-sm p-10 rounded-3xl border border-dashed border-zinc-800 bg-zinc-950/60 backdrop-blur-md text-center flex flex-col items-center group hover:border-zinc-700 transition-all duration-500 z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-sky-400/10 to-emerald-400/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500 shadow-[0_0_30px_rgba(79,70,229,0.15)] border border-indigo-500/10">
             <FileTextIcon className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-lg font-semibold text-zinc-200 mb-3">No account plan yet</h3>
          <p className="text-sm text-zinc-500 leading-relaxed max-w-[260px]">
            Have a strategic conversation on the left. When you are ready, draft a plan and this space becomes a living dossier.
          </p>
        </div>
      </div>
    );
  }

  const handleEditClick = (section: string) => {
    if (isLoading) return; // Prevent edits while loading
    setEditingSection(section);
    setEditPrompt('');
  };

  const handleSubmitEdit = () => {
    if (editingSection && editPrompt.trim()) {
      onUpdateSection(editingSection, editPrompt);
      setEditingSection(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmitEdit();
    }
  }

  const SectionContainer = ({ title, icon, sectionKey, children, className = "" }: any) => {
    const isUpdated = sectionKey === lastUpdatedSection;
    const isEditing = editingSection === sectionKey;
    
    return (
      <div className={`relative group bg-[#0A0A0A] rounded-2xl border transition-all duration-700 p-5 ${
        isUpdated 
          ? 'border-indigo-500/40 shadow-[0_0_20px_rgba(99,102,241,0.15)]' 
          : 'border-white/5 hover:border-white/10 hover:shadow-lg'
      } ${className}`}>
        
        {/* Loading Overlay */}
        {isLoading && !isUpdated && (
            <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-[1px] z-30 rounded-2xl flex items-center justify-center animate-fade-in-up">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <span className="text-[10px] font-medium text-indigo-300">Updating...</span>
                </div>
            </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-medium text-xs uppercase tracking-widest flex items-center gap-2.5 transition-colors duration-500 ${isUpdated ? 'text-indigo-400' : 'text-zinc-500'}`}>
            {icon}
            {title}
          </h3>
          <button 
            onClick={() => handleEditClick(sectionKey)}
            disabled={isLoading}
            className={`opacity-0 group-hover:opacity-100 transition-all duration-200 text-zinc-600 hover:text-indigo-400 p-1.5 rounded-lg hover:bg-white/5 ${isLoading ? 'cursor-not-allowed opacity-0' : 'cursor-pointer'}`}
            title="Refine Section"
          >
            <EditIcon className="w-3.5 h-3.5" />
          </button>
        </div>
        
        <div className="relative text-sm text-zinc-300 leading-relaxed font-light">
          {children}
        </div>

        {/* Inline Edit Overlay */}
        {isEditing && (
          <div className="absolute inset-0 bg-[#0A0A0A]/95 backdrop-blur-sm z-20 flex flex-col rounded-2xl p-4 border border-indigo-500/30 animate-fade-in-up">
            <h4 className="text-xs font-semibold text-indigo-400 uppercase mb-2">Refining {title}</h4>
            <textarea
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Example: "Add Salesforce as a top competitor" or "Summarize this in 3 bullet points"`}
              className="flex-1 w-full p-3 text-sm bg-black border border-zinc-800 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500/50 outline-none resize-none mb-3 text-zinc-200 placeholder-zinc-600"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button 
                onClick={() => setEditingSection(null)}
                className="px-3 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-300 hover:bg-white/5 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmitEdit}
                disabled={!editPrompt.trim()}
                className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshIcon className="w-3 h-3" />
                Update
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in-up">
      
      {/* Header Card */}
      <div className="bg-gradient-to-br from-[#121214] to-[#0A0A0A] rounded-2xl border border-white/5 p-8 relative overflow-hidden group hover:shadow-2xl transition-all duration-500">
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent opacity-50"></div>
        <div className="flex justify-between items-start relative z-10">
          <div>
            <div className="text-xs text-indigo-400 font-medium tracking-widest uppercase mb-2">Target Account</div>
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">{plan.companyName}</h1>
             <div className="flex gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-900 border border-zinc-800 text-zinc-400">
                    Strategy Doc
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-900 border border-zinc-800 text-zinc-400">
                    Q{Math.ceil((new Date().getMonth() + 1) / 3)} {new Date().getFullYear()}
                </span>
             </div>
          </div>
          <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-lg">
             <TargetIcon className="w-6 h-6 text-zinc-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Executive Summary (Full Width) */}
        <div className="lg:col-span-3">
          <SectionContainer 
            title="Executive Summary" 
            icon={<FileTextIcon className="w-3.5 h-3.5" />}
            sectionKey="Executive Summary"
          >
            <p>{plan.executiveSummary}</p>
          </SectionContainer>
        </div>

        {/* Financials (Left Column) */}
        <div className="lg:col-span-2">
          <SectionContainer 
            title="Financial Performance" 
            icon={<TrendingUpIcon className="w-3.5 h-3.5" />}
            sectionKey="Financials"
          >
            <div className="grid grid-cols-3 gap-4 mt-1">
               <div className="p-4 rounded-xl bg-black border border-zinc-800 text-center hover:border-zinc-700 transition-all">
                 <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Revenue</div>
                 <div className="text-lg font-semibold text-zinc-100">{plan.financials.revenue}</div>
               </div>
               <div className="p-4 rounded-xl bg-black border border-zinc-800 text-center hover:border-zinc-700 transition-all">
                 <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Growth</div>
                 <div className="text-lg font-semibold text-green-400">{plan.financials.growth}</div>
               </div>
               <div className="p-4 rounded-xl bg-black border border-zinc-800 text-center hover:border-zinc-700 transition-all">
                 <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Margin</div>
                 <div className="text-lg font-semibold text-zinc-100">{plan.financials.profitMargin}</div>
               </div>
            </div>
          </SectionContainer>
        </div>

        {/* Competitors (Right Column) */}
        <div className="lg:col-span-1">
           <SectionContainer 
            title="Competition" 
            icon={<ShieldIcon className="w-3.5 h-3.5" />}
            sectionKey="Competitors"
            className="h-full"
          >
             <div className="flex flex-col gap-2 mt-1">
              {plan.competitors.map((comp, i) => (
                <div key={i} className="px-3 py-2 bg-black text-zinc-300 rounded-lg text-xs border border-zinc-800 flex items-center gap-2">
                   <div className="w-1 h-1 rounded-full bg-red-500/50"></div>
                  {comp}
                </div>
              ))}
            </div>
          </SectionContainer>
        </div>

        {/* Strategy (Full Width) */}
        <div className="lg:col-span-2">
           <SectionContainer 
            title="Strategic Initiatives" 
            icon={<TargetIcon className="w-3.5 h-3.5" />}
            sectionKey="Strategic Initiatives"
          >
             <div className="space-y-4 mt-1">
              {plan.strategicInitiatives.map((item, i) => (
                <div key={i} className="flex gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-xs font-bold mt-0.5">
                    {i + 1}
                  </div>
                  <div>
                    <strong className="text-zinc-200 text-sm block mb-1">{item.initiative}</strong>
                    <span className="text-xs text-zinc-500 leading-relaxed block">{item.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionContainer>
        </div>

        {/* Stakeholders (Right Column) */}
        <div className="lg:col-span-1 row-span-2">
           <SectionContainer 
            title="Key Decision Makers" 
            icon={<UsersIcon className="w-3.5 h-3.5" />}
            sectionKey="Key Decision Makers"
            className="h-full"
          >
            <div className="space-y-3 mt-1">
              {plan.keyDecisionMakers.map((exec, i) => (
                <div key={i} className="group/card flex items-start gap-3 p-3 rounded-xl bg-black border border-zinc-800 hover:border-zinc-700 transition-all">
                  <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 font-bold text-xs flex-shrink-0 group-hover/card:text-indigo-400 group-hover/card:border-indigo-500/30 transition-colors">
                    {exec.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-medium text-sm text-zinc-200">{exec.name}</div>
                    <div className="text-[10px] text-zinc-500 font-medium mb-1.5 uppercase tracking-wide">{exec.title}</div>
                    <p className="text-[10px] text-zinc-500 leading-tight italic border-l-2 border-zinc-800 pl-2">"{exec.notes}"</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionContainer>
        </div>

        {/* Recommended Approach (Bottom) */}
        <div className="lg:col-span-2">
           <SectionContainer 
            title="Genie Recommendation" 
            icon={<SparklesIcon className="w-3.5 h-3.5" />}
            sectionKey="Recommended Approach"
            className="bg-gradient-to-br from-indigo-900/10 to-purple-900/10 border-indigo-500/20"
          >
            <p className="text-indigo-100/80 font-normal">{plan.recommendedApproach}</p>
          </SectionContainer>
        </div>

      </div>
    </div>
  );
};