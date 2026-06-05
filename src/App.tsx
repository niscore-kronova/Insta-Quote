import React, { useState, useEffect } from "react";
import { 
  Upload, 
  Settings, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  Plus, 
  ChevronRight, 
  RefreshCw, 
  Check, 
  Eye, 
  AlertCircle, 
  Database, 
  Mail, 
  ArrowRight,
  Sparkles,
  Layers,
  Wrench,
  Printer,
  Hammer,
  DollarSign,
  Scale,
  X,
  Copy
} from "lucide-react";
import { SMEConfiguration, QuoteRequest, QuoteLineItem, IndustryType } from "./types";

export default function App() {
  // Core application states
  const [smeConfigs, setSmeConfigs] = useState<SMEConfiguration[]>([]);
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [activeQuoteDetails, setActiveQuoteDetails] = useState<QuoteRequest | null>(null);
  const [activeLineItems, setActiveLineItems] = useState<QuoteLineItem[]>([]);
  const [currentSmeConfig, setCurrentSmeConfig] = useState<SMEConfiguration | null>(null);

  // Layout states
  const [activeTab, setActiveTab] = useState<'quotes' | 'pricing-matrix'>('quotes');
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>('metal_fabrication');
  
  // Custom upload form states
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [manualSpecText, setManualSpecText] = useState("");
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFileType, setUploadedFileType] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string>("bracket_preset");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadProgressLabel, setUploadProgressLabel] = useState("");

  // Editor states for costing sheet matrix configuration
  const [matrixJsonEditor, setMatrixJsonEditor] = useState("");
  const [matrixParseError, setMatrixParseError] = useState<string | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Email Approval simulation modal states
  const [approvalModalQuote, setApprovalModalQuote] = useState<QuoteRequest | null>(null);
  const [approvalModalSme, setApprovalModalSme] = useState<SMEConfiguration | null>(null);
  const [approvalModalHtml, setApprovalModalHtml] = useState<string>("");
  const [isApproving, setIsApproving] = useState(false);
  const [showCopySuccess, setShowCopySuccess] = useState(false);

  // Editing single line items in the review pane
  const [draftLineItems, setDraftLineItems] = useState<QuoteLineItem[]>([]);
  const [isSavingLineItems, setIsSavingLineItems] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState<"connected" | "syncing">("connected");
  const [aiApiKeyMissing, setAiApiKeyMissing] = useState(false);

  // Fetch initial system configurations and quote requests
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setConnectionStatus("syncing");
    try {
      const configRes = await fetch("/api/sme-config");
      const configData = await configRes.json();
      setSmeConfigs(configData);

      const quotesRes = await fetch("/api/quotes");
      const quotesData = await quotesRes.json();
      setQuotes(quotesData);

      // Select first quote by default if any
      if (quotesData.length > 0 && !selectedQuoteId) {
        handleLoadQuoteDetails(quotesData[0].id);
      }

      // Initialize industry active SME schema JSON helper
      const activeSme = configData.find((c: SMEConfiguration) => c.id === selectedIndustry);
      if (activeSme) {
        setCurrentSmeConfig(activeSme);
        setMatrixJsonEditor(JSON.stringify(activeSme.pricing_matrix, null, 2));
      }
    } catch (error) {
      console.error("Failed to sync structural database endpoints:", error);
    } finally {
      setConnectionStatus("connected");
    }
  };

  // Sync pricing editor when industry transitions
  useEffect(() => {
    const activeSme = smeConfigs.find((c) => c.id === selectedIndustry);
    if (activeSme) {
      setCurrentSmeConfig(activeSme);
      setMatrixJsonEditor(JSON.stringify(activeSme.pricing_matrix, null, 2));
      setMatrixParseError(null);
    }
  }, [selectedIndustry, smeConfigs]);

  const handleLoadQuoteDetails = async (id: string) => {
    setSelectedQuoteId(id);
    try {
      const res = await fetch(`/api/quotes/${id}/details`);
      if (res.ok) {
        const data = await res.json();
        setActiveQuoteDetails(data.quote);
        setActiveLineItems(data.line_items);
        setDraftLineItems(data.line_items);
      }
    } catch (e) {
      console.error("Failed loading detailed lines for target ID:", id);
    }
  };

  // Preset configuration blueprints mapping to mock base64 data URLs inside the visualizer
  const BLUEPRINT_PRESETS: { [key: string]: { name: string; type: string; summary: string; mockData: string; mime: string } } = {
    bracket_preset: {
      name: "TIG_Heavy_Mount_Flange_Bracket_REV3.png",
      type: "image/png",
      summary: "Custom industrial dual-ring structural bracket with welded anchor columns",
      mime: "image/png",
      // Sample micro 2x2 flat color transparent base64 image representation so it works nicely in API calls
      mockData: "iVBOR0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVQImWNkYGBgYGBgYGBgYAAAAwABAF0D+GkAAAAASUVORK5CYII="
    },
    directory_preset: {
      name: "Corporate_Annual_Report_Specsheet.pdf",
      type: "application/pdf",
      summary: "Gold foil debossed covers, leather binding specs with standard dividers",
      mime: "application/pdf",
      mockData: "iVBOR0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVQImWNkYGBgYGBgYGBgYAAAAwABAF0D+GkAAAAASUVORK5CYII="
    },
    partition_preset: {
      name: "Stairwell_Shaft_Framing_DrywallLayout.png",
      type: "image/png",
      summary: "180ft partition walls, custom steel studs, and Scaffold Erections",
      mime: "image/png",
      mockData: "iVBOR0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVQImWNkYGBgYGBgYGBgYAAAAwABAF0D+GkAAAAASUVORK5CYII="
    }
  };

  // Convert custom drag-and-drop or select file to base64 safely
  const handleCustomFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedBase64(reader.result as string);
        setUploadedFileName(file.name);
        setUploadedFileType(file.type);
        setSelectedPreset(""); // deselect standard presets
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIngestBlueprintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientEmail.trim()) {
      alert("Please specify the client contact credentials before processing blueprint files.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    setUploadProgressLabel("Ingesting schema specification file...");

    // Simulate multi-tier progress increments to excite users 
    const steps = [
      { progress: 30, label: "Hashing storage bucket allocations..." },
      { progress: 55, label: "Scanning structural dimensions & visual nodes..." },
      { progress: 75, label: "Applying SME costing variables into context..." },
      { progress: 95, label: "Executing Gemini API model spatial analysis..." }
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        setUploadProgress(step.progress);
        setUploadProgressLabel(step.label);
      }, (index + 1) * 600);
    });

    let currentFileBase64 = "";
    let currentFileName = "";
    let currentFileType = "";

    if (selectedPreset) {
      const preset = BLUEPRINT_PRESETS[selectedPreset];
      currentFileBase64 = preset.mockData;
      currentFileName = preset.name;
      currentFileType = preset.mime;
    } else if (uploadedBase64) {
      // Clean base64 header
      currentFileBase64 = uploadedBase64;
      currentFileName = uploadedFileName;
      currentFileType = uploadedFileType;
    } else {
      // Fallback text spec sheet mapping
      currentFileBase64 = "VGV4dCBndWlkZWxpbmVzIGZvciBjdXN0b20gZXN0aW1hdGlvbiBpbnN0YW50bHk=";
      currentFileName = "manual_text_specsheet.txt";
      currentFileType = "text/plain";
    }

    try {
      const response = await fetch("/api/quotes/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: clientName,
          client_email: clientEmail,
          blueprint_name: currentFileName,
          blueprint_type: currentFileType,
          base64Data: currentFileBase64,
          sme_id: selectedIndustry
        })
      });

      if (!response.ok) {
        throw new Error("Target upload endpoint returned failure.");
      }

      const result = await response.json();
      const quoteId = result.quote_id;

      // Finish progress visualization
      setTimeout(async () => {
        setUploadProgress(100);
        setUploadProgressLabel("Calculations finalized! Loading review board...");
        
        // Refresh quotes
        await fetchInitialData();
        await handleLoadQuoteDetails(quoteId);

        // Clear states
        setClientName("");
        setClientEmail("");
        setManualSpecText("");
        setUploadedBase64(null);
        setUploadedFileName("");
        setIsUploading(false);
      }, 2600);

    } catch (e) {
      console.error(e);
      alert("Analysis failed to start. Ensure the Express server is up and database file is accessible.");
      setIsUploading(false);
    }
  };

  // SME configuration updates
  const handleSaveSmeConfig = async () => {
    if (!currentSmeConfig) return;
    setMatrixParseError(null);
    setIsSavingConfig(true);

    try {
      // Validate pricing matrix JSON syntax
      const validatedMatrix = JSON.parse(matrixJsonEditor);

      const response = await fetch(`/api/sme-config/${currentSmeConfig.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: currentSmeConfig.company_name,
          baseline_markup_percentage: currentSmeConfig.baseline_markup_percentage,
          hourly_labor_rate: currentSmeConfig.hourly_labor_rate,
          pricing_matrix: validatedMatrix
        })
      });

      if (!response.ok) {
        throw new Error("Saving SME configuration returned error.");
      }

      const updated = await response.json();
      
      // Update local state
      setSmeConfigs(prev => prev.map(c => c.id === updated.id ? updated : c));
      alert(`Pricing calibration vectors for ${updated.company_name} saved successfully! Subsequent quotation models will instantly use these matrices.`);

    } catch (err: any) {
      setMatrixParseError(`JSON Syntax Error: ${err.message}. Please verify bracket matching.`);
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Add line item row to the temporary local drafting sheet
  const handleAddDraftLineItem = () => {
    const newItem: QuoteLineItem = {
      id: `li-temp-${Date.now()}`,
      quote_request_id: selectedQuoteId || "",
      item_name: "New Custom Material/Labor item",
      quantity: 1,
      cost_per_unit: 0.00,
      price_per_unit: 0.00,
      source_derivation_notes: "SME Auditor Manual Line addition."
    };
    setDraftLineItems(prev => [...prev, newItem]);
  };

  // Modify draft cell attributes with live recalculated items
  const handleModifyDraftLineItem = (index: number, fields: Partial<QuoteLineItem>) => {
    setDraftLineItems(prev => prev.map((item, id) => {
      if (id === index) {
        const updated = { ...item, ...fields };
        // If markup price hasn't been set or changed manually, auto-markup standard costs
        if (fields.cost_per_unit !== undefined && fields.price_per_unit === undefined) {
          const markupMult = 1 + ((currentSmeConfig?.baseline_markup_percentage || 35) / 100);
          updated.price_per_unit = Number((fields.cost_per_unit * markupMult).toFixed(2));
        }
        return updated;
      }
      return item;
    }));
  };

  // Delete draft line item row
  const handleDeleteDraftLineItem = (index: number) => {
    setDraftLineItems(prev => prev.filter((_, id) => id !== index));
  };

  // Persist updated drafting items back to server db
  const handleSaveDraftedLines = async () => {
    if (!selectedQuoteId) return;
    setIsSavingLineItems(true);

    try {
      const response = await fetch(`/api/quotes/${selectedQuoteId}/line-items`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ line_items: draftLineItems })
      });

      if (response.ok) {
        const data = await response.json();
        setActiveQuoteDetails(data.quote);
        setActiveLineItems(data.line_items);
        setDraftLineItems(data.line_items);
        
        // Update quotations summary feed list totals
        setQuotes(prev => prev.map(q => q.id === selectedQuoteId ? { 
          ...q, 
          total_calculated_cost: data.quote.total_calculated_cost,
          total_client_price: data.quote.total_client_price,
          status: data.quote.status
        } : q));
        
        alert("Draft itemizations saved! Project margin ratios updated.");
      }
    } catch (e) {
      console.error(e);
      alert("Failed storing updated itemized configurations.");
    } finally {
      setIsSavingLineItems(false);
    }
  };

  // One-Click approve draft & preview industrial email invoice dispatch
  const handleInitiateApproveDetails = async () => {
    if (!selectedQuoteId || !activeQuoteDetails) return;
    
    try {
      const response = await fetch(`/api/quotes/${selectedQuoteId}/approve`, {
        method: "PATCH"
      });
      if (response.ok) {
        const data = await response.json();
        setApprovalModalQuote(data.quote);
        setApprovalModalSme(smeConfigs.find(s => s.id === data.quote.sme_id) || null);
        setApprovalModalHtml(data.mock_email_html);
        
        // Refresh local listings to reflect 'sent' status
        await fetchInitialData();
        await handleLoadQuoteDetails(selectedQuoteId);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete quote request entire index
  const handleDeleteQuoteRequest = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this quote request? All itemized history will be deleted.")) return;

    try {
      const response = await fetch(`/api/quotes/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        setQuotes(prev => prev.filter(q => q.id !== id));
        if (selectedQuoteId === id) {
          setSelectedQuoteId(null);
          setActiveQuoteDetails(null);
          setActiveLineItems([]);
          setDraftLineItems([]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Hard Reset Database to pristine demo default sets
  const handleResetDatabase = async () => {
    if (!confirm("Reset database? This will clear temporary modifications and reseed high-fidelity sample records.")) return;
    
    setConnectionStatus("syncing");
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        setSelectedQuoteId(null);
        await fetchInitialData();
        alert("System configurations and estimation logs restored to factory defaults.");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setConnectionStatus("connected");
    }
  };

  const copyEmailHtmlToClipboard = () => {
    navigator.clipboard.writeText(approvalModalHtml);
    setShowCopySuccess(true);
    setTimeout(() => setShowCopySuccess(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F3F5] text-slate-900" id="instaquote_app_root">
      
      {/* Top Navigation Bar in deep navy theme */}
      <header className="h-16 bg-[#0f172a] text-white flex items-center justify-between px-6 flex-shrink-0 sticky top-0 z-40 shadow-md" id="main_header">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-xl text-white">I</div>
          <h1 className="text-lg font-semibold tracking-tight text-white">
            InstaQuote <span className="text-slate-400 font-normal text-sm ml-2">Industrial Estimator v1.2</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] flash-active-dot"></span>
            <span className="text-xs font-medium text-slate-300 uppercase tracking-widest font-mono">Gemini-2.5-Pro Active</span>
          </div>
          
          <div className="text-xs text-slate-400 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded font-mono select-none hidden md:block">
            HOST: PORT 3000
          </div>

          <button 
            id="reset_db_button"
            onClick={handleResetDatabase}
            className="px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Reset Database Seed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${connectionStatus === "syncing" ? "animate-spin text-blue-400" : ""}`} />
            <span>Reset DB Seed</span>
          </button>

          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold font-mono text-slate-300">JD</div>
        </div>
      </header>

      {/* Main Workspace Body Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6" id="workspace_container">
        
        {/* LEFT COLUMN: Portal Ingestion Panel & Matrices (Width: 5/12 on large screen) */}
        <section className="lg:col-span-5 flex flex-col gap-6" id="left_portal_panel">
          
          {/* Main Module Tabs selector (Slate pill tabs) */}
          <div className="bg-slate-200/80 rounded-xl p-1.5 border border-slate-300 flex gap-2" id="module_tabs_bar">
            <button
              id="tab_quotes_select"
              onClick={() => setActiveTab('quotes')}
              className={`flex-1 flex items-center justify-center gap-2.5 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'quotes' 
                  ? 'bg-[#1e293b] text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/50'
              }`}
            >
              <Upload className="w-4 h-4 text-blue-500" />
              Ingestion Desk
            </button>
            <button
              id="tab_matrix_select"
              onClick={() => setActiveTab('pricing-matrix')}
              className={`flex-1 flex items-center justify-center gap-2.5 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'pricing-matrix' 
                  ? 'bg-[#1e293b] text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/50'
              }`}
            >
              <Settings className="w-4 h-4 text-emerald-500" />
              SME Costing Matrix
            </button>
          </div>

          {/* TAB 1: Ingestion desk & Blueprint Spec Upload Form */}
          {activeTab === 'quotes' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col gap-4 shadow-sm text-slate-900" id="ingestion_tab_panel">
              
              <div className="border-b border-slate-100 pb-3" id="ingest_header">
                <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600 font-mono">Module A Portal Ingestion</span>
                <h3 className="text-base font-bold text-slate-800 mt-1">Submit B2B Spec blueprint</h3>
                <p className="text-xs text-slate-500">Upload technical specifications or choose high-fidelity drafting benchmarks to invoke the AI parsing engine.</p>
              </div>

              {/* Form implementation */}
              <form onSubmit={handleIngestBlueprintSubmit} className="flex flex-col gap-4" id="ingestion_form">
                
                {/* Industry Selection Matrix */}
                <div className="grid grid-cols-3 gap-2" id="industry_grid_selectors">
                  <button
                    type="button"
                    onClick={() => setSelectedIndustry('metal_fabrication')}
                    className={`p-3 rounded-lg border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                      selectedIndustry === 'metal_fabrication'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <Wrench className="w-4 h-4" />
                    <span className="text-[11px] font-bold font-mono">Metal Fab</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setSelectedIndustry('commercial_printing')}
                    className={`p-3 rounded-lg border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                      selectedIndustry === 'commercial_printing'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <Printer className="w-4 h-4" />
                    <span className="text-[11px] font-bold font-mono">Print B2B</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedIndustry('construction')}
                    className={`p-3 rounded-lg border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                      selectedIndustry === 'construction'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <Hammer className="w-4 h-4" />
                    <span className="text-[11px] font-bold font-mono">Framing</span>
                  </button>
                </div>

                {/* Client contacts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="client_fields">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase tracking-wider">Client/Company Name</label>
                    <input
                      type="text"
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none focus:border-blue-600 transition-all"
                      placeholder="e.g. Gigafactory Inc"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase tracking-wider">Client Email Destination</label>
                    <input
                      type="email"
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none focus:border-blue-600 transition-all"
                      placeholder="procurement@gigafactory.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Choose Blueprint benchmark preset */}
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200" id="preset_blueprints_box">
                  <span className="block text-[10px] font-bold text-slate-500 mb-2 font-mono uppercase tracking-wider">Choose High-Fidelity Blueprint Preset</span>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-start gap-2.5 p-2 rounded bg-white border border-slate-200 cursor-pointer hover:border-slate-300 transition-all text-xs">
                      <input
                        type="radio"
                        name="blueprint_selection"
                        className="mt-1 text-blue-600 focus:ring-blue-500 border-slate-300 bg-white"
                        checked={selectedPreset === "bracket_preset"}
                        onChange={() => {
                          setSelectedPreset("bracket_preset");
                          setUploadedBase64(null);
                        }}
                      />
                      <div>
                        <span className="font-bold text-slate-800 block font-mono">TIG Flange Heavy Bracket CAD Spec</span>
                        <span className="text-slate-400 text-[10px] block mt-0.5">Tests metal plate cutting volumes, tolerances & machining drill configurations.</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 p-2 rounded bg-white border border-slate-200 cursor-pointer hover:border-slate-300 transition-all text-xs">
                      <input
                        type="radio"
                        name="blueprint_selection"
                        className="mt-1 text-blue-600 focus:ring-blue-500 border-slate-300 bg-white"
                        checked={selectedPreset === "directory_preset"}
                        onChange={() => {
                          setSelectedPreset("directory_preset");
                          setUploadedBase64(null);
                        }}
                      />
                      <div>
                        <span className="font-bold text-slate-800 block font-mono">Leather bound debossed prospectus</span>
                        <span className="text-slate-400 text-[10px] block mt-0.5">Tests premium glossy cardstocks, binding ratios and foiled plate stamping operations.</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 p-2 rounded bg-white border border-slate-200 cursor-pointer hover:border-slate-300 transition-all text-xs">
                      <input
                        type="radio"
                        name="blueprint_selection"
                        className="mt-1 text-blue-600 focus:ring-blue-500 border-slate-300 bg-white"
                        checked={selectedPreset === "partition_preset"}
                        onChange={() => {
                          setSelectedPreset("partition_preset");
                          setUploadedBase64(null);
                        }}
                      />
                      <div>
                        <span className="font-bold text-slate-800 block font-mono">Elevator Shaft Wall Partition framing layout</span>
                        <span className="text-slate-400 text-[10px] block mt-0.5">Tests heavy stud spacings, scaffolding setups & commercial permit multiplier algorithms.</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Custom File Uploader block */}
                <div className="border border-dashed border-slate-300 bg-slate-50 p-4 rounded-lg text-center relative hover:border-slate-400 transition-all font-sans" id="custom_uploader">
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    accept="image/*,application/pdf"
                    onChange={handleCustomFileChange}
                    id="file_uploader_input"
                  />
                  <div className="flex flex-col items-center gap-1 text-xs">
                    <Upload className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="font-bold text-slate-700">Drag or drop custom blueprint file</span>
                    <span className="text-[10px] text-slate-400">Supports PNG, JPG, CAD PDF exports (Up to 45MB)</span>
                    {uploadedFileName && (
                      <span className="mt-2 text-blue-600 font-mono font-bold bg-blue-50 border border-blue-250 px-2 py-0.5 rounded text-[10px]">
                        ✓ {uploadedFileName} (Ready for upload)
                      </span>
                    )}
                  </div>
                </div>

                {/* Action build analysis button */}
                <button
                  type="submit"
                  disabled={isUploading}
                  id="process_blueprint_btn"
                  className={`w-full py-3 px-4 rounded-lg font-bold text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isUploading
                      ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm border border-blue-500'
                  }`}
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
                      Analyzing structural geometries...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-blue-200" />
                      Generate Autonomous Estimate
                    </>
                  )}
                </button>
              </form>

              {/* Progress Panel for Upload Processing */}
              {isUploading && (
                <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-850 mt-2 flex flex-col gap-2.5 animate-pulse" id="progress_loader">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono text-zinc-400 text-[10px] uppercase font-bold tracking-wider">{uploadProgressLabel}</span>
                    <span className="font-mono text-orange-400 font-bold">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-zinc-900 rounded-full h-2 overflow-hidden border border-zinc-800">
                    <div 
                      className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Costing Matrix (JSON Pricing matrices config) */}
          {activeTab === 'pricing-matrix' && (
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-5 flex flex-col gap-4 shadow-xl" id="matrix_tab_panel">
              <div className="border-b border-zinc-800 pb-3" id="matrix_header">
                <span className="text-[10px] uppercase tracking-wider font-bold text-blue-500 font-mono">Module B Pricing Matrix</span>
                <h3 className="text-base font-bold text-white mt-1">Config Pricing Parameters</h3>
                <p className="text-xs text-zinc-400">Calibrate default unit costs, machine indices, and default profit Markups instantly accessed by the AI layer.</p>
              </div>

              {/* General inputs */}
              {currentSmeConfig && (
                <div className="flex flex-col gap-4" id="matrix_inputs_container">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 mb-1 font-mono uppercase">Company Name</label>
                      <input
                        type="text"
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500 font-bold"
                        value={currentSmeConfig.company_name}
                        onChange={(e) => setCurrentSmeConfig({ ...currentSmeConfig, company_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 mb-1 font-mono uppercase">Baseline Hourly Labor ($)</label>
                      <input
                        type="number"
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500 font-mono"
                        value={currentSmeConfig.hourly_labor_rate}
                        onChange={(e) => setCurrentSmeConfig({ ...currentSmeConfig, hourly_labor_rate: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-400 mb-1 font-mono uppercase">Baseline Contract Markup (%)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="5"
                        max="100"
                        className="flex-1 accent-orange-500 bg-zinc-950"
                        value={currentSmeConfig.baseline_markup_percentage}
                        onChange={(e) => setCurrentSmeConfig({ ...currentSmeConfig, baseline_markup_percentage: Number(e.target.value) })}
                      />
                      <span className="w-12 text-center font-bold font-mono text-zinc-200 text-sm bg-zinc-950 px-2 py-1 rounded border border-zinc-800">
                        {currentSmeConfig.baseline_markup_percentage}%
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[11px] font-bold text-zinc-400 font-mono uppercase flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-blue-400" />
                        Matrix JSON Schema
                      </label>
                      <span className="text-[10px] text-zinc-500 font-mono">PostgreSQL JSONB Compatible</span>
                    </div>
                    <textarea
                      className="w-full h-80 bg-zinc-950 text-zinc-300 font-mono text-xs border border-zinc-800 rounded-lg p-3 focus:outline-none focus:border-blue-500 leading-relaxed"
                      value={matrixJsonEditor}
                      onChange={(e) => setMatrixJsonEditor(e.target.value)}
                    ></textarea>
                    {matrixParseError ? (
                      <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] p-2.5 rounded font-mono flex items-center gap-2 mt-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {matrixParseError}
                      </div>
                    ) : (
                      <p className="text-[10px] text-zinc-500 leading-normal mt-1">
                        *Adding or removing indices updates materials, setup multipliers or machine fees recognized inside visual blueprints.
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleSaveSmeConfig}
                    disabled={isSavingConfig}
                    id="save_matrix_btn"
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white font-bold font-mono text-xs justify-center py-2.5 px-4 rounded-lg uppercase tracking-wider flex items-center gap-1.5 transition-all text-center cursor-pointer"
                  >
                    {isSavingConfig ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-zinc-400" />
                        Validating JSON structures...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        Save Matrix Configuration
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick instructions panel */}
          <div className="bg-zinc-900/60 rounded-xl p-4 border border-zinc-850 flex flex-col gap-2.5 text-zinc-400 text-xs shadow-md" id="inst_panel">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 font-mono">Expert Estimation Workflow Tip</span>
            <p className="leading-relaxed">
              <strong>1. Choose Pricing Scheme:</strong> Modify unit prices inside the <strong>SME Costing Matrix</strong> tab (e.g. adjust aluminum cost to $14).
            </p>
            <p className="leading-relaxed">
              <strong>2. Feed Blueprint:</strong> Swap back to the Ingestion Desk, trigger the bracket or elevator preset. Watch the worker automatically extract geometric layouts & construct marked-up itemizations instantly!
            </p>
          </div>
        </section>

        {/* RIGHT COLUMN: Estimates Queue & Review Board Auditor (Width: 7/12) */}
        <section className="lg:col-span-7 flex flex-col gap-5" id="right_workspace_panel">
                   {/* Section: Queue listings */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4" id="quotes_queue_card">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3" id="queue_heading">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600 font-mono">Module C Structured cost logs</span>
                <h3 className="text-base font-bold text-slate-800 mt-1">Autonomous Estimates database</h3>
              </div>
              <span className="text-slate-500 font-mono text-[11px] font-semibold">{quotes.length} total records cached</span>
            </div>

            {/* List item scrollable box */}
            <div className="grid grid-cols-1 gap-2.5 max-h-56 overflow-y-auto pr-1" id="quotes_scrollable_list">
              {quotes.map((q) => {
                const isSelected = selectedQuoteId === q.id;
                
                // Fetch industry metadata branding icon
                const showIndustryIcon = () => {
                  if (q.sme_id === "metal_fabrication") return <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />;
                  if (q.sme_id === "commercial_printing") return <Printer className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
                  return <Hammer className="w-3.5 h-3.5 text-slate-600 shrink-0" />;
                };

                return (
                  <div
                    key={q.id}
                    onClick={() => handleLoadQuoteDetails(q.id)}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-blue-50/50 border-blue-600 shadow-sm border-l-4' 
                        : 'bg-slate-50/55 border-slate-150 hover:border-slate-350 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2 bg-white rounded border border-slate-200 shrink-0">
                        {showIndustryIcon()}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2 select-none">
                          <span className="text-[11px] font-bold text-slate-900 font-mono uppercase">{q.id}</span>
                          <span className="text-slate-700 text-xs font-semibold">{q.client_name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px]">
                          <span className="text-slate-500 flex items-center gap-1">
                            <FileText className="w-3 h-3 text-slate-400" />
                            {q.blueprint_name}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-slate-500 font-mono">{new Date(q.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="text-xs text-slate-900 font-bold font-mono">
                          {q.total_client_price ? `$${Number(q.total_client_price).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "Calculating..."}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono leading-none">Markup: cost+{smeConfigs.find(s=>s.id===q.sme_id)?.baseline_markup_percentage}%</span>
                      </div>

                      {/* Status pill badges */}
                      <div className="flex items-center gap-1.5 min-w-[100px] justify-end">
                        {q.status === 'processing' && (
                          <span className="px-2 py-0.5 text-[9px] font-bold font-mono uppercase bg-amber-50 text-amber-700 border border-amber-200 rounded flex items-center gap-1 select-none">
                            <RefreshCw className="w-2.5 h-2.5 animate-spin text-amber-600" />
                            Parsing
                          </span>
                        )}
                        {q.status === 'ready_for_review' && (
                          <span className="px-2 py-0.5 text-[9px] font-bold font-mono uppercase bg-slate-100 text-slate-650 border border-slate-200 rounded flex items-center gap-1 select-none">
                            <Eye className="w-2.5 h-2.5 text-slate-500" />
                            Audited
                          </span>
                        )}
                        {q.status === 'sent' && (
                          <span className="px-2 py-0.5 text-[9px] font-bold font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 rounded flex items-center gap-1 select-none">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            Sent
                          </span>
                        )}

                        <button
                          onClick={(e) => handleDeleteQuoteRequest(q.id, e)}
                          className="p-1 px-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded transition-all cursor-pointer"
                          title="Delete request"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
              {quotes.length === 0 && (
                <div className="text-center py-8 bg-slate-50 rounded-lg border border-slate-200 border-dashed text-slate-400 text-xs">
                  No quotes parsed in database. Select blueprint spec sheets and submit on the left panel to begin.
                </div>
              )}
            </div>
          </div>

          {/* Section: One-Click Review & Multi-Item Costing Auditor */}
          {selectedQuoteId && activeQuoteDetails ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4" id="quotes_editor_card">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-100 pb-3 gap-2" id="auditor_headline">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600 font-mono">Module D Verification Workspace</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] font-mono text-slate-650 font-bold bg-slate-100 border border-slate-205 px-2 py-0.5 rounded uppercase">Target: IQ-{activeQuoteDetails.id}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-800 mt-1">One-Click costing auditor</h3>
                </div>
                
                {/* Visual margin ratios block */}
                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 border border-slate-150 rounded-lg min-w-[320px]" id="margin_stats">
                  <div>
                    <span className="block text-[8px] uppercase tracking-wider font-bold text-slate-400 font-mono leading-none mb-0.5">Estimated Cost</span>
                    <span className="text-sm font-bold text-slate-800 font-mono">
                      ${activeQuoteDetails.total_calculated_cost ? Number(activeQuoteDetails.total_calculated_cost).toLocaleString('en-US', { minimumFractionDigits: 2 }) : "0.00"}
                    </span>
                  </div>
                  <div className="border-l border-slate-200 pl-3">
                    <span className="block text-[8px] uppercase tracking-wider font-bold text-blue-500 font-mono leading-none mb-0.5">Contract Price</span>
                    <span className="text-sm font-bold text-blue-600 font-mono">
                      ${activeQuoteDetails.total_client_price ? Number(activeQuoteDetails.total_client_price).toLocaleString('en-US', { minimumFractionDigits: 2 }) : "0.00"}
                    </span>
                  </div>
                  <div className="border-l border-slate-200 pl-3">
                    <span className="block text-[8px] uppercase tracking-wider font-bold text-emerald-600 font-mono leading-none mb-0.5">Net Profit</span>
                    <span className="text-sm font-bold text-emerald-600 font-mono">
                      {activeQuoteDetails.total_client_price && activeQuoteDetails.total_calculated_cost 
                        ? `${(((activeQuoteDetails.total_client_price - activeQuoteDetails.total_calculated_cost) / activeQuoteDetails.total_client_price) * 100).toFixed(1)}%` 
                        : "0%"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Spatial Reasoning Summary Box */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex flex-col gap-2" id="spatial_reasoning_box">
                <span className="text-[10px] uppercase font-bold text-slate-700 font-mono tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-blue-600" />
                  Blueprint Visual reasoning summary
                </span>
                <p className="text-slate-650 font-mono text-xs leading-relaxed bg-white p-2 border border-slate-200 text-[11px] rounded mb-1">
                  <strong>Extracted footprint specifications:</strong> {activeQuoteDetails.extracted_dimensions}
                </p>
                <p className="text-slate-600 text-xs leading-relaxed">
                  {activeQuoteDetails.spatial_reasoning_summary}
                </p>
              </div>

              {/* Itemized Line item rows with audit controls */}
              <div className="flex flex-col gap-2.5" id="line_items_editor">
                <div className="flex justify-between items-center" id="items_header">
                  <span className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Calculated Line-Item costing breakdown</span>
                  <button
                    onClick={handleAddDraftLineItem}
                    className="text-[11px] text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50/50 hover:bg-blue-50 px-2.5 py-1 rounded border border-blue-200 font-bold transition-all cursor-pointer shadow-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add line item
                  </button>
                </div>

                {/* Main line-items dynamic editing table */}
                <div className="overflow-x-auto" id="line_items_table_container">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] text-slate-400 font-mono uppercase">
                        <th className="pb-2 font-bold style-none text-slate-500">Item description / specification</th>
                        <th className="pb-2 font-bold w-16 text-center text-slate-500">Qty</th>
                        <th className="pb-2 font-bold w-24 text-right text-slate-500">Cost ($)</th>
                        <th className="pb-2 font-bold w-28 text-right text-slate-500">Quote Price ($)</th>
                        <th className="pb-2 font-bold w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {draftLineItems.map((item, index) => {
                        return (
                          <tr key={item.id} className="text-xs group hover:bg-slate-50/50">
                            <td className="py-2.5 pr-2">
                              <input
                                type="text"
                                className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none focus:border-blue-600 font-medium"
                                value={item.item_name}
                                onChange={(e) => handleModifyDraftLineItem(index, { item_name: e.target.value })}
                              />
                              <input
                                type="text"
                                className="w-full bg-transparent text-[10px] text-slate-450 px-2 mt-1 focus:outline-none placeholder-slate-300 italic border-none"
                                value={item.source_derivation_notes}
                                placeholder="Edit spatial origin formula calculations..."
                                onChange={(e) => handleModifyDraftLineItem(index, { source_derivation_notes: e.target.value })}
                              />
                            </td>
                            <td className="py-2.5 px-1 text-center">
                              <input
                                type="number"
                                className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded py-1 text-xs text-center focus:ring-1 focus:ring-blue-600 focus:outline-none font-mono"
                                value={item.quantity}
                                onChange={(e) => handleModifyDraftLineItem(index, { quantity: Number(e.target.value) })}
                              />
                            </td>
                            <td className="py-2.5 px-1 text-right">
                              <input
                                type="number"
                                className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded py-1 text-xs text-right pr-2 focus:ring-1 focus:ring-blue-600 focus:outline-none font-mono"
                                value={item.cost_per_unit}
                                step="0.01"
                                onChange={(e) => handleModifyDraftLineItem(index, { cost_per_unit: Number(e.target.value) })}
                              />
                            </td>
                            <td className="py-2.5 pl-1 text-right">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-400 font-mono">Pr:</span>
                                <input
                                  type="number"
                                  className="w-full bg-slate-55 text-blue-600 border border-slate-200 rounded py-1 text-xs text-right pr-2 focus:ring-1 focus:ring-blue-600 focus:outline-none font-mono font-bold"
                                  value={item.price_per_unit}
                                  step="0.01"
                                  onChange={(e) => handleModifyDraftLineItem(index, { price_per_unit: Number(e.target.value) })}
                                />
                              </div>
                            </td>
                            <td className="py-2.5 text-center">
                              <button
                                onClick={() => handleDeleteDraftLineItem(index)}
                                className="text-slate-400 hover:text-rose-500 p-1 rounded hover:bg-slate-100 transition-all cursor-pointer"
                                title="Remove line item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {draftLineItems.length === 0 && (
                    <div className="text-center py-6 text-slate-400 font-mono text-xs">
                      No materials identified. Press 'Add Line Item' above to draft manual components.
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons: Save draft changes + One-Click Review approved dispatch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-100" id="auditor_actions_group">
                <button
                  onClick={handleSaveDraftedLines}
                  disabled={isSavingLineItems}
                  id="save_draft_lines_btn"
                  className="bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 disabled:text-slate-400 border border-slate-200 text-slate-600 hover:text-slate-800 font-bold font-mono text-xs py-3 px-4 rounded-lg uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-none"
                >
                  <Database className="w-4 h-4 text-slate-500" />
                  Save Draft Changes
                </button>

                <button
                  onClick={handleInitiateApproveDetails}
                  disabled={isSavingLineItems}
                  id="approve_and_send_btn"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold font-mono text-xs py-3 px-4 rounded-lg uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm border border-blue-500 cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-blue-100" />
                  One-Click Send Quote
                </button>
              </div>

            </div>
          ) : (
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3 shadow-none animate-none" id="quotes_editor_empty_state">
              <Layers className="w-10 h-10 text-slate-300" />
              <div>
                <h4 className="text-slate-700 font-bold text-sm select-none">No Quote selected</h4>
                <p className="text-xs text-slate-450 max-w-sm mt-1 mx-auto leading-normal">
                  Toggle any estimated profile in the list above to audit the spatial dimensions, customize calculation multipliers, or dispatch direct client emails.
                </p>
              </div>
            </div>
          )}
        </section>

      </main>

      {/* FOOTER METADATA */}
      <footer className="border-t border-slate-205 bg-slate-50 mt-10 p-5 text-center text-slate-500 text-xs font-mono select-none" id="main_footer">
        <p>© 2026 InstaQuote Autonomous Estimator. High Precision B2B Estimations Powered by Gemini-Vision spatial reasoning.</p>
      </footer>

      {/* EMAIL PREVIEW / SIMULATION MODAL (MODULE D) */}
      {approvalModalQuote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto" id="approval_preview_overlay">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full flex flex-col shadow-2xl relative my-8 text-slate-850" id="email_simulator_modal">
            
            {/* Modal Title border */}
            <div className="p-4 border-b border-slate-150 flex justify-between items-center bg-slate-50 rounded-t-xl" id="modal_header">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <h4 className="font-bold text-sm text-slate-800 font-mono flex items-center gap-1.5 uppercase">
                  <Mail className="w-4 h-4 text-blue-600" />
                  SendGrid / Resend API Simulation
                </h4>
              </div>
              <button 
                onClick={() => setApprovalModalQuote(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Email simulation headers */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs font-mono flex flex-col gap-1.5" id="email_headers_container">
              <div className="flex gap-2">
                <span className="text-slate-400 w-16 text-right font-bold select-none">Sender :</span>
                <span className="text-slate-600">Resend Premium Gateway &lt;estimates@instaquote.ai&gt;</span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-400 w-16 text-right font-bold select-none">Recipient :</span>
                <span className="text-blue-605 text-blue-600 font-bold">&lt;{approvalModalQuote.client_email}&gt;</span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-400 w-16 text-right font-bold select-none">Subject :</span>
                <span className="text-slate-900 font-bold">B2B Contract Cost Estimations - {approvalModalSme?.company_name}</span>
              </div>
              <div className="flex gap-2 mt-1">
                <span className="text-slate-400 w-16 text-right font-bold select-none">Payload :</span>
                <span className="bg-slate-200 text-slate-700 border border-slate-300 px-2 py-0.5 rounded text-[10px]">HTML/Inline css injection active</span>
              </div>
            </div>

            {/* Simulated Frame */}
            <div className="p-5 max-h-[500px] overflow-y-auto bg-slate-100 border-b border-slate-205 flex justify-center" id="email_iframe_simulator">
              <div 
                className="w-full bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden" 
                dangerouslySetInnerHTML={{ __html: approvalModalHtml }} 
              />
            </div>

            {/* Action Group */}
            <div className="p-4 bg-slate-50 rounded-b-xl flex justify-between items-center" id="modal_footer_actions_panel">
              <div className="flex items-center gap-2">
                <button
                  onClick={copyEmailHtmlToClipboard}
                  className="bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 font-bold font-mono text-[11px] justify-center py-2 px-3 rounded uppercase border border-slate-200 flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  {showCopySuccess ? "Markup Copied!" : "Copy Raw HTML"}
                </button>
                <span className="text-[10px] text-slate-400 max-w-xs leading-normal select-none hidden sm:block">
                  *Copied HTML body contains full inline visual styling safe for SendGrid delivery templates.
                </span>
              </div>

              <button
                onClick={() => setApprovalModalQuote(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold font-mono text-xs py-2 px-6 rounded uppercase transition-all shadow-sm border border-blue-500 cursor-pointer"
              >
                Finish Dispatch
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
