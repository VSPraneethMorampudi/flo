
import React, { useState, useRef, useEffect } from 'react';
import { Message, User, Channel, Attachment } from '../types';
import { Send, Bot, Users, Search, Phone, Video, Paperclip, Image as ImageIcon, Smile, X, Plus, Hash, File as FileIcon, ChevronLeft, Sparkles } from 'lucide-react';
import { chatWithAiAssistant } from '../services/aiService';
import { api } from '../lib/api';

interface ChatModuleProps {
  currentUser: User;
  users: User[];
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  activeChatId: string;
  setActiveChatId: React.Dispatch<React.SetStateAction<string>>;
  channels: Channel[];
  setChannels: React.Dispatch<React.SetStateAction<Channel[]>>;
  onRefreshMessages?: () => Promise<void>;
  onAuditChat?: (action: string, details: string) => void;
}

const COMMON_EMOJIS = ["👍", "👎", "😀", "😂", "🥰", "😎", "🤔", "😭", "🚀", "🔥", "🎉", "✅", "❌", "👀", "🙌", "💯", "❤️", "👋", "✨", "💻"];
const QUICK_REPLIES = ["I'm on it!", "Can we sync later?", "Approved.", "Please review.", "Thanks!"];

const getFilePreviewType = (name: string, attType?: string): 'image' | 'video' | 'audio' | 'pdf' | 'file' => {
  if (attType === 'image') return 'image';
  const ext = (name || '').split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(ext)) return 'audio';
  if (ext === 'pdf') return 'pdf';
  return 'file';
};


