/**
 * Resume Parser
 * Handles parsing of PDF and Word documents
 */

import { ParsedResume } from '../shared/types';

/**
 * Resume Parser class
 */
export class ResumeParser {
  /**
   * Parse resume from file data
   */
  static async parse(fileData: string, fileType: 'pdf' | 'docx' | 'doc'): Promise<ParsedResume> {
    switch (fileType) {
      case 'pdf':
        return this.parsePDF(fileData);
      case 'docx':
        return this.parseDocx(fileData);
      case 'doc':
        return this.parseDoc(fileData);
      default:
        throw new Error(`Unsupported file type: ${fileType}`);
    }
  }

  /**
   * Convert Data URL to Uint8Array
   */
  private static dataURLToUint8Array(dataURL: string): Uint8Array {
    // Remove data URL prefix (e.g., "data:application/pdf;base64,")
    const base64 = dataURL.split(',')[1];
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Parse PDF file
   */
  private static async parsePDF(base64Data: string): Promise<ParsedResume> {
    try {
      console.log('Starting PDF parse...');
      console.log('Data URL length:', base64Data.length);
      console.log('Data URL prefix:', base64Data.substring(0, 50));

      // Convert base64 to Uint8Array
      const bytes = this.dataURLToUint8Array(base64Data);
      console.log('Converted to Uint8Array, size:', bytes.length);

      // Load PDF.js dynamically
      const pdfjsLib = await import('pdfjs-dist');
      console.log('PDF.js loaded');

      // Configure PDF.js for Service Worker environment
      // Disable worker - it will use main thread but without browser APIs
      pdfjsLib.GlobalWorkerOptions.workerSrc = '';

      // Create a custom PDF document loader
      // Set global properties before loading
      if (typeof (globalThis as any).PDFJS === 'undefined') {
        (globalThis as any).PDFJS = {};
      }
      (globalThis as any).PDFJS.disableWorker = true;

      // Load PDF document
      console.log('Loading PDF document...');
      const loadingTask = pdfjsLib.getDocument({
        data: bytes,
        useWorkerFetch: false,
        isEvalSupported: false,
        useSystemFonts: true,
        fontExtraProperties: true,
        // Disable any external resource loading
        standardFontDataUrl: '',
        cMapUrl: '',
        cMapPacked: false,
        stopAtErrors: false,
      });
      const pdf = await loadingTask.promise;
      console.log('PDF loaded, pages:', pdf.numPages);

      // Extract text from all pages
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent({
          includeMarkedContent: false,
        });
        const pageText = textContent.items
          .map((item: any) => item.str || '')
          .filter((s: string) => s.length > 0)
          .join(' ');
        fullText += pageText + '\n';
      }

      console.log('Text extracted, length:', fullText.length);
      console.log('First 200 chars:', fullText.substring(0, 200));

      return {
        text: this.cleanText(fullText),
      };
    } catch (error) {
      console.error('PDF parsing error:', error);
      throw new Error('Failed to parse PDF file: ' + (error as any).message);
    }
  }

  /**
   * Parse DOCX file
   */
  private static async parseDocx(base64Data: string): Promise<ParsedResume> {
    try {
      // Convert base64 to Uint8Array
      const bytes = this.dataURLToUint8Array(base64Data);

      // Load JSZip dynamically
      const JSZip = await import('jszip');
      const zip = await JSZip.loadAsync(bytes);

      // Get document.xml
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) {
        throw new Error('Invalid DOCX file');
      }

      // Extract text from XML
      const text = this.extractTextFromDocxXML(docXml);

      return {
        text: this.cleanText(text),
      };
    } catch (error) {
      console.error('DOCX parsing error:', error);
      throw new Error('Failed to parse DOCX file');
    }
  }

  /**
   * Parse DOC file (legacy format)
   */
  private static async parseDoc(base64Data: string): Promise<ParsedResume> {
    // Legacy DOC format is complex to parse in browser
    // For now, return a placeholder text
    throw new Error('Legacy DOC format is not supported. Please convert to DOCX or PDF.');
  }

  /**
   * Extract text from DOCX XML
   */
  private static extractTextFromDocxXML(xml: string): string {
    // Simple XML text extraction
    const textMatches = xml.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
    if (!textMatches) return '';

    return textMatches
      .map(match => match.replace(/<w:t[^>]*>|<\/w:t>/g, ''))
      .join(' ');
  }

  /**
   * Clean extracted text
   */
  private static cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n\s*\n/g, '\n') // Replace multiple newlines with single
      .trim();
  }

  /**
   * Extract key information from resume text
   * (Future enhancement: structured data extraction)
   */
  static extractKeyInfo(text: string): {
    email?: string;
    phone?: string;
    name?: string;
  } {
    const info: any = {};

    // Extract email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) info.email = emailMatch[0];

    // Extract phone number (Chinese mobile)
    const phoneMatch = text.match(/1[3-9]\d{9}/);
    if (phoneMatch) info.phone = phoneMatch[0];

    // Note: Name extraction is complex and requires more sophisticated parsing
    // This is a placeholder for future enhancement

    return info;
  }
}
