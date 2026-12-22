export interface InputFileProps {
  name: string;
  id?: string;
  accept?: string;
  disabled?: boolean;
  maxSizeMB?: number;
  selectOptions?: {
    value: string;
    label: string;
    description?: string;
  }[];
  description?: string;
  label?: string;
  linkLabel?: string;
  openLink?: string;
  downloadLabel?: string;
  downloadLink?: string;
  required?: boolean;
  existingFilesCount?: number;
}

export type DataProps = {
  file?: { value: File; mimeType: string };
  files?: Array<{ value: File; mimeType: string }>;
  option?: { type: string; value: string };
};
