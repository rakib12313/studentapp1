import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Resource, UserProfile } from '../types';
import { Search, FileText, Image as ImageIcon, Lock, Download, Eye, X, Loader2, Bookmark, BookmarkCheck, FolderOpen, Trash2, ArrowUpAZ, ArrowDownAZ, LayoutGrid, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw, CheckCircle, AlertCircle, ShieldAlert } from 'lucide-react';

interface FilterChipProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
  icon?: any;
}

const FilterChip: React.FC<FilterChipProps> = ({ label, isActive, onClick, icon: Icon }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 flex items-center whitespace-nowrap border touch-manipulation
      ${isActive
        ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200/50 dark:shadow-none transform scale-105' 
        : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-gray-300 dark:hover:border-slate-600'}`}
  >
    {Icon && <Icon className="w-3.5 h-3.5 mr-2" />}
    {label}
  </button>
);

interface ResourceLibraryProps {
    user: UserProfile;
    resources: Resource[];
    onResourceViewed?: () => void;
    globalSearchTerm?: string;
}

const ResourceLibrary: React.FC<ResourceLibraryProps> = ({ user, resources, onResourceViewed, globalSearchTerm }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [activeType, setActiveType] = useState<'all' | 'pdf' | 'image'>('all');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'library' | 'saved'>('library');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  const [viewingResource, setViewingResource] = useState<Resource | null>(null);
  const [isFiltering, setIsFiltering] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Image Zoom State
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Toast State
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  const modalContentRef = useRef<HTMLDivElement>(null);

  // Load saved resources
  useEffect(() => {
    const saved = localStorage.getItem('lms_saved_resources');
    if (saved) {
        try {
            setSavedIds(JSON.parse(saved));
        } catch (e) {
            console.error("Failed to parse saved resources", e);
        }
    }
  }, []);

  // Sync Global Search Term
  useEffect(() => {
    if (typeof globalSearchTerm === 'string') {
        setSearchTerm(globalSearchTerm);
    }
  }, [globalSearchTerm]);

  useEffect(() => {
    setIsFiltering(true);
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setIsFiltering(false);
    }, 400); 

    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Handle ESC key to close modal
  useEffect(() => {
      const handleEsc = (e: KeyboardEvent) => {
          if (e.key === 'Escape') setViewingResource(null);
      };
      if (viewingResource) {
          window.addEventListener('keydown', handleEsc);
          document.body.style.overflow = 'hidden'; // Prevent background scrolling
      }
      return () => {
          window.removeEventListener('keydown', handleEsc);
          document.body.style.overflow = '';
      };
  }, [viewingResource]);

  // Monitor Fullscreen State
  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Reset Zoom when resource changes
  useEffect(() => {
      setZoomLevel(1);
      setPanPosition({ x: 0, y: 0 });
  }, [viewingResource]);

  // Toast Timer
  useEffect(() => {
      if (toast) {
          const timer = setTimeout(() => setToast(null), 3000);
          return () => clearTimeout(timer);
      }
  }, [toast]);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(resources.map(r => r.category))).sort()];
  }, [resources]);

  const filteredAndSortedResources = useMemo(() => {
    // 1. Filter by Class/Division FIRST (Security)
    let res = resources.filter(r => {
        // If no target class is set, it's public/global
        if (!r.targetClass) return true;

        // If target class is set, it MUST match user's assigned class
        if (r.targetClass !== user.assignedClass) return false;

        // If target division is set, it MUST match user's assigned division
        // (Note: If targetDivision is empty, it means "All divisions in this class")
        if (r.targetDivision && r.targetDivision !== user.assignedDivision) return false;

        return true;
    });

    // 2. Tab Filter
    if (activeTab === 'saved') {
        res = res.filter(r => savedIds.includes(r.id));
    }

    // 3. Search & Filters
    res = res.filter(r => {
      const matchesSearch = r.title.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) || 
                            r.category.toLowerCase().includes(debouncedSearchTerm.toLowerCase());
      const matchesType = activeType === 'all' || r.type === activeType;
      const matchesCategory = activeCategory === 'All' || r.category === activeCategory;
      
      return matchesSearch && matchesType && matchesCategory;
    });

    // 4. Sorting
    return res.sort((a, b) => {
        const titleA = a.title.toLowerCase();
        const titleB = b.title.toLowerCase();
        return sortOrder === 'asc' ? titleA.localeCompare(titleB) : titleB.localeCompare(titleA);
    });
  }, [debouncedSearchTerm, activeType, activeCategory, activeTab, savedIds, resources, sortOrder, user.assignedClass, user.assignedDivision]);

  const toggleSave = (id: string, e?: React.MouseEvent) => {
    if(e) e.stopPropagation();
    const newSaved = savedIds.includes(id) 
      ? savedIds.filter(sid => sid !== id)
      : [...savedIds, id];
    setSavedIds(newSaved);
    localStorage.setItem('lms_saved_resources', JSON.stringify(newSaved));
  };

  const handleView = (resource: Resource) => {
      setViewingResource(resource);
      setPreviewLoading(true);
      if(onResourceViewed) onResourceViewed();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        // Try to fullscreen the modal content wrapper first
        const element = modalContentRef.current || document.documentElement;
        if (element.requestFullscreen) {
            element.requestFullscreen().catch(e => console.error(e));
        }
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen().catch(e => console.error(e));
        }
    }
  };

  const handleDownload = async (resource: Resource, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (downloadingId === resource.id) return;

    setDownloadingId(resource.id);

    try {
      const response = await fetch(resource.url);
      if (!response.ok) throw new Error('Network response was not ok');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      
      // Smart extension detection
      let extension = resource.type === 'pdf' ? '.pdf' : '.jpg';
      try {
          const urlParts = resource.url.split('/');
          const fileNameFromUrl = urlParts[urlParts.length - 1].split('?')[0]; // Remove query params
          if (fileNameFromUrl.includes('.')) {
              extension = '.' + fileNameFromUrl.split('.').pop();
          }
      } catch (err) {
          // Fallback to default extension logic
      }

      const filename = resource.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() + extension;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      setToast({ message: "Resource downloaded successfully", type: 'success' });
    } catch (error) {
      console.error("Download error:", error);
      setToast({ message: "Download failed. Opening in new tab.", type: 'error' });
      // Fallback
      window.open(resource.url, '_blank');
    } finally {
      setDownloadingId(null);
    }
  };

  // Check download permission logic
  // Checks both 'canDownload' (Admin app might use this) and 'downloadable'
  const isDownloadable = (r: Resource) => {
      if (r.canDownload === false) return false;
      if (r.downloadable === false) return false;
      return true;
  };

  // Zoom Handlers
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.5, 4));
  const handleZoomOut = () => {
      setZoomLevel(prev => {
          const newZoom = Math.max(prev - 0.5, 1);
          if (newZoom === 1) setPanPosition({ x: 0, y: 0 }); // Reset pan if zoomed out fully
          return newZoom;
      });
  };
  const handleResetZoom = () => {
      setZoomLevel(1);
      setPanPosition({ x: 0, y: 0 });
  };

  // Pan Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
      if (zoomLevel > 1) {
          setIsDragging(true);
          setDragStart({ x: e.clientX - panPosition.x, y: e.clientY - panPosition.y });
      }
  };
  const handleMouseMove = (e: React.MouseEvent) => {
      if (isDragging && zoomLevel > 1) {
          e.preventDefault();
          setPanPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      }
  };
  const handleMouseUp = () => setIsDragging(false);

  return (
    <div className="space-y-6 animate-fade-in pb-20 relative">
      
      {/* Toast Notification */}
      {/* z-index increased to 110 to appear above the modal (z-100) */}
      {toast && (
          <div className={`fixed top-24 right-6 z-[110] p-4 rounded-xl shadow-2xl flex items-center animate-slide-left border backdrop-blur-md
            ${toast.type === 'success' ? 'bg-green-50/90 text-green-700 border-green-200' : 'bg-red-50/90 text-red-700 border-red-200'}`}>
              {toast.type === 'success' ? <CheckCircle className="w-5 h-5 mr-2" /> : <AlertCircle className="w-5 h-5 mr-2" />}
              <span className="font-bold text-sm">{toast.message}</span>
          </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-800 dark:text-white tracking-tight flex items-center gap-3">
                  <LayoutGrid className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                  Resource Library
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm md:text-base ml-1">
                Access study materials, references, and notes.
              </p>
            </div>
            
            {/* Tabs - Styled as Top Nav Bar */}
            <div className="bg-white dark:bg-slate-800 p-1.5 rounded-2xl flex gap-1 self-start md:self-auto shadow-sm border border-gray-100 dark:border-slate-700">
                <button 
                    onClick={() => setActiveTab('library')}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'library' 
                        ? 'bg-indigo-600 text-white shadow-md' 
                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                >
                    <FolderOpen className="w-4 h-4" />
                    All Resources
                </button>
                <button 
                    onClick={() => setActiveTab('saved')}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'saved' 
                        ? 'bg-orange-500 text-white shadow-md' 
                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                >
                    <Bookmark className="w-4 h-4" />
                    Saved
                    <span className={`text-xs px-1.5 py-0.5 rounded-md ml-1 ${activeTab === 'saved' ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-slate-600 text-gray-600 dark:text-gray-300'}`}>
                        {savedIds.length}
                    </span>
                </button>
            </div>
          </div>

          {/* Search & Sort Controls */}
          <div className="sticky top-0 z-30 bg-gray-50/95 dark:bg-slate-900/95 backdrop-blur-md py-4 -mx-4 px-4 md:mx-0 md:px-0 space-y-4 transition-colors">
            <div className="flex gap-3">
                <div className="relative group flex-1">
                    <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                    type="text"
                    placeholder={activeTab === 'saved' ? "Search saved items..." : "Search resources..."}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-10 py-3.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-sm focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900 focus:border-indigo-500 outline-none transition-all placeholder:text-gray-400 text-base text-gray-800 dark:text-white"
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3 top-3.5 p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-600 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                    {isFiltering && !searchTerm && <div className="absolute right-4 top-3.5"><Loader2 className="w-5 h-5 animate-spin text-indigo-500" /></div>}
                </div>
                
                <button
                    onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl px-4 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm min-w-[3rem]"
                    title="Toggle Sort Order"
                >
                    {sortOrder === 'asc' ? <ArrowUpAZ className="w-5 h-5" /> : <ArrowDownAZ className="w-5 h-5" />}
                </button>
            </div>

            <div className="flex flex-col gap-3">
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar no-scrollbar items-center touch-pan-x">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 hidden md:block">Type:</span>
                    <FilterChip label="All" isActive={activeType === 'all'} onClick={() => setActiveType('all')} />
                    <FilterChip label="PDFs" icon={FileText} isActive={activeType === 'pdf'} onClick={() => setActiveType('pdf')} />
                    <FilterChip label="Images" icon={ImageIcon} isActive={activeType === 'image'} onClick={() => setActiveType('image')} />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar no-scrollbar items-center touch-pan-x">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 hidden md:block">Topic:</span>
                    {categories.map(cat => (
                        <FilterChip 
                            key={cat} 
                            label={cat} 
                            isActive={activeCategory === cat} 
                            onClick={() => setActiveCategory(cat)} 
                        />
                    ))}
                </div>
            </div>
          </div>
      </div>

      {/* Resource Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredAndSortedResources.length > 0 ? (
            filteredAndSortedResources.map((resource) => {
                const isSaved = savedIds.includes(resource.id);
                // Determine download availability
                const canDownload = isDownloadable(resource);

                return (
                    <div key={resource.id} className="group bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col touch-manipulation">
                        <div className="h-44 bg-gray-100 dark:bg-slate-700 relative overflow-hidden flex-shrink-0">
                            {resource.type === 'image' ? (
                                <img src={resource.url} alt={resource.title} loading="lazy" className="w-full h-full object-cover transition duration-700 group-hover:scale-110" />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-indigo-50 dark:bg-indigo-900/20 text-indigo-300 dark:text-indigo-400 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/30 transition-colors">
                                    <div className="bg-white/50 dark:bg-black/10 p-4 rounded-full mb-3 backdrop-blur-sm shadow-sm">
                                         <FileText className="h-10 w-10" />
                                    </div>
                                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">PDF Document</span>
                                </div>
                            )}
                            
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            
                            <div className="absolute top-3 right-3 flex gap-2 z-10">
                                {resource.isProtected && (
                                    <div className="bg-white/90 backdrop-blur text-gray-800 p-1.5 rounded-lg shadow-sm" title="Protected Content">
                                        <Lock className="w-3.5 h-3.5" />
                                    </div>
                                )}
                                {!canDownload && (
                                    <div className="bg-red-500/90 backdrop-blur text-white p-1.5 rounded-lg shadow-sm flex items-center gap-1 px-2" title="View Only - Download Disabled">
                                        <ShieldAlert className="w-3.5 h-3.5" />
                                        <span className="text-[10px] font-bold">View Only</span>
                                    </div>
                                )}
                                <button 
                                    onClick={(e) => toggleSave(resource.id, e)}
                                    className={`p-1.5 rounded-lg shadow-sm transition-all duration-300 ${isSaved ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-white/90 text-gray-500 hover:text-orange-500 hover:bg-white'}`}
                                    title={isSaved ? "Remove from Saved" : "Save for Offline"}
                                >
                                    {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 fill-current" /> : <Bookmark className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>
                        
                        <div className="p-5 flex flex-col flex-grow">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 rounded-full uppercase tracking-wide">
                                    {resource.category}
                                </span>
                                <span className="text-[10px] text-gray-400 font-bold bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded-md uppercase">{resource.type}</span>
                            </div>
                            
                            <h3 className="font-bold text-gray-800 dark:text-gray-100 text-base mb-4 line-clamp-2 leading-tight h-10" title={resource.title}>{resource.title}</h3>
                            
                            <div className="mt-auto flex gap-2 pt-2">
                                <button 
                                    onClick={() => handleView(resource)}
                                    onContextMenu={(e) => e.preventDefault()}
                                    className="flex-1 bg-gray-900 dark:bg-slate-900 dark:border dark:border-slate-600 hover:bg-indigo-600 dark:hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center touch-manipulation shadow-lg shadow-gray-200 dark:shadow-none hover:shadow-indigo-200 dark:hover:shadow-indigo-900/30 group-hover/btn:translate-y-0"
                                >
                                    <Eye className="w-4 h-4 mr-2" /> {canDownload ? 'Preview' : 'View'}
                                </button>
                                
                                {activeTab === 'saved' ? (
                                    <button 
                                        onClick={() => toggleSave(resource.id)}
                                        className="px-3 py-2 border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl transition-colors flex items-center justify-center"
                                        title="Remove from Saved"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                ) : canDownload && (
                                    <button
                                        onClick={(e) => handleDownload(resource, e)}
                                        disabled={downloadingId === resource.id}
                                        className={`px-3 py-2 border rounded-xl transition-all flex items-center justify-center touch-manipulation
                                            ${downloadingId === resource.id 
                                                ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 cursor-wait' 
                                                : 'border-gray-200 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300'}`}
                                        title={downloadingId === resource.id ? "Downloading..." : "Download"}
                                    >
                                        {downloadingId === resource.id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Download className="w-4 h-4" />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })
        ) : (
            <div className="col-span-full py-20 text-center animate-fade-in">
                <div className="w-24 h-24 bg-gray-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-6">
                    {activeTab === 'saved' ? <Bookmark className="w-10 h-10 text-gray-300" /> : <Search className="w-10 h-10 text-gray-300" />}
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{activeTab === 'saved' ? 'No saved resources' : 'No resources found'}</h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                    {activeTab === 'saved' 
                        ? 'Your saved collection is empty. Browse the library to add items here.' 
                        : 'No resources found matching your filters (Class/Division restrictions may apply).'}
                </p>
                {(searchTerm || activeCategory !== 'All' || activeType !== 'all') && (
                    <button 
                        onClick={() => { setSearchTerm(''); setActiveCategory('All'); setActiveType('all'); }}
                        className="mt-6 text-indigo-600 dark:text-indigo-400 font-bold hover:underline bg-indigo-50 dark:bg-indigo-900/20 px-6 py-2 rounded-full transition-colors"
                    >
                        Clear all filters
                    </button>
                )}
            </div>
        )}
      </div>

      {viewingResource && (
        <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl animate-fade-in flex flex-col h-[100dvh] w-screen" role="dialog" aria-modal="true">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 md:px-6 md:py-4 border-b border-white/10 bg-black/40 z-20 shrink-0 shadow-xl">
                <div className="flex items-center overflow-hidden mr-4">
                    <div className="p-2.5 bg-white/10 rounded-xl mr-3 hidden md:block backdrop-blur-md">
                        {viewingResource.type === 'pdf' ? <FileText className="w-6 h-6 text-indigo-400" /> : <ImageIcon className="w-6 h-6 text-purple-400" />}
                    </div>
                    <div className="flex flex-col">
                        <h3 className="text-white font-bold text-base md:text-lg truncate max-w-[200px] md:max-w-md leading-tight">{viewingResource.title}</h3>
                        <span className="text-xs text-gray-400 flex items-center mt-0.5">
                            <span className="bg-white/10 px-1.5 py-0.5 rounded text-[10px] mr-2 uppercase tracking-wide font-semibold">{viewingResource.category}</span>
                            {viewingResource.isProtected && <span className="text-red-400 flex items-center"><Lock className="w-3 h-3 mr-0.5" /> Protected</span>}
                        </span>
                    </div>
                </div>

                <div className="flex items-center space-x-2 md:space-x-3">
                    {/* Fullscreen Button - Restored Feature */}
                    <button 
                        onClick={toggleFullscreen}
                        className="p-2.5 md:px-4 md:py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all flex items-center font-bold text-sm"
                        title="Toggle Fullscreen"
                    >
                        {isFullscreen ? <Minimize2 className="w-5 h-5 md:mr-2" /> : <Maximize2 className="w-5 h-5 md:mr-2" />}
                        <span className="hidden md:inline">{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                    </button>

                     {/* Zoom Controls for Images */}
                    {viewingResource.type === 'image' && (
                        <div className="hidden md:flex items-center bg-white/10 rounded-lg mr-2 border border-white/10">
                            <button onClick={handleZoomOut} className="p-2 hover:bg-white/10 text-white rounded-l-lg transition-colors" title="Zoom Out">
                                <ZoomOut className="w-4 h-4" />
                            </button>
                            <span className="px-2 text-xs font-mono text-gray-300 w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
                            <button onClick={handleZoomIn} className="p-2 hover:bg-white/10 text-white transition-colors" title="Zoom In">
                                <ZoomIn className="w-4 h-4" />
                            </button>
                            <div className="w-px h-4 bg-white/10 mx-1"></div>
                            <button onClick={handleResetZoom} className="p-2 hover:bg-white/10 text-white rounded-r-lg transition-colors" title="Reset Zoom">
                                <RotateCcw className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {isDownloadable(viewingResource) && (
                         <button
                            onClick={() => handleDownload(viewingResource)}
                            disabled={downloadingId === viewingResource.id}
                            className="p-2.5 md:px-4 md:py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all hover:-translate-y-0.5 flex items-center font-semibold shadow-lg shadow-indigo-500/20 disabled:opacity-70 disabled:cursor-wait text-sm"
                            title={downloadingId === viewingResource.id ? "Downloading..." : "Download"}
                        >
                             {downloadingId === viewingResource.id ? (
                                <Loader2 className="w-5 h-5 md:mr-2 animate-spin" />
                            ) : (
                                <Download className="w-5 h-5 md:mr-2" />
                            )}
                            <span className="hidden md:inline">
                                {downloadingId === viewingResource.id ? 'Downloading...' : 'Download'}
                            </span>
                        </button>
                    )}
                    <button
                        onClick={() => setViewingResource(null)}
                        className="p-2.5 md:px-4 md:py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all hover:rotate-90 duration-300 flex items-center font-bold text-sm"
                        title="Close (Esc)"
                    >
                        <X className="w-5 h-5 md:mr-2" />
                        <span className="hidden md:inline">Close</span>
                    </button>
                </div>
            </div>

            {/* Modal Content Area */}
            <div className="flex-grow flex items-center justify-center p-0 md:p-8 overflow-hidden relative w-full h-full bg-black/50" ref={modalContentRef}>
                {previewLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10 pointer-events-none">
                        <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
                        <p className="text-sm font-medium animate-pulse">Loading content...</p>
                    </div>
                )}
                
                <div 
                    className={`relative w-full h-full flex items-center justify-center transition-opacity duration-500 ${previewLoading ? 'opacity-0' : 'opacity-100'}`}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    style={{ cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
                >
                    {viewingResource.type === 'image' ? (
                        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                             <img
                                src={viewingResource.url}
                                alt={viewingResource.title}
                                className="transition-transform duration-100 ease-out origin-center"
                                style={{ 
                                    transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: 'contain'
                                }}
                                onLoad={() => setPreviewLoading(false)}
                                onError={() => setPreviewLoading(false)}
                                draggable={false}
                                onContextMenu={(e) => e.preventDefault()}
                            />
                        </div>
                    ) : (
                        <div className="w-full h-full max-w-7xl bg-white md:rounded-xl shadow-2xl overflow-hidden relative border border-white/20">
                             <object
                                data={viewingResource.url}
                                type="application/pdf"
                                className="w-full h-full border-0"
                                onLoad={() => setPreviewLoading(false)}
                                onError={() => setPreviewLoading(false)}
                            >
                                <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-gray-50 relative">
                                    <p className="text-gray-500 mb-4 z-10 relative">Unable to preview PDF directly.</p>
                                    
                                    {/* Fallback to Google Docs Viewer if native embed fails */}
                                    {/* IMPORTANT: Added absolute overlay to block the 'Pop-out' button seen in screenshot */}
                                    <div className="relative w-full h-full border-0 absolute inset-0">
                                         <div className="absolute top-0 right-0 w-16 h-16 z-30 bg-transparent" title="Pop-out disabled by policy"></div>
                                         <iframe 
                                            src={`https://docs.google.com/viewer?url=${encodeURIComponent(viewingResource.url)}&embedded=true`}
                                            className="w-full h-full border-0"
                                            title="PDF Viewer Fallback"
                                        />
                                    </div>
                                </div>
                            </object>
                        </div>
                    )}
                </div>
                
                {/* Mobile Zoom Controls Overlay */}
                {viewingResource.type === 'image' && (
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 md:hidden bg-black/60 backdrop-blur-md p-2 rounded-full border border-white/10 z-20">
                         <button onClick={handleZoomOut} className="p-3 bg-white/10 rounded-full text-white active:bg-white/20">
                            <ZoomOut className="w-5 h-5" />
                        </button>
                        <button onClick={handleResetZoom} className="px-3 text-white font-bold text-sm">
                            {Math.round(zoomLevel * 100)}%
                        </button>
                        <button onClick={handleZoomIn} className="p-3 bg-white/10 rounded-full text-white active:bg-white/20">
                            <ZoomIn className="w-5 h-5" />
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default ResourceLibrary;