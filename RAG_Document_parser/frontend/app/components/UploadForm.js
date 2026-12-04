"use client";

import { useState, useRef } from "react";

/**
 * UploadForm — document upload with loading state and success/error feedback.
 *
 * Props:
 *   onUploadSuccess() — called after a successful upload so the parent
 *                        can refresh the document list.
 */
export default function UploadForm({ onUploadSuccess }) {
  const [status, setStatus] = useState(null); // { type, message }
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const file = fileInputRef.current?.files[0];
    const replace = e.nativeEvent.submitter?.value === "replace";

    if (!file) {
      setStatus({ type: "error", message: "Please select a document." });
      return;
    }

    if (!/\.(pdf|docx|txt|md|markdown)$/i.test(file.name)) {
      setStatus({ type: "error", message: "Supported formats are PDF, DOCX, TXT, and Markdown." });
      return;
    }

    setUploading(true);
    setStatus({ type: "loading", message: "Uploading and processing…" });

    try {
      const formData = new FormData();
      formData.append("file", file);

      const suffix = replace ? "?background=true&replace=true" : "?background=true";
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/upload${suffix}`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 409) {
          setStatus({ type: "error", message: err.detail?.message || "A document with this filename already exists.", canReplace: true });
          return;
        }
        throw new Error(err.detail || `Upload failed (HTTP ${res.status})`);
      }

      let data = await res.json();
      if (data.job_id) {
        const jobId = data.job_id;
        const deadline = Date.now() + 10 * 60 * 1000;
        while (Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 750));
          const checked = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/${jobId}`);
          if (!checked.ok) throw new Error(`Unable to check upload job ${jobId}.`);
          const job = await checked.json();
          if (job.status === "completed") {
            data = job.result;
            break;
          }
          if (job.status === "failed") {
            if (job.error_status === 409) {
              setStatus({ type: "error", message: job.error.message, canReplace: true });
              return;
            }
            throw new Error(job.error?.message || job.error || "Document ingestion failed.");
          }
          setStatus({ type: "loading", message: `${job.status} (${job.progress}%)` });
        }
        if (data.job_id) throw new Error(`Upload job ${jobId} is still running. Check the document list later.`);
      }
      setStatus({
        type: "success",
        message: data.duplicate ? data.message : `✓ ${data.message} "${data.filename}" (${data.chunks_created} chunks)`,
      });

      // Reset the file input so the same file can be re-uploaded if needed.
      fileInputRef.current.value = "";

      // Tell the parent to refresh the document list.
      onUploadSuccess?.();
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message.includes("fetch")
          ? "Could not reach the backend. Is the FastAPI server running?"
          : err.message,
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <form className="upload-form" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md,.markdown"
          onChange={() => setStatus(null)}
          disabled={uploading}
        />
        <button className="upload-btn" type="submit" disabled={uploading}>
          {uploading ? "Uploading…" : "Upload"}
        </button>
        {status?.canReplace && (
          <button className="upload-btn" type="submit" value="replace" disabled={uploading}>
            Replace existing document
          </button>
        )}
      </form>

      {status && (
        <div className={`status-message ${status.type}`}>{status.message}</div>
      )}
    </div>
  );
}
