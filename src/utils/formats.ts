import { FileCategory } from "../types";

export interface FileFormat {
  ext: string;
  name: string;
  category: FileCategory;
  mime: string;
  description: string;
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

export const POPULAR_CONVERTERS: ConverterTool[] = [
  { id: "pdf-to-docx", from: "pdf", to: "docx", title: "PDF to Word (DOCX)", category: "document", description: "Convert PDF documents to editable Microsoft Word files", popular: true },
  { id: "docx-to-pdf", from: "docx", to: "pdf", title: "Word (DOCX) to PDF", category: "document", description: "Convert Word documents to high-quality PDF files", popular: true },
  { id: "pdf-to-txt", from: "pdf", to: "txt", title: "PDF to Plain Text", category: "document", description: "Extract clean readable text from PDF documents", popular: true },
  { id: "md-to-pdf", from: "md", to: "pdf", title: "Markdown to PDF", category: "document", description: "Render Markdown documentation into styled PDF books", popular: true },
  { id: "md-to-html", from: "md", to: "html", title: "Markdown to HTML", category: "document", description: "Compile Markdown files into clean HTML code", popular: true },
  { id: "html-to-pdf", from: "html", to: "pdf", title: "HTML to PDF", category: "document", description: "Turn HTML files or web source code into PDF files", popular: true },
  { id: "png-to-jpg", from: "png", to: "jpg", title: "PNG to JPG / JPEG", category: "image", description: "Convert PNG graphics to compressed JPG photos", popular: true },
  { id: "jpg-to-png", from: "jpg", to: "png", title: "JPG to PNG", category: "image", description: "Convert JPG images to PNG format with transparency support", popular: true },
  { id: "png-to-webp", from: "png", to: "webp", title: "PNG to WebP", category: "image", description: "Optimize PNG images to next-gen lightweight WebP format", popular: true },
  { id: "webp-to-png", from: "webp", to: "png", title: "WebP to PNG", category: "image", description: "Convert WebP files back to universal PNG format", popular: true },
  { id: "jpg-to-webp", from: "jpg", to: "webp", title: "JPG to WebP", category: "image", description: "Compress JPEG photos into modern WebP web format", popular: true },
  { id: "png-to-ico", from: "png", to: "ico", title: "PNG to Favicon (ICO)", category: "image", description: "Generate standard website favicon .ico files from PNG images", popular: true },
  { id: "svg-to-png", from: "svg", to: "png", title: "SVG to PNG", category: "image", description: "Rasterize scalable SVG icons into crisp PNG bitmaps", popular: true },
  { id: "json-to-csv", from: "json", to: "csv", title: "JSON to CSV", category: "spreadsheet", description: "Convert nested or tabular JSON data into Excel CSV files", popular: true },
  { id: "csv-to-json", from: "csv", to: "json", title: "CSV to JSON", category: "data", description: "Transform CSV tables into structured JSON arrays", popular: true },
  { id: "csv-to-html", from: "csv", to: "html", title: "CSV to HTML Table", category: "spreadsheet", description: "Convert CSV data into ready-to-use HTML table code", popular: true },
  { id: "json-to-xml", from: "json", to: "xml", title: "JSON to XML", category: "data", description: "Convert JSON objects into valid XML hierarchical data", popular: false },
  { id: "txt-to-pdf", from: "txt", to: "pdf", title: "Text to PDF", category: "document", description: "Convert plain text notes or logs into formatted PDF files", popular: false },
  { id: "jpg-to-pdf", from: "jpg", to: "pdf", title: "JPG to PDF", category: "image", description: "Combine or convert JPG photos into a PDF document", popular: true },
  { id: "png-to-pdf", from: "png", to: "pdf", title: "PNG to PDF", category: "image", description: "Turn PNG image files into standalone PDF documents", popular: false },
];

export function getFormatByExt(ext: string): FileFormat | undefined {
  const cleanExt = ext.toLowerCase().replace(".", "");
  const formats: FileFormat[] = [
    { ext: "pdf", name: "PDF Document", category: "document", mime: "application/pdf", description: "Portable Document Format" },
    { ext: "docx", name: "Word Document", category: "document", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", description: "Microsoft Word OpenXML" },
    { ext: "txt", name: "Plain Text", category: "document", mime: "text/plain", description: "Unformatted ASCII/UTF-8 Text" },
    { ext: "png", name: "PNG Image", category: "image", mime: "image/png", description: "Portable Network Graphics" },
    { ext: "jpg", name: "JPEG Image", category: "image", mime: "image/jpeg", description: "Joint Photographic Experts Group" },
    { ext: "jpeg", name: "JPEG Image", category: "image", mime: "image/jpeg", description: "Joint Photographic Experts Group" },
    { ext: "webp", name: "WebP Image", category: "image", mime: "image/webp", description: "Modern optimized web graphic" },
    { ext: "svg", name: "SVG Vector", category: "image", mime: "image/svg+xml", description: "Scalable Vector Graphics" },
    { ext: "ico", name: "Favicon ICO", category: "image", mime: "image/x-icon", description: "Website Favicon Icon" },
    { ext: "gif", name: "GIF Animation", category: "image", mime: "image/gif", description: "Graphics Interchange Format" },
    { ext: "bmp", name: "Bitmap Image", category: "image", mime: "image/bmp", description: "Uncompressed Windows Bitmap" },
    { ext: "csv", name: "CSV Spreadsheet", category: "spreadsheet", mime: "text/csv", description: "Comma-Separated Values" },
    { ext: "json", name: "JSON Data", category: "data", mime: "application/json", description: "JavaScript Object Notation" },
    { ext: "xml", name: "XML Data", category: "data", mime: "application/xml", description: "Extensible Markup Language" },
    { ext: "yaml", name: "YAML Data", category: "data", mime: "text/yaml", description: "YAML Ain't Markup Language" },
    { ext: "tsv", name: "TSV Spreadsheet", category: "spreadsheet", mime: "text/tab-separated-values", description: "Tab-Separated Values" },
    { ext: "sql", name: "SQL Script", category: "data", mime: "application/sql", description: "Database SQL Insert statements" },
    { ext: "html", name: "HTML Webpage", category: "document", mime: "text/html", description: "HyperText Markup Language" },
    { ext: "md", name: "Markdown", category: "document", mime: "text/markdown", description: "Lightweight markup document" },
  ];
  return formats.find((f) => f.ext === cleanExt);
}
