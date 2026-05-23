"use client";

import { useState, useRef, useCallback } from "react";
import { Spinner } from "@/components/ui/spinner";
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle, Users } from "lucide-react";

export default function UploadPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{
    created?: number;
    skipped?: number;
    errors?: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(async () => {
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setResult(null);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        setProgress(Math.round((e.loaded / e.total) * 80));
      }
    });

    xhr.addEventListener("load", () => {
      setProgress(100);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          setResult(JSON.parse(xhr.responseText));
        } catch {
          setError("Invalid response from server.");
        }
      } else {
        try {
          const json = JSON.parse(xhr.responseText);
          setError(json.error || `Server error (${xhr.status})`);
        } catch {
          setError(`Server error (${xhr.status})`);
        }
      }
      setUploading(false);
    });

    xhr.addEventListener("error", () => {
      setError("Network error. Please try again.");
      setUploading(false);
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.send(formData);
  }, [file]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Import Salespeople</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload an Excel (.xlsx) or CSV file to create or update salespeople in bulk.
          Welcome emails with login credentials are sent automatically.
        </p>
      </div>

      {/* Sample template */}
      <div className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download size={16} className="text-muted-foreground" />
            <span className="text-xs font-medium uppercase text-muted-foreground">Sample Template</span>
          </div>
          <a
            href="/api/admin/upload/template"
            className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Download size={12} />
            Download Template
          </a>
        </div>
        <div className="p-4 text-sm text-muted-foreground space-y-2">
          <p>The template includes sample rows:</p>
          <div className="bg-muted/30 border border-border overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted border-b border-border">
                  <th className="text-left px-3 py-1.5 font-medium">No.</th>
                  <th className="text-left px-3 py-1.5 font-medium">Name</th>
                  <th className="text-left px-3 py-1.5 font-medium">Email</th>
                  <th className="text-right px-3 py-1.5 font-medium">Revenue Target</th>
                  <th className="text-right px-3 py-1.5 font-medium">Calls Target</th>
                  <th className="text-right px-3 py-1.5 font-medium">Meetings Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-3 py-1.5">1</td>
                  <td className="px-3 py-1.5 font-medium text-foreground">Francis Mwangi</td>
                  <td className="px-3 py-1.5 text-foreground">francismwanik254@gmail.com</td>
                  <td className="px-3 py-1.5 text-right">500,000</td>
                  <td className="px-3 py-1.5 text-right">200</td>
                  <td className="px-3 py-1.5 text-right">40</td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5">2</td>
                  <td className="px-3 py-1.5 font-medium text-foreground">Jane Smith</td>
                  <td className="px-3 py-1.5 text-foreground">esoftware385@gmail.com</td>
                  <td className="px-3 py-1.5 text-right">450,000</td>
                  <td className="px-3 py-1.5 text-right">180</td>
                  <td className="px-3 py-1.5 text-right">35</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs">
            Fill in your data starting from row 6. Leave the Email column blank to auto-generate from the name.
            CSV format: <code className="bg-muted px-1">name,email,revenue_target,calls_target,meetings_target</code>
          </p>
        </div>
      </div>

      {/* Upload area */}
      <div className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <Upload size={16} className="text-muted-foreground" />
            <span className="text-xs font-medium uppercase text-muted-foreground">Upload File</span>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-border bg-muted/20 p-8 text-center cursor-pointer hover:bg-muted/40 transition-colors"
          >
            <FileSpreadsheet size={40} className="mx-auto mb-3 text-muted-foreground" />
            {file ? (
              <div>
                <p className="text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-foreground">Click to select an Excel or CSV file</p>
                <p className="text-xs text-muted-foreground mt-1">Supports .xlsx, .xls, .csv</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
                setError(null);
                setProgress(0);
              }}
            />
          </div>

          {/* Progress bar */}
          {uploading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {progress < 80 ? "Uploading..." : "Importing..."}
                </span>
                <span className="text-foreground font-mono">{progress}%</span>
              </div>
              <div className="h-2 bg-muted w-full">
                <div
                  className="h-2 bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {file && !uploading && (
            <button
              onClick={handleUpload}
              className="w-full h-10 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Upload size={16} className="inline mr-1.5" />
              Import {file.name}
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="border border-destructive/50 bg-destructive/5 p-4 flex gap-3">
          <AlertCircle size={18} className="text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="border border-border bg-card">
          <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center gap-2">
            <CheckCircle size={16} className="text-secondary" />
            <span className="text-xs font-medium uppercase text-muted-foreground">Import Complete</span>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border border-border p-4 text-center">
                <Users size={20} className="mx-auto mb-2 text-secondary" />
                <p className="text-2xl font-bold text-foreground">{result.created ?? 0}</p>
                <p className="text-[10px] uppercase text-muted-foreground">Created</p>
              </div>
              <div className="border border-border p-4 text-center">
                <AlertCircle size={20} className="mx-auto mb-2 text-muted-foreground" />
                <p className="text-2xl font-bold text-foreground">{result.skipped ?? 0}</p>
                <p className="text-[10px] uppercase text-muted-foreground">Skipped (duplicates)</p>
              </div>
              <div className="border border-border p-4 text-center">
                <AlertCircle size={20} className={`mx-auto mb-2 ${(result.errors?.length ?? 0) > 0 ? "text-destructive" : "text-muted-foreground"}`} />
                <p className="text-2xl font-bold text-foreground">{result.errors?.length ?? 0}</p>
                <p className="text-[10px] uppercase text-muted-foreground">Errors</p>
              </div>
            </div>
            {result.errors && result.errors.length > 0 && (
              <div>
                <p className="text-xs font-medium text-destructive mb-1">Errors ({result.errors.length}):</p>
                <ul className="text-xs text-muted-foreground space-y-0.5 max-h-32 overflow-y-auto">
                  {result.errors.map((e, i) => (
                    <li key={i} className="border-l-2 border-destructive pl-2">{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