const ChatModule: React.FC<ChatModuleProps> = ({ currentUser, users, messages, setMessages, activeChatId, setActiveChatId, channels, setChannels, onRefreshMessages, onAuditChat }) => {
  
  const [inputText, setInputText] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const [viewState, setViewState] = useState<'list' | 'chat'>('list'); // Mobile View State
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  
  // Group Creation State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  // Departments for filter (All + unique departments from users)
  const departments = ['All', ...Array.from(new Set(users.map(u => u.department).filter(Boolean))).sort()];

  // Filtered & sorted users: by department, then alphabetically by name
  const filteredUsers = React.useMemo(() => {
    let list = users.filter(u => u.id !== currentUser.id);
    if (departmentFilter !== 'All') {
      list = list.filter(u => u.department === departmentFilter);
    }
    return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  }, [users, currentUser.id, departmentFilter]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Handle Mobile View Switching
  useEffect(() => {
    // If activeChatId changes and it's not default/empty, switch to chat view on mobile
    if (activeChatId) {
        setViewState('chat');
    }
  }, [activeChatId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (viewState === 'chat') {
        scrollToBottom();
    }
  }, [messages, activeChatId, pendingAttachments, viewState]);

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = textOverride || inputText;
    if (!textToSend.trim() && pendingAttachments.length === 0) return;

    const isChannel = activeChatId === 'ai' || channels.some(c => c.id === activeChatId);
    let uploadedAttachments: Attachment[] = [];

    if (pendingAttachments.length > 0 && activeChatId !== 'ai') {
      try {
        for (const att of pendingAttachments) {
          const file = (att as any).file;
          if (file) {
            const fd = new FormData();
            fd.append('file', file);
            const res = await api.postFormData<{ url: string; name: string; size: number }>('/upload/chat', fd);
            uploadedAttachments.push({ id: att.id, type: att.type, url: res.url, name: res.name, size: res.size ? (res.size > 1024 * 1024 ? (res.size / 1024 / 1024).toFixed(2) + ' MB' : (res.size / 1024).toFixed(1) + ' KB') : att.size });
          } else {
            uploadedAttachments.push(att);
          }
        }
      } catch (_) {
        uploadedAttachments = pendingAttachments;
      }
    } else if (activeChatId === 'ai') {
      uploadedAttachments = pendingAttachments;
    }

    const newMessage: Message = {
      id: Date.now().toString(),
      userId: currentUser.id,
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      channelId: isChannel ? activeChatId : undefined,
      recipientId: !isChannel ? activeChatId : undefined,
      attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined
    };

    setMessages(prev => [...prev, newMessage]);
    setInputText('');
    setPendingAttachments([]);
    setShowEmojiPicker(false);

    if (activeChatId !== 'ai') {
      const ch = channels.some(c => c.id === activeChatId);
      try {
        if (ch) {
          await api.post('/chat/messages', { text: textToSend, channelId: activeChatId, attachments: uploadedAttachments });
        } else {
          await api.post('/chat/messages', { text: textToSend, recipientId: activeChatId, attachments: uploadedAttachments });
        }
        onRefreshMessages?.();
      } catch (_) {}
    }

    if (activeChatId === 'ai') {
        onAuditChat?.('Message Sent', 'Sent message to Flowqet AI' + (uploadedAttachments.length > 0 ? ` (${uploadedAttachments.length} attachment${uploadedAttachments.length > 1 ? 's' : ''})` : ''));
        setLoadingAi(true);
        const context = messages
            .filter(m => m.channelId === 'ai')
            .slice(-5)
            .map(m => `${m.userId === currentUser.id ? 'User' : 'AI'}: ${m.text}`)
            .join('\n');
        
        const aiResponse = await chatWithAiAssistant(newMessage.text, context);
        
        setMessages(prev => [...prev, {
            id: Date.now().toString() + 'ai',
            userId: 'ai-bot',
            text: aiResponse,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isAi: true,
            channelId: 'ai'
        }]);
        setLoadingAi(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'file') => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const isImage = file.type.startsWith('image/');
          const newAttachment: Attachment & { file?: File } = {
              id: Date.now().toString(),
              type: isImage ? 'image' : 'file',
              url: URL.createObjectURL(file),
              name: file.name,
              size: file.size > 1024 * 1024 ? (file.size / 1024 / 1024).toFixed(2) + ' MB' : (file.size / 1024).toFixed(1) + ' KB'
          };
          (newAttachment as any).file = file;
          setPendingAttachments(prev => [...prev, newAttachment]);
      }
      e.target.value = '';
  };

  const removeAttachment = (id: string) => {
      setPendingAttachments(prev => prev.filter(a => a.id !== id));
  };

  const createGroup = async () => {
      if (!newGroupName.trim() || selectedGroupMembers.length === 0) return;
      try {
        const created = await api.post<Channel>('/chat/channels', {
          name: newGroupName.trim(),
          members: [...selectedGroupMembers, currentUser.id]
        });
        setChannels(prev => [...prev, created]);
        setActiveChatId(created.id);
        setIsGroupModalOpen(false);
        setNewGroupName('');
        setSelectedGroupMembers([]);
      } catch (_) {}
  };

  const toggleGroupMember = (userId: string) => {
      setSelectedGroupMembers(prev => 
        prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
      );
  };

  const getFilteredMessages = () => {
      if (activeChatId === 'ai') {
          return messages.filter(m => m.channelId === 'ai');
      }
      const activeChannel = channels.find(c => c.id === activeChatId);
      if (activeChannel) {
          return messages.filter(m => m.channelId === activeChatId);
      }
      // Direct Message Logic
      return messages.filter(m => 
        (m.userId === currentUser.id && m.recipientId === activeChatId) || 
        (m.userId === activeChatId && m.recipientId === currentUser.id)
      );
  };

  const getUser = (id: string) => {
    if (id === 'ai-bot') return { name: 'Flowqet AI', avatar: 'https://ui-avatars.com/api/?name=AI&background=0F9D58&color=fff', id: 'ai', status: 'online' };
    if (id === currentUser.id) return currentUser;
    return users.find(u => u.id === id) || { name: 'Unknown', avatar: '', id: 'unknown', status: 'offline' };
  };

  const activeChatInfo = () => {
      if (activeChatId === 'ai') return { name: 'Flowqet AI', type: 'bot', status: 'online' };
      const channel = channels.find(c => c.id === activeChatId);
      if (channel) return { name: channel.name, type: 'channel', status: 'active', members: channel.members?.length ?? 0 };
      const user = getUser(activeChatId);
      return { name: user.name, type: 'dm', status: user.status };
  };

  const chatInfo = activeChatInfo();

  // Search filter for chat list
  const q = searchQuery.trim().toLowerCase();
  const matchesSearch = (name: string, sub?: string) => {
    if (!q) return true;
    return (name || '').toLowerCase().includes(q) || (sub || '').toLowerCase().includes(q);
  };
  const filteredChannels = q ? channels.filter(c => matchesSearch(c.name, `${c.members?.length || 0} members`)) : channels;
  const filteredDmUsers = q ? filteredUsers.filter(u => matchesSearch(u.name, u.designation || '')) : filteredUsers;
  const showAi = !q || matchesSearch('Flowqet Assistant', 'AI');

  return (
    <div className="h-[calc(100vh-100px)] bg-white rounded-3xl shadow-sm border border-gray-100 flex overflow-hidden relative">
      
      {/* Sidebar List - Hidden on Mobile when Chat is active */}
      <div className={`w-full md:w-80 border-r border-gray-100 flex flex-col bg-gray-50/50 absolute md:relative z-10 h-full transition-transform duration-300 ${viewState === 'chat' ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}`}>
        <div className="p-4 border-b border-gray-100 shrink-0 bg-white/80">
            <h2 className="text-lg font-bold text-gray-900 mb-3">Messages</h2>
            <div className="relative mb-2">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input 
                    type="text" 
                    placeholder="Search chats..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 focus:border-indigo-500 rounded-lg text-sm transition-all outline-none"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Team / Department</label>
                <select 
                    value={departmentFilter} 
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 outline-none focus:border-indigo-500"
                >
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>
        </div>
        
        <div className="flex-1 overflow-y-auto scroll-mask-bottom p-3 space-y-6">
            {/* AI Section */}
            {showAi && (
            <div>
                 <div 
                    className={`flex items-center p-3 rounded-xl cursor-pointer transition-all ${activeChatId === 'ai' ? 'bg-white shadow-sm border border-gray-100' : 'hover:bg-gray-100'}`}
                    onClick={() => setActiveChatId('ai')}
                >
                    <div className="w-10 h-10 rounded-full bg-google-green/10 flex items-center justify-center text-google-green">
                        <Bot size={20} />
                    </div>
                    <div className="ml-3">
                        <h3 className="font-bold text-gray-900 text-sm">Flowqet Assistant</h3>
                        <p className="text-[10px] text-gray-500 font-medium">Always here to help</p>
                    </div>
                </div>
            </div>
            )}

            {/* Channels Section */}
            <div>
                <div className="flex justify-between items-center px-2 mb-2">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Channels</h3>
                    <button onClick={() => setIsGroupModalOpen(true)} className="text-gray-400 hover:text-indigo-600"><Plus size={16} /></button>
                </div>
                <div className="space-y-1">
                    {filteredChannels.map(channel => (
                        <div 
                            key={channel.id}
                            className={`flex items-center p-3 rounded-xl cursor-pointer transition-all ${activeChatId === channel.id ? 'bg-white shadow-sm border border-gray-100' : 'hover:bg-gray-100'}`}
                            onClick={() => setActiveChatId(channel.id)}
                        >
                             <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                                <Hash size={20} />
                            </div>
                             <div className="ml-3">
                                <h3 className="font-bold text-gray-900 text-sm">{channel.name}</h3>
                                <p className="text-[10px] text-gray-500 font-medium">{channel.members?.length ?? 0} members</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Direct Messages */}
            <div>
                 <div className="flex justify-between items-center px-2 mb-2">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Direct Messages</h3>
                </div>
                <div className="space-y-1">
                    {filteredDmUsers.map(u => (
                        <div key={u.id} className={`flex items-center p-3 rounded-xl cursor-pointer transition-all ${activeChatId === u.id ? 'bg-white shadow-sm border border-gray-100' : 'hover:bg-gray-100'}`} onClick={() => setActiveChatId(u.id)}>
                             <div className="relative">
                                <img src={u.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name || 'U')} alt={u.name} className="w-10 h-10 rounded-full object-cover" />
                                <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  u.status === 'online' ? 'bg-green-500' : u.status === 'away' ? 'bg-yellow-500' : u.status === 'busy' ? 'bg-red-500' : u.status === 'vacation' ? 'bg-purple-500' : u.status === 'out_of_office' ? 'bg-blue-400' : 'bg-gray-400'
                }`} title={u.status?.replace(/_/g, ' ') || 'Offline'}></div>
                             </div>
                             <div className="ml-3">
                                <h3 className="font-medium text-gray-900 text-sm">{u.name}</h3>
                                <p className="text-[10px] text-gray-500">{u.designation || '—'}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
      </div>

      {/* Chat Area - Moves over on Mobile */}
      <div className={`w-full md:flex-1 flex flex-col bg-[#F9FAFB] absolute md:relative h-full transition-transform duration-300 ${viewState === 'chat' ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}>
        <header className="h-16 md:h-20 bg-white border-b border-gray-100 flex justify-between items-center px-4 md:px-6 shrink-0">
             <div className="flex items-center">
                 {/* Back Button for Mobile */}
                 <button 
                    onClick={() => setViewState('list')}
                    className="md:hidden mr-3 p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full"
                 >
                     <ChevronLeft size={24} />
                 </button>

                 {activeChatId === 'ai' ? (
                     <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-google-green text-white flex items-center justify-center shadow-md shadow-green-200 shrink-0">
                         <Bot size={18} />
                     </div>
                 ) : chatInfo.type === 'channel' ? (
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200 shrink-0">
                        <Hash size={18} />
                    </div>
                 ) : (
                    <img src={getUser(activeChatId).avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(getUser(activeChatId).name || 'U')} className="w-8 h-8 md:w-10 md:h-10 rounded-full shadow-sm shrink-0" alt="User" />
                 )}
                 <div className="ml-3 overflow-hidden">
                     <h3 className="font-bold text-gray-900 truncate">{chatInfo.name}</h3>
                     <span className={`flex items-center text-xs font-medium ${chatInfo.status === 'online' || chatInfo.status === 'active' ? 'text-green-500' : chatInfo.status === 'away' ? 'text-yellow-600' : chatInfo.status === 'busy' ? 'text-red-500' : chatInfo.status === 'vacation' ? 'text-purple-500' : chatInfo.status === 'out_of_office' ? 'text-blue-500' : 'text-gray-400'}`}>
                         <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${chatInfo.status === 'online' || chatInfo.status === 'active' ? 'bg-green-500' : chatInfo.status === 'away' ? 'bg-yellow-500' : chatInfo.status === 'busy' ? 'bg-red-500' : chatInfo.status === 'vacation' ? 'bg-purple-500' : chatInfo.status === 'out_of_office' ? 'bg-blue-400' : 'bg-gray-400'}`}></span>
                         {chatInfo.type === 'channel' ? `${chatInfo.members} Members` : (chatInfo.status as string)?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Offline'}
                     </span>
                 </div>
             </div>
             <div className="flex items-center space-x-1 md:space-x-2 text-gray-400">
                 <button className="hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 hidden sm:block"><Phone size={20} /></button>
                 <button className="hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 hidden sm:block"><Video size={20} /></button>
                 <button className="hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"><Search size={20} /></button>
             </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-mask-y">
            {getFilteredMessages().map((msg) => {
                const isMe = msg.userId === currentUser.id;
                const user = getUser(msg.userId);
                return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[85%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                            {!isMe && (
                                <img src={user.avatar || 'https://ui-avatars.com/api/?name=AI'} alt="avatar" className="w-6 h-6 md:w-8 md:h-8 rounded-full shadow-sm mt-1 border border-white shrink-0" />
                            )}
                            <div className={`mx-2 md:mx-3 ${isMe ? 'items-end' : 'items-start'} flex flex-col min-w-0`}>
                                <div className={`p-1 rounded-2xl shadow-sm ${
                                    isMe 
                                    ? 'bg-indigo-600 text-white rounded-br-none' 
                                    : msg.isAi 
                                        ? 'bg-white border border-green-100 text-gray-800 rounded-bl-none shadow-green-100/50'
                                        : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                                }`}>
                                   {msg.attachments && msg.attachments.length > 0 && (
                                       <div className="p-2 space-y-2">
                                           {msg.attachments.map(att => {
                                             const previewType = getFilePreviewType(att.name, att.type);
                                             const url = att.url.startsWith('blob:') ? att.url : (att.url.startsWith('/') ? att.url : `/${att.url}`);
                                             return (
                                               <div key={att.id} className="rounded-lg overflow-hidden">
                                                 {previewType === 'image' || att.type === 'image' ? (
                                                   <a href={url} target="_blank" rel="noopener noreferrer" className="block">
                                                     <img src={url} alt={att.name} className="rounded-lg max-w-full h-auto max-h-60 object-cover hover:opacity-90 transition-opacity" />
                                                   </a>
                                                 ) : previewType === 'video' ? (
                                                   <video src={url} controls className="rounded-lg max-w-full max-h-60" />
                                                 ) : previewType === 'audio' ? (
                                                   <div className="p-2 bg-black/5 rounded-lg">
                                                     <audio src={url} controls className="w-full max-w-xs" />
                                                     <p className="text-xs text-gray-600 mt-1 truncate">{att.name}</p>
                                                   </div>
                                                 ) : previewType === 'pdf' ? (
                                                   <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                                                     <FileIcon size={24} className="mr-2 text-red-600" />
                                                     <div>
                                                       <p className="text-sm font-medium text-gray-900 truncate max-w-[180px]">{att.name}</p>
                                                       <p className="text-xs text-gray-500">Click to open PDF</p>
                                                     </div>
                                                   </a>
                                                 ) : (
                                                   <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center p-3 bg-black/5 rounded-lg hover:bg-black/10 transition-colors">
                                                     <FileIcon size={24} className="mr-2 text-gray-600" />
                                                     <div>
                                                       <p className="text-sm font-medium text-gray-900 truncate max-w-[180px]">{att.name}</p>
                                                       {att.size && <p className="text-xs text-gray-500">{att.size}</p>}
                                                     </div>
                                                   </a>
                                                 )}
                                               </div>
                                             );
                                           })}
                                       </div>
                                   )}
                                   {msg.text && (
                                       <div className="px-3 py-2 md:px-4 md:py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap">
                                            {msg.isAi ? (
                                                <div className="prose prose-sm max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: msg.text.replace(/\n/g, '<br/>') }} />
                                            ) : msg.text}
                                       </div>
                                   )}
                                </div>
                                <span className="text-[10px] text-gray-400 mt-1 font-medium">{user.name} • {msg.timestamp}</span>
                            </div>
                        </div>
                    </div>
                );
            })}
             {loadingAi && (
                <div className="flex justify-start">
                     <div className="flex items-center bg-white px-4 py-3 rounded-2xl rounded-bl-none shadow-sm border border-gray-100">
                        <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
        </div>

        {/* Quick Replies */}
        <div className="px-4 py-2 overflow-x-auto whitespace-nowrap scrollbar-hide">
            {QUICK_REPLIES.map((reply, index) => (
                <button
                    key={index}
                    onClick={() => handleSendMessage(reply)}
                    className="inline-block px-3 py-1.5 bg-white border border-gray-200 rounded-full text-xs text-gray-600 font-medium hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 mr-2 transition-colors shadow-sm"
                >
                    {reply}
                </button>
            ))}
        </div>

        {/* Pending Attachments Preview */}
        {pendingAttachments.length > 0 && (
            <div className="absolute bottom-20 left-6 right-6 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-2xl p-3 flex gap-3 overflow-x-auto shadow-lg z-10 animate-fade-in-up">
                {pendingAttachments.map(att => {
                  const previewType = getFilePreviewType(att.name, att.type);
                  return (
                    <div key={att.id} className="relative group flex-shrink-0">
                        {previewType === 'image' ? (
                            <img src={att.url} alt="preview" className="h-20 w-20 object-cover rounded-xl border border-gray-200" />
                        ) : previewType === 'video' ? (
                            <video src={att.url} className="h-20 w-20 object-cover rounded-xl border border-gray-200" muted />
                        ) : previewType === 'audio' ? (
                            <div className="h-20 w-20 flex flex-col items-center justify-center bg-purple-50 rounded-xl border border-gray-200">
                                <FileIcon size={20} className="text-purple-600 mb-1" />
                                <span className="text-[8px] text-gray-600 truncate w-16 text-center">{att.name}</span>
                            </div>
                        ) : previewType === 'pdf' ? (
                            <div className="h-20 w-20 flex flex-col items-center justify-center bg-red-50 rounded-xl border border-gray-200">
                                <FileIcon size={20} className="text-red-600 mb-1" />
                                <span className="text-[8px] text-gray-600 truncate w-16 text-center">{att.name}</span>
                            </div>
                        ) : (
                            <div className="h-20 w-20 flex flex-col items-center justify-center bg-gray-100 rounded-xl border border-gray-200">
                                <FileIcon size={24} className="text-gray-500 mb-1" />
                                <span className="text-[8px] text-gray-500 truncate w-16 text-center">{att.name}</span>
                            </div>
                        )}
                        <button 
                            onClick={() => removeAttachment(att.id)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                        >
                            <X size={12} />
                        </button>
                    </div>
                  );
                })}
            </div>
        )}

        {/* Emoji Picker */}
        {showEmojiPicker && (
            <div className="absolute bottom-20 left-6 bg-white rounded-2xl shadow-xl border border-gray-100 p-4 w-64 z-20 animate-fade-in-up">
                <div className="grid grid-cols-5 gap-2">
                    {COMMON_EMOJIS.map(emoji => (
                        <button 
                            key={emoji} 
                            onClick={() => setInputText(prev => prev + emoji)}
                            className="text-2xl hover:bg-gray-100 p-1 rounded-lg transition-colors"
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </div>
        )}

        <div className="p-4 bg-white border-t border-gray-100 relative z-20 pb-safe">
            <div className="flex items-end bg-gray-50 rounded-2xl px-2 py-2 border border-gray-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                <div className="flex items-center pb-2 pl-2 space-x-1 sm:space-x-2">
                    <button onClick={() => fileInputRef.current?.click()} className="text-gray-400 hover:text-indigo-600 transition-colors p-1.5 hover:bg-white rounded-lg"><Paperclip size={20} /></button>
                    <button onClick={() => imageInputRef.current?.click()} className="text-gray-400 hover:text-indigo-600 transition-colors p-1.5 hover:bg-white rounded-lg"><ImageIcon size={20} /></button>
                    <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`text-gray-400 hover:text-indigo-600 transition-colors p-1.5 hover:bg-white rounded-lg ${showEmojiPicker ? 'text-indigo-600 bg-white shadow-sm' : ''}`}><Smile size={20} /></button>
                </div>
                
                <input type="file" ref={fileInputRef} hidden onChange={(e) => handleFileUpload(e, 'file')} />
                <input type="file" ref={imageInputRef} hidden accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} />

                <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={(e) => {
                        if(e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    placeholder={`Message...`}
                    rows={1}
                    className="flex-1 bg-transparent border-none outline-none text-gray-900 placeholder-gray-400 py-3 px-3 resize-none max-h-32 text-sm md:text-base"
                    style={{ minHeight: '44px' }}
                />
                <button 
                    onClick={() => handleSendMessage()}
                    disabled={!inputText.trim() && pendingAttachments.length === 0}
                    className={`mb-1 mr-1 p-2.5 rounded-xl transition-all ${
                        inputText.trim() || pendingAttachments.length > 0
                        ? activeChatId === 'ai' ? 'bg-google-green text-white shadow-lg shadow-green-200 hover:bg-green-600' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700' 
                        : 'bg-gray-200 text-gray-400'
                    }`}
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
      </div>

      {/* Group Creation Modal */}
      {isGroupModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setIsGroupModalOpen(false)}>
              <div className="bg-white rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                      <h2 className="text-xl font-bold text-gray-900">Create New Channel</h2>
                      <button onClick={() => setIsGroupModalOpen(false)}><X size={24} className="text-gray-400" /></button>
                  </div>
                  <div className="p-6 space-y-6">
                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Channel Name</label>
                          <input 
                            type="text" 
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="e.g. Marketing Team"
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Add Members</label>
                          <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-100 rounded-xl p-2 bg-gray-50/50">
                              {filteredUsers.map(user => (
                                  <div 
                                    key={user.id} 
                                    onClick={() => toggleGroupMember(user.id)}
                                    className={`flex items-center p-2 rounded-lg cursor-pointer transition-colors ${selectedGroupMembers.includes(user.id) ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-gray-100 border border-transparent'}`}
                                  >
                                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center mr-3 ${selectedGroupMembers.includes(user.id) ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300 bg-white'}`}>
                                          {selectedGroupMembers.includes(user.id) && <Plus size={14} className="text-white" />}
                                      </div>
                                      <img src={user.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || 'U')} className="w-8 h-8 rounded-full mr-3" alt={user.name} />
                                      <div>
                                        <span className="text-sm font-medium text-gray-900">{user.name}</span>
                                        {user.designation && <span className="block text-xs text-gray-500">{user.designation}</span>}
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>
                  <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
                      <button 
                        onClick={createGroup}
                        disabled={!newGroupName.trim() || selectedGroupMembers.length === 0}
                        className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                          Create Channel
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default ChatModule;
