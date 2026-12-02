import { useRef, type CSSProperties } from 'react';
import { FolderOpen, Minus } from 'lucide-react';
import {
  DEFAULT_ALLOWED_EXTENSIONS,
  DEFAULT_MAX_FILES,
  formatBytes,
  useFileDrop,
} from '../hooks/useFileDrop';
import type { UseFileDropOptions } from '../hooks/useFileDrop';
import { Button } from './ui/button';

export interface FileDropzoneProps extends UseFileDropOptions {
  label?: string;
  className?: string;
  id?: string;
}

export function FileDropzone({
  label = 'Arraste os documentos do Explorador de Arquivos para esta caixa',
  className,
  id,
  disabled = false,
  ...options
}: FileDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    files,
    errors,
    isDragging,
    dropHandlers,
    addFiles,
    removeFile,
    allowedLabel,
    maxSizeMB,
  } = useFileDrop({ ...options, disabled });
  const {
    allowedExtensions = DEFAULT_ALLOWED_EXTENSIONS,
    maxFiles = DEFAULT_MAX_FILES,
    initialFileCount = 0,
    multiple = true,
  } = options;
  const accept = allowedExtensions.join(',');
  const fileLimit = multiple ? maxFiles : 1;
  const remainingFiles = Math.max(0, fileLimit - initialFileCount - files.length);

  const zoneStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    boxSizing: 'border-box',
    width: '100%',
    minHeight: 120,
    padding: '20px 16px',
    border: `2px dashed ${isDragging ? '#2563eb' : '#9ca3af'}`,
    borderRadius: 8,
    background: isDragging ? '#eff6ff' : '#f9fafb',
    color: '#374151',
    textAlign: 'center',
    cursor: disabled ? 'not-allowed' : 'copy',
    opacity: disabled ? 0.6 : 1,
    transition: 'border-color 0.15s, background-color 0.15s',
  };

  return (
    <div className={className}>
      <div
        aria-label={label}
        aria-disabled={disabled}
        style={zoneStyle}
        {...dropHandlers}
      >
        <strong>{isDragging ? 'Solte os arquivos para anexar' : label}</strong>
        <small style={{ pointerEvents: 'none', color: '#6b7280' }}>
          Formatos: {allowedLabel} · Tamanho máximo: {maxSizeMB} MB por arquivo ·{' '}
          Documentos restantes: {remainingFiles}
        </small>
        <input
          ref={fileInputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="hidden"
          onChange={(event) => {
            if (event.currentTarget.files) addFiles(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="mt-2"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
          Selecionar arquivos
        </Button>
      </div>

      {errors.length > 0 && (
        <ul
          role="alert"
          style={{ margin: '8px 0 0', paddingLeft: 18, color: '#b91c1c', fontSize: 14 }}
        >
          {errors.map((err, i) => (
            <li key={`${err.fileName}-${err.reason}-${i}`}>{err.message}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 10px',
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                marginBottom: 4,
                fontSize: 14,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.name} <small style={{ color: '#6b7280' }}>({formatBytes(file.size)})</small>
              </span>
              <Button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(index);
                }}
                aria-label={`Remover ${file.name}`}
                disabled={disabled}
                title={`Remover ${file.name}`}
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default FileDropzone;
