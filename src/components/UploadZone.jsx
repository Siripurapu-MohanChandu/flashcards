import { useRef, useState } from 'react';
import { UploadCloud, FileText, FileType, Presentation, File } from 'lucide-react';
import './UploadZone.css';

const ACCEPT = '.pdf,.docx,.pptx,.txt,.md';

const FILE_ICONS = {
  pdf: <FileText size={18} />,
  docx: <FileType size={18} />,
  pptx: <Presentation size={18} />,
  txt: <File size={18} />,
  md: <File size={18} />,
};

function FileChip({ file, onRemove }) {
  const ext = file.name.split('.').pop().toLowerCase();
  const kb = (file.size / 1024).toFixed(0);
  return (
    <div className="file-chip">
      <span className="file-chip__icon">{FILE_ICONS[ext] ?? <File size={18} />}</span>
      <span className="file-chip__name">{file.name}</span>
      <span className="file-chip__size">{kb} KB</span>
      <button className="file-chip__remove" onClick={() => onRemove(file)} title="Remove">×</button>
    </div>
  );
}

export default function UploadZone({ onGenerate, loading }) {
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [count, setCount] = useState(20);

  function addFiles(newFiles) {
    const valid = [...newFiles].filter(f =>
      ['pdf', 'docx', 'pptx', 'txt', 'md'].includes(f.name.split('.').pop().toLowerCase())
    );
    setFiles(prev => {
      const names = new Set(prev.map(f => f.name));
      return [...prev, ...valid.filter(f => !names.has(f.name))];
    });
  }

  function removeFile(file) {
    setFiles(prev => prev.filter(f => f !== file));
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  function handleGenerate() {
    if (files.length === 0) return;
    onGenerate(files, count);
  }

  return (
    <div className="upload-zone-wrapper">
      {/* Drop area */}
      <div
        className={`drop-area${dragging ? ' drop-area--active' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud size={48} className="drop-icon" />
        <p className="drop-title">Drop your documents here</p>
        <p className="drop-sub">or <span className="drop-link">browse files</span></p>
        <p className="drop-types">PDF · DOCX · PPTX · TXT</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={e => addFiles(e.target.files)}
        />
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="file-list">
          {files.map(f => (
            <FileChip key={f.name} file={f} onRemove={removeFile} />
          ))}
        </div>
      )}

      {/* Options + Generate */}
      <div className="generate-row">
        <div className="count-selector">
          <label htmlFor="card-count">Flashcards to generate</label>
          <div className="count-btns">
            {[10, 15, 20, 30].map(n => (
              <button
                key={n}
                className={`count-btn${count === n ? ' count-btn--active' : ''}`}
                onClick={() => setCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <button
          className="generate-btn"
          onClick={handleGenerate}
          disabled={files.length === 0 || loading}
        >
          {loading ? (
            <><span className="spinner" /> Generating…</>
          ) : (
            <><UploadCloud size={18} /> Generate Flashcards</>
          )}
        </button>
      </div>
    </div>
  );
}
