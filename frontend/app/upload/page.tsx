'use client';
import { useState, useCallback } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, X, RefreshCw, ChevronRight, ArrowLeft } from 'lucide-react';
import { uploadCSV, updateConfig, resetData } from '@/lib/api';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';

const TEMPLATES = [
  { id: 'bank', label: 'Bank Statement', desc: 'Chase, BofA, SVB exports', icon: '🏦' },
  { id: 'stripe', label: 'Stripe Export', desc: 'Payments & revenue CSV', icon: '💳' },
  { id: 'payroll', label: 'Payroll', desc: 'Gusto, ADP, Rippling', icon: '👥' },
  { id: 'generic', label: 'Generic CSV', desc: 'Map columns manually', icon: '📄' },
];

type Step = 'drop' | 'template' | 'config' | 'done';
const STEPS = ['Upload', 'Template', 'Configure', 'Done'];

const glassInput = {
  background: 'rgba(255,255,255,0.5)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  border: '1px solid rgba(255,255,255,0.65)',
  boxShadow: '0 1px 4px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)',
  borderRadius: 10,
  padding: '10px 12px',
  fontSize: 13,
  fontWeight: 500,
  color: '#1d1d1f',
  outline: 'none',
  width: '100%',
};

export default function UploadPage() {
  const [step, setStep] = useState<Step>('drop');
  const [file, setFile] = useState<File | null>(null);
  const [template, setTemplate] = useState('bank');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState({ company_name: 'Acme Corp', current_cash: 1250000, growth_assumption_pct: 5, headcount: 12 });

  const stepIdx = ['drop', 'template', 'config', 'done'].indexOf(step);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f?.name.endsWith('.csv')) { setFile(f); setStep('template'); }
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true); setError(null);
    try {
      const r = await uploadCSV(file, template);
      await updateConfig({ ...config, cash_source: 'manual' } as any);
      setResult(r); setStep('done');
    } catch (e: any) { setError(e.message); }
    finally { setUploading(false); }
  };

  const handleReset = async () => {
    await resetData(); setFile(null); setResult(null); setError(null); setStep('drop');
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Import Data" />
      <div className="px-6 py-5 max-w-2xl">

        {/* Step pills */}
        <div className="flex items-center gap-1.5 mb-6">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-all"
                style={stepIdx === i ? {
                  background: 'rgba(0,113,227,0.14)', border: '1px solid rgba(0,113,227,0.25)',
                  color: '#0071e3', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)',
                } : stepIdx > i ? {
                  background: 'rgba(52,199,89,0.10)', border: '1px solid rgba(52,199,89,0.22)',
                  color: '#1a7f37', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                } : {
                  background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.5)',
                  color: '#aeaeb2', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                }}>
                <span>{stepIdx > i ? '✓' : i + 1}</span><span>{s}</span>
              </div>
              {i < 3 && <ChevronRight size={12} className="text-[#aeaeb2]" />}
            </div>
          ))}
        </div>

        {step === 'drop' && (
          <Card>
            <h2 className="text-[15px] font-semibold text-[#1d1d1f] tracking-tight mb-1">Upload CSV File</h2>
            <p className="text-[13px] text-[#6e6e73] font-medium mb-5">Drag & drop your bank statement, Stripe export, or payroll CSV</p>
            <div
              onDrop={onDrop}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onClick={() => document.getElementById('file-input')?.click()}
              className="rounded-[16px] p-10 text-center cursor-pointer transition-all"
              style={{
                border: `2px dashed ${dragging ? 'rgba(0,113,227,0.5)' : 'rgba(0,0,0,0.10)'}`,
                background: dragging ? 'rgba(0,113,227,0.04)' : 'rgba(255,255,255,0.3)',
                backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
              }}
            >
              <div className="w-12 h-12 rounded-[14px] flex items-center justify-center mx-auto mb-3"
                style={{ background: 'rgba(0,113,227,0.10)', border: '1px solid rgba(0,113,227,0.20)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}>
                <Upload size={20} className="text-[#0071e3]" strokeWidth={1.5} />
              </div>
              <p className="text-[14px] font-semibold text-[#1d1d1f] mb-1">Drop your CSV here</p>
              <p className="text-[12px] text-[#aeaeb2] font-medium">or click to browse — .csv files only</p>
              <input id="file-input" type="file" accept=".csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setStep('template'); } }} />
            </div>
            <div className="mt-4 pt-4 flex items-center justify-between" style={{ borderTop: '1px solid rgba(0,0,0,0.06)' }}>
              <p className="text-[12px] text-[#aeaeb2] font-medium">Demo data loaded by default</p>
              <button onClick={handleReset} className="text-[12px] font-semibold text-[#ff3b30] flex items-center gap-1.5 hover:opacity-70 transition-opacity">
                <RefreshCw size={11} /> Reset Data
              </button>
            </div>
          </Card>
        )}

        {step === 'template' && file && (
          <Card>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-[10px] flex items-center justify-center"
                style={{ background: 'rgba(0,113,227,0.10)', border: '1px solid rgba(0,113,227,0.20)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}>
                <FileText size={16} className="text-[#0071e3]" />
              </div>
              <div className="flex-1">
                <p className="text-[13px] font-semibold text-[#1d1d1f]">{file.name}</p>
                <p className="text-[11px] text-[#aeaeb2] font-medium">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button onClick={() => { setFile(null); setStep('drop'); }} className="text-[#aeaeb2] hover:text-[#6e6e73] transition-colors"><X size={16} /></button>
            </div>
            <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight mb-3">Select Template</h3>
            <div className="grid grid-cols-2 gap-2.5 mb-5">
              {TEMPLATES.map(t => (
                <button key={t.id} onClick={() => setTemplate(t.id)}
                  className="p-3.5 rounded-[14px] text-left transition-all"
                  style={template === t.id ? {
                    background: 'rgba(0,113,227,0.08)', border: '1px solid rgba(0,113,227,0.25)',
                    backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                    boxShadow: '0 2px 8px rgba(0,113,227,0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
                  } : {
                    background: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.5)',
                    backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                  }}>
                  <div className="text-xl mb-1.5">{t.icon}</div>
                  <p className={`text-[13px] font-semibold ${template === t.id ? 'text-[#0071e3]' : 'text-[#1d1d1f]'}`}>{t.label}</p>
                  <p className="text-[11px] text-[#aeaeb2] font-medium mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
            <button onClick={() => setStep('config')} className="w-full py-2.5 rounded-[10px] text-white text-[13px] font-semibold transition-all"
              style={{ background: 'linear-gradient(135deg, #0071e3, #42a5f5)', boxShadow: '0 2px 8px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' }}>
              Continue
            </button>
          </Card>
        )}

        {step === 'config' && (
          <Card>
            <h3 className="text-[15px] font-semibold text-[#1d1d1f] tracking-tight mb-1">Company Setup</h3>
            <p className="text-[13px] text-[#6e6e73] font-medium mb-5">Used for runway calculations</p>
            <div className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-[#6e6e73] mb-1.5 block">Company Name</label>
                <input value={config.company_name} onChange={e => setConfig(c => ({ ...c, company_name: e.target.value }))} style={glassInput} className="glass-input" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[{ key: 'current_cash', label: 'Cash on Hand ($)' }, { key: 'headcount', label: 'Headcount' }, { key: 'growth_assumption_pct', label: 'Growth %/mo' }].map(({ key, label }) => (
                  <div key={key}>
                    <label className="text-[12px] font-semibold text-[#6e6e73] mb-1.5 block">{label}</label>
                    <input type="number" value={(config as any)[key]} onChange={e => setConfig(c => ({ ...c, [key]: parseFloat(e.target.value) || 0 }))} style={glassInput} className="glass-input" />
                  </div>
                ))}
              </div>
            </div>
            {error && (
              <div className="mt-4 px-3 py-2.5 rounded-[10px] text-[12px] font-semibold" style={{ background: 'rgba(255,59,48,0.08)', border: '1px solid rgba(255,59,48,0.20)', color: '#cc2200' }}>
                {error}
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <button onClick={() => setStep('template')} className="flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] text-[13px] font-semibold text-[#6e6e73] hover:text-[#1d1d1f] transition-colors"
                style={{ background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
                <ArrowLeft size={13} /> Back
              </button>
              <button onClick={handleUpload} disabled={uploading} className="flex-1 py-2.5 rounded-[10px] text-white text-[13px] font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
                style={{ background: 'linear-gradient(135deg, #0071e3, #42a5f5)', boxShadow: '0 2px 8px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' }}>
                {uploading ? <><RefreshCw size={13} className="animate-spin" /> Importing…</> : 'Import Data'}
              </button>
            </div>
          </Card>
        )}

        {step === 'done' && result && (
          <Card>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(52,199,89,0.12)', border: '1px solid rgba(52,199,89,0.25)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}>
                <CheckCircle size={20} className="text-[#34c759]" />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-[#1d1d1f]">Import Successful</p>
                <p className="text-[12px] text-[#6e6e73] font-medium">{result.rows_imported} rows imported</p>
              </div>
            </div>
            {result.date_range && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[['From', result.date_range.start], ['To', result.date_range.end]].map(([label, val]) => (
                  <div key={label} className="p-3 rounded-[10px]" style={{ background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.55)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
                    <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide">{label}</p>
                    <p className="text-[13px] font-semibold text-[#1d1d1f] mt-0.5 sf-num">{val}</p>
                  </div>
                ))}
              </div>
            )}
            {result.warnings?.length > 0 && (
              <div className="mb-4 p-3 rounded-[10px]" style={{ background: 'rgba(255,159,10,0.08)', border: '1px solid rgba(255,159,10,0.22)' }}>
                <p className="text-[12px] font-semibold text-[#b36200] mb-1.5 flex items-center gap-1.5"><AlertTriangle size={12} /> {result.warnings.length} warnings</p>
                {result.warnings.slice(0, 5).map((w: string, i: number) => <p key={i} className="text-[11px] text-[#b36200]/80 font-medium">{w}</p>)}
              </div>
            )}
            <div className="flex gap-2.5">
              <a href="/" className="flex-1 py-2.5 rounded-[10px] text-white text-[13px] font-semibold text-center transition-all"
                style={{ background: 'linear-gradient(135deg, #0071e3, #42a5f5)', boxShadow: '0 2px 8px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' }}>
                View Dashboard
              </a>
              <button onClick={handleReset} className="px-4 py-2.5 rounded-[10px] text-[13px] font-semibold text-[#6e6e73] hover:text-[#1d1d1f] transition-colors"
                style={{ background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
                Import More
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
