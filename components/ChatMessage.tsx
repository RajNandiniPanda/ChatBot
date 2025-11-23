import React, { useState, useEffect } from 'react';
import { Message } from '../types';
import { UserIcon, ExternalLinkIcon, IntelGenieIcon, EditIcon } from './Icons';

interface ChatMessageProps {
  message: Message;
  onEdit?: (id: string, newText: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onEdit }) => {
  const isUser = message.role === 'user';
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(message.text);

  useEffect(() => {
    setEditedText(message.text);
  }, [message.text]);

  const handleSave = () => {
    if (editedText.trim() !== message.text) {
      onEdit?.(message.id, editedText);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedText(message.text);
    setIsEditing(false);
  };

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group animate-fade-in-up`}>
      <div className={`flex max-w-[90%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-4`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isUser 
                ? 'bg-zinc-800 text-zinc-400 border border-zinc-700/50' 
                : 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-900/20'
        }`}>
          {isUser ? <UserIcon className="w-4 h-4" /> : <IntelGenieIcon className="w-4 h-4" />}
        </div>

        {/* Content Container */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} w-full`}>
          
          {/* Edit Mode */}
          {isEditing ? (
            <div className={`w-full min-w-[340px] p-3 rounded-2xl bg-[#09090b] border border-indigo-500/30 shadow-xl flex flex-col gap-2`}>
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full bg-black/50 text-zinc-200 text-sm p-3 rounded-xl border border-zinc-800 focus:ring-1 focus:ring-indigo-500 outline-none resize-none min-h-[80px]"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button 
                  onClick={handleCancel}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-lg shadow-indigo-900/20"
                >
                  Save & Regenerate
                </button>
              </div>
            </div>
          ) : (
            /* Message Bubble */
            <div className={`relative group/bubble px-5 py-3.5 rounded-2xl text-[14px] leading-relaxed tracking-wide font-light
              ${isUser 
                ? 'bg-zinc-800/50 text-zinc-100 rounded-tr-none border border-zinc-700/50' 
                : 'text-zinc-300 rounded-tl-none'
              }`}>
              
              <div className="whitespace-pre-wrap">
                  {message.text}
              </div>

              {/* Edit Icon Trigger (Only for User messages) */}
              {isUser && !message.isTyping && onEdit && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="absolute -left-10 top-2 p-2 text-zinc-600 hover:text-indigo-400 opacity-0 group-hover/bubble:opacity-100 transition-all rounded-full hover:bg-zinc-800/50"
                  title="Edit message"
                >
                  <EditIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Citations / Grounding */}
          {!isUser && message.groundingChunks && message.groundingChunks.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 pl-1">
              {message.groundingChunks.map((chunk, idx) => {
                if (!chunk.web?.uri) return null;
                return (
                  <a 
                    key={idx}
                    href={chunk.web.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-500 bg-zinc-900 hover:bg-zinc-800 hover:text-indigo-400 px-3 py-1.5 rounded-full transition-all border border-zinc-800 hover:border-indigo-500/20"
                  >
                    <ExternalLinkIcon className="w-2.5 h-2.5" />
                    <span className="max-w-[160px] truncate">{chunk.web.title || "Source"}</span>
                  </a>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};