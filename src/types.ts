export type FileCategory = 'document' | 'image' | 'spreadsheet' | 'data' | 'text' | 'archive' | 'audio_video' | 'other';

export interface FileFormat {
  ext: string;
  name: string;
  category: FileCategory;
  mime: string;
  description: string;
  icon?: string;
}

export interface ConversionOption {
  key: string;
  label: string;
  type: 'select' | 'number' | 'boolean' | 'text' | 'range';
  defaultValue: any;
  options?: { label: string; value: any }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  description?: string;
}

export interface ConversionItem {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalExt: string;
  originalCategory: FileCategory;
  targetExt: string;
  status: 'idle' | 'converting' | 'success' | 'error';
  progress: number;
  errorMessage?: string;
  convertedBlob?: Blob;
  convertedUrl?: string;
  convertedSize?: number;
  convertedText?: string;
  convertedDataUrl?: string;
  options: Record<string, any>;
}

export interface ConversionHistoryItem {
  id: string;
  timestamp: number;
  originalName: string;
  originalSize: number;
  originalExt: string;
  targetExt: string;
  convertedSize: number;
  dataUrl?: string;
  textSnippet?: string;
  optionsUsed?: Record<string, any>;
}

export interface ConverterTool {
  id: string;
  from: string;
  to: string;
  title: string;
  category: FileCategory;
  description: string;
  popular?: boolean;
}

export type ActiveTab = 'hub' | 'tools' | 'images' | 'data' | 'text' | 'history';
