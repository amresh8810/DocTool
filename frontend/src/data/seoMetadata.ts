export interface SeoFaqItem {
  question: string
  answer: string
}

export interface RelatedToolLink {
  label: string
  route: string
  summary: string
}

export interface ToolGuideContent {
  introHeading: string
  introBody: string
  howToHeading: string
  steps: string[]
  benefitsHeading: string
  benefits: string[]
  faqHeading: string
  faqs: SeoFaqItem[]
  relatedHeading: string
  relatedTools: RelatedToolLink[]
}

export interface RouteSeoConfig {
  path: string
  title: string
  description: string
  canonicalPath: string
  robots: string
  pageName: string
  breadcrumbLabel: string
  schemaType: 'WebSite' | 'SoftwareApplication' | 'WebPage'
  applicationSubCategory?: string
  guide?: ToolGuideContent
}

export const SITE_ORIGIN = 'https://simplpdf.com'
export const SITE_NAME = 'SimplPDF'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-banner.svg`
export const SITE_LOGO_URL = `${SITE_ORIGIN}/favicon.png`

export const ROUTE_SEO_MAP: Record<string, RouteSeoConfig> = {
  '/': {
    path: '/',
    title: 'Free Online PDF Tools – Merge, Split & Compress | SimplPDF',
    description:
      'Merge, split, compress and convert PDF files online with SimplPDF. Use simple tools to manage your documents quickly without installing software.',
    canonicalPath: '/',
    robots: 'index, follow',
    pageName: 'SimplPDF — Free Online PDF Tools',
    breadcrumbLabel: 'Home',
    schemaType: 'WebSite',
  },
  '/merge': {
    path: '/merge',
    title: 'Merge PDF Online Free – Combine PDF Files | SimplPDF',
    description:
      'Combine two or more PDF files into a single document online with SimplPDF. Fast, free PDF merger with drag-and-drop upload and no software needed.',
    canonicalPath: '/merge',
    robots: 'index, follow',
    pageName: 'Merge PDF',
    breadcrumbLabel: 'Merge PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Merger',
    guide: {
      introHeading: 'How SimplPDF Merges PDF Files Online',
      introBody:
        'Combining multiple reports, invoices, or scanned pages into one tidy PDF helps keep your documents organized and easy to share. SimplPDF lets you merge PDF online right inside your browser up to 25 MB per file and 50 MB total, preserving original page layout and text clarity without installing desktop software.',
      howToHeading: 'How to Merge PDF Files in 3 Steps',
      steps: [
        'Drag and drop at least two PDF files into the upload zone, or click to select documents from your device.',
        'Review your selected file list and remove or add additional PDFs until your document set is complete.',
        'Click "Merge PDFs" to combine every page into a single merged.pdf file ready for immediate download.',
      ],
      benefitsHeading: 'Key Benefits of Combining PDFs with SimplPDF',
      benefits: [
        'Supports merging multiple PDF documents into one clean file up to 50 MB total upload size.',
        'Preserves text sharpness, embedded fonts, vector graphics, and page dimensions.',
        'Works on Windows, macOS, Linux, iOS, and Android browsers without registration or watermarks.',
        'Privacy-focused processing with no permanent server storage of your uploaded files.',
      ],
      faqHeading: 'Merge PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'How many PDF files can I combine at once?',
          answer:
            'You need at least two PDF files to merge, and you can combine multiple PDFs as long as each file is under 25 MB and the combined total stays within 50 MB.',
        },
        {
          question: 'Does merging PDFs reduce document quality?',
          answer:
            'No. SimplPDF copies the pages directly into the combined PDF document without re-encoding or lowering text or image resolution.',
        },
        {
          question: 'Do I need to create an account to merge PDF files?',
          answer:
            'No account or sign-up is required. All PDF merging tools on SimplPDF are free and available immediately.',
        },
      ],
      relatedHeading: 'Related PDF Tools',
      relatedTools: [
        { label: 'Split PDF', route: '/split', summary: 'Extract specific page ranges or split a PDF into separate files.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Shrink your merged PDF file size for faster email sharing.' },
        { label: 'Rotate PDF', route: '/rotate', summary: 'Fix sideways or upside-down pages by 90, 180, or 270 degrees.' },
        { label: 'PDF Workflows', route: '/workflows', summary: 'Automate Merge + Compress in a single multi-step pipeline.' },
      ],
    },
  },
  '/split': {
    path: '/split',
    title: 'Split PDF Online Free – Extract PDF Pages | SimplPDF',
    description:
      'Split PDF files by page ranges or extract individual pages online for free. Download clean separate PDFs or a bundled ZIP archive with SimplPDF.',
    canonicalPath: '/split',
    robots: 'index, follow',
    pageName: 'Split PDF',
    breadcrumbLabel: 'Split PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Splitter',
    guide: {
      introHeading: 'Split and Extract PDF Pages Online',
      introBody:
        'Large multi-chapter PDFs are easier to work with when you only keep the pages you need. With SimplPDF, you can split PDF online by custom page ranges or extract specific pages into either a single combined document or individual one-page PDFs bundled in a convenient ZIP download.',
      howToHeading: 'How to Split a PDF Online',
      steps: [
        'Upload one PDF file (up to 25 MB). SimplPDF automatically detects and displays the total page count.',
        'Choose "Split by page ranges" or "Extract pages", then enter ranges such as 1-3, 5, 7-9.',
        'Click "Split PDF" to generate your separated PDF files and download the resulting ZIP archive.',
      ],
      benefitsHeading: 'Why Use the SimplPDF Splitter?',
      benefits: [
        'Instant page count detection helps you plan exact split ranges before downloading.',
        'Switch between range-based splitting, combined extraction, or one PDF per page.',
        'Validates page boundaries automatically to prevent missing or out-of-range selections.',
        'Fast browser-compatible execution with zero software installation.',
      ],
      faqHeading: 'Split PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'How do I format page ranges when splitting a PDF?',
          answer:
            'Use commas and hyphens such as "1-3, 5, 7-9" to select continuous ranges or individual page numbers within the document.',
        },
        {
          question: 'Can I save every extracted page as its own separate PDF file?',
          answer:
            'Yes. Select "Extract pages" and check "Separate files (one PDF per page)" to download each page as an individual PDF inside a ZIP file.',
        },
        {
          question: 'Are my split PDF files stored after download?',
          answer:
            'No. SimplPDF handles documents ephemerally in memory or directly inside your browser and does not keep copies of your PDFs.',
        },
      ],
      relatedHeading: 'Related PDF Tools',
      relatedTools: [
        { label: 'Merge PDF', route: '/merge', summary: 'Recombine extracted pages or multiple PDF files into one document.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce the size of your split PDFs before sending or uploading.' },
        { label: 'PDF to JPG', route: '/to-jpg', summary: 'Convert selected PDF documents into shareable JPG images.' },
        { label: 'Edit PDF', route: '/edit', summary: 'Add footer page numbers or text stamps to extracted pages.' },
      ],
    },
  },
  '/compress': {
    path: '/compress',
    title: 'Compress PDF Online – Reduce PDF File Size Free | SimplPDF',
    description:
      'Reduce PDF file size online without losing clarity. Choose Fast, Balanced, or Maximum compression on SimplPDF for email and web uploads.',
    canonicalPath: '/compress',
    robots: 'index, follow',
    pageName: 'Compress PDF',
    breadcrumbLabel: 'Compress PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Compressor',
    guide: {
      introHeading: 'Reduce PDF File Size Without Losing Readability',
      introBody:
        'Oversized PDFs often fail email attachment limits or slow down online portal submissions. SimplPDF helps you compress PDF online by optimizing internal document streams and object structures while keeping your text, bookmarks, and page layout intact.',
      howToHeading: 'How to Compress a PDF File',
      steps: [
        'Drag and drop your PDF document (up to 25 MB) into the upload box.',
        'Pick a compression profile: Fast for quick processing, Balanced for everyday sharing, or Maximum for tight size reduction.',
        'Click "Compress PDF" to optimize the file and see the original size, output size, and percentage saved.',
      ],
      benefitsHeading: 'Benefits of SimplPDF Compression',
      benefits: [
        'Three selectable compression presets (Fast, Balanced, Maximum) to match your workflow.',
        'Transparent before-and-after file size metrics shown right after processing.',
        'Preserves document structure, page count, and selectable text without adding watermarks.',
        'Never inflates your file: if a file is already fully compressed, SimplPDF preserves the smaller size.',
      ],
      faqHeading: 'Compress PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Which compression level should I choose?',
          answer:
            'Balanced is ideal for most reports and forms. Choose Maximum when you need the smallest possible output size via full stream recompression, or Fast for quick stream packing.',
        },
        {
          question: 'Will compressing a PDF delete pages or alter text?',
          answer:
            'No. SimplPDF verifies that the output PDF preserves the exact same page count and readable document structure as your original file.',
        },
        {
          question: 'What if my PDF is already compressed?',
          answer:
            'If a PDF already uses dense internal compression and cannot be shrunk further, SimplPDF returns the optimal size cleanly without enlarging your file.',
        },
      ],
      relatedHeading: 'Related PDF Tools',
      relatedTools: [
        { label: 'Merge PDF', route: '/merge', summary: 'Combine multiple documents first, then compress the final file.' },
        { label: 'Split PDF', route: '/split', summary: 'Remove unnecessary pages to reduce document size even further.' },
        { label: 'PDF to Word', route: '/to-word', summary: 'Convert compact PDFs into editable Word documents.' },
        { label: 'PDF Workflows', route: '/workflows', summary: 'Chain Merge or Split directly into Compress PDF automatically.' },
      ],
    },
  },
  '/to-word': {
    path: '/to-word',
    title: 'PDF to Word Converter – Free PDF to DOCX Online | SimplPDF',
    description:
      'Convert PDF files into editable Microsoft Word (.docx) documents online for free. Extract text and paragraphs cleanly with SimplPDF.',
    canonicalPath: '/to-word',
    robots: 'index, follow',
    pageName: 'PDF to Word',
    breadcrumbLabel: 'PDF to Word',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Converter',
    guide: {
      introHeading: 'Convert PDF Documents into Editable Word Files',
      introBody:
        'Need to update wording, reuse sections, or edit a report saved as a PDF? SimplPDF turns text-based PDF files into standard Microsoft Word (.docx) documents so you can revise paragraphs directly in Word, Google Docs, or LibreOffice.',
      howToHeading: 'How to Convert PDF to Word (.docx)',
      steps: [
        'Select or drop a text-based PDF file (up to 25 MB) into the converter.',
        'Click "Convert to Word" to extract page lines, headings, and paragraph spacing.',
        'Download your generated .docx file and review original size, output size, and converted page count.',
      ],
      benefitsHeading: 'Why Convert PDF to Word on SimplPDF?',
      benefits: [
        'Outputs modern .docx files compatible with Microsoft Word, Google Docs, and Apple Pages.',
        'Preserves page breaks and natural top-to-bottom paragraph reading order.',
        'Detects image-only scanned PDFs clearly so you know immediately when OCR is needed.',
        'Free online conversion with no registration or email address required.',
      ],
      faqHeading: 'PDF to Word Frequently Asked Questions',
      faqs: [
        {
          question: 'What format does the converted Word file use?',
          answer:
            'SimplPDF exports standard .docx documents that open cleanly in Microsoft Word, Google Docs, and LibreOffice Writer.',
        },
        {
          question: 'Can I convert a scanned image-only PDF to Word?',
          answer:
            'Text-based PDFs convert directly. If a PDF contains only scanned images with no embedded text layer, SimplPDF notifies you that optical character recognition (OCR) is required.',
        },
        {
          question: 'Is there a file size limit for PDF to Word conversion?',
          answer:
            'You can convert individual PDF documents up to 25 MB per file at no cost.',
        },
      ],
      relatedHeading: 'Related PDF Converters',
      relatedTools: [
        { label: 'Word to PDF', route: '/word-to-pdf', summary: 'Convert finished .docx Word documents back into portable PDFs.' },
        { label: 'PDF to Excel', route: '/to-excel', summary: 'Extract structured tabular data from PDFs into Excel spreadsheets.' },
        { label: 'PDF to PowerPoint', route: '/to-ppt', summary: 'Turn PDF pages into editable .pptx presentation slides.' },
        { label: 'Edit PDF', route: '/edit', summary: 'Add text stamps and page numbers directly without converting.' },
      ],
    },
  },
  '/to-excel': {
    path: '/to-excel',
    title: 'PDF to Excel Converter – Extract Tables to XLSX | SimplPDF',
    description:
      'Extract PDF tables and structured columns into Microsoft Excel (.xlsx) spreadsheets online for free with SimplPDF.',
    canonicalPath: '/to-excel',
    robots: 'index, follow',
    pageName: 'PDF to Excel',
    breadcrumbLabel: 'PDF to Excel',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Converter',
    guide: {
      introHeading: 'Extract PDF Tables into Editable Excel Spreadsheets',
      introBody:
        'Manually retyping numbers from financial statements, price lists, or invoices takes time and invites typos. SimplPDF aligns text coordinates from your PDF pages into organized columns inside a standard Microsoft Excel (.xlsx) workbook.',
      howToHeading: 'How to Convert PDF to Excel (.xlsx)',
      steps: [
        'Upload your PDF file containing tables or structured rows (up to 25 MB).',
        'Click "Convert to Excel" to parse horizontal lines and column positions across every page.',
        'Download your .xlsx spreadsheet containing the "Extracted Data" worksheet with auto-sized columns.',
      ],
      benefitsHeading: 'Advantages of SimplPDF PDF to Excel',
      benefits: [
        'Detects horizontal column alignment automatically to keep table cells separated.',
        'Generates clean .xlsx files ready for Microsoft Excel, Google Sheets, and CSV export.',
        'Automatically adjusts column widths so extracted headers and values are easy to read.',
        'Works entirely online without installing spreadsheet plugins.',
      ],
      faqHeading: 'PDF to Excel Frequently Asked Questions',
      faqs: [
        {
          question: 'How does SimplPDF organize PDF data in Excel?',
          answer:
            'SimplPDF reads word coordinates on each page, clusters aligned X positions into spreadsheet columns, and writes every row into an "Extracted Data" worksheet.',
        },
        {
          question: 'Which spreadsheet programs support the downloaded file?',
          answer:
            'The exported .xlsx format works in Microsoft Excel, Google Sheets, Apple Numbers, and LibreOffice Calc.',
        },
        {
          question: 'Can I extract tables from just specific PDF pages?',
          answer:
            'Yes. You can use Split PDF first—or build a Split + PDF to Excel pipeline on the Workflows page—to convert only the pages containing your table.',
        },
      ],
      relatedHeading: 'Related PDF Converters',
      relatedTools: [
        { label: 'Excel to PDF', route: '/excel-to-pdf', summary: 'Convert .xlsx spreadsheets back into clean landscape PDF pages.' },
        { label: 'PDF to Word', route: '/to-word', summary: 'Turn full PDF documents into editable .docx Word files.' },
        { label: 'Split PDF', route: '/split', summary: 'Isolate invoice or statement pages before exporting to Excel.' },
        { label: 'PDF Workflows', route: '/workflows', summary: 'Chain Split PDF and PDF to Excel into one automated run.' },
      ],
    },
  },
  '/to-ppt': {
    path: '/to-ppt',
    title: 'PDF to PowerPoint – Convert PDF to PPTX Online | SimplPDF',
    description:
      'Convert PDF documents into editable Microsoft PowerPoint (.pptx) presentations online for free with SimplPDF.',
    canonicalPath: '/to-ppt',
    robots: 'index, follow',
    pageName: 'PDF to PowerPoint',
    breadcrumbLabel: 'PDF to PowerPoint',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Converter',
    guide: {
      introHeading: 'Turn PDF Pages into Editable PowerPoint Slides',
      introBody:
        'When slide decks or handouts are distributed as PDFs, editing bullets and headings for your next presentation is difficult without converting formats. SimplPDF transforms PDF pages into a clean .pptx PowerPoint deck so you can customize slides easily.',
      howToHeading: 'How to Convert PDF to PowerPoint',
      steps: [
        'Upload your PDF document (up to 25 MB) into the upload area.',
        'Click "Convert to PowerPoint" to map extracted PDF pages onto individual presentation slides.',
        'Download the generated .pptx file and open it in PowerPoint, Google Slides, or Keynote.',
      ],
      benefitsHeading: 'Key Features of PDF to PowerPoint',
      benefits: [
        'Creates one structured PowerPoint slide per PDF page automatically.',
        'Outputs standard .pptx files compatible with major presentation software.',
        'Saves hours compared to copying and pasting slide text manually.',
      ],
      faqHeading: 'PDF to PowerPoint FAQs',
      faqs: [
        {
          question: 'Can I edit the slides after converting PDF to PPTX?',
          answer:
            'Yes. Each page is exported into a standard .pptx slide deck that you can edit in Microsoft PowerPoint or Google Slides.',
        },
        {
          question: 'Is there any watermark added to the presentation?',
          answer: 'No. SimplPDF exports clean slides without watermarks or usage limits.',
        },
        {
          question: 'Can I also convert PowerPoint back to PDF?',
          answer: 'Yes. Use our PowerPoint to PDF tool to turn .pptx decks back into portable PDFs.',
        },
      ],
      relatedHeading: 'Related Presentation & Office Tools',
      relatedTools: [
        { label: 'PowerPoint to PDF', route: '/ppt-to-pdf', summary: 'Convert .pptx slides back into shareable PDF files.' },
        { label: 'PDF to Word', route: '/to-word', summary: 'Convert PDF reports into editable Word documents.' },
        { label: 'PDF to JPG', route: '/to-jpg', summary: 'Export each PDF page as a high-resolution JPG image.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce presentation PDF file sizes before emailing.' },
      ],
    },
  },
  '/word-to-pdf': {
    path: '/word-to-pdf',
    title: 'Word to PDF Converter – Convert DOCX to PDF Free | SimplPDF',
    description:
      'Convert Microsoft Word (.docx) files to clean, consistent PDF documents online for free. Fast, private DOCX to PDF conversion on SimplPDF.',
    canonicalPath: '/word-to-pdf',
    robots: 'index, follow',
    pageName: 'Word to PDF',
    breadcrumbLabel: 'Word to PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Document Converter',
    guide: {
      introHeading: 'Convert Word (.docx) Documents to PDF',
      introBody:
        'Sharing a resume, contract, or assignment in Word format can lead to broken fonts or shifted margins on different devices. Converting DOCX to PDF locks in a universal document format that looks consistent across desktop and mobile screens.',
      howToHeading: 'How to Convert Word to PDF Online',
      steps: [
        'Select or drag a .docx Word file (up to 25 MB) into the uploader.',
        'Click "Convert to PDF" to format your document text and paragraphs onto crisp PDF pages.',
        'Download your finished PDF immediately with zero watermarks.',
      ],
      benefitsHeading: 'Why Convert DOCX to PDF with SimplPDF?',
      benefits: [
        'Universal PDF output ideal for job applications, contracts, and printing.',
        'Zero desktop office suite required to create clean PDFs from .docx files.',
        'Fast processing with private, ephemeral document handling.',
      ],
      faqHeading: 'Word to PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Which Word file format is supported?',
          answer: 'Upload standard Microsoft Word .docx documents up to 25 MB.',
        },
        {
          question: 'Can I add a password or signature after converting to PDF?',
          answer: 'Yes. After downloading your PDF, you can open Sign PDF or Protect PDF right on SimplPDF.',
        },
        {
          question: 'Is this Word to PDF converter free?',
          answer: 'Yes, converting .docx files to PDF on SimplPDF is completely free with no sign-up.',
        },
      ],
      relatedHeading: 'Related Conversion & PDF Tools',
      relatedTools: [
        { label: 'PDF to Word', route: '/to-word', summary: 'Convert PDF files back into editable Word (.docx) documents.' },
        { label: 'Sign PDF', route: '/sign', summary: 'Add your electronic signature to your newly created PDF.' },
        { label: 'Protect PDF', route: '/protect', summary: 'Lock your converted PDF with password encryption.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Combine your converted PDF with appendices or cover sheets.' },
      ],
    },
  },
  '/excel-to-pdf': {
    path: '/excel-to-pdf',
    title: 'Excel to PDF Converter – Convert XLSX to PDF | SimplPDF',
    description:
      'Convert Excel (.xlsx) spreadsheets into clean, printable PDF tables online for free. Preserve rows and columns clearly with SimplPDF.',
    canonicalPath: '/excel-to-pdf',
    robots: 'index, follow',
    pageName: 'Excel to PDF',
    breadcrumbLabel: 'Excel to PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Document Converter',
    guide: {
      introHeading: 'Convert Excel Spreadsheets (.xlsx) into Readable PDFs',
      introBody:
        'Spreadsheets often wrap awkwardly when printed or opened on mobile devices. SimplPDF converts .xlsx Excel sheets into clean landscape PDF pages so colleagues and clients can read tables clearly without modifying formulas or cells.',
      howToHeading: 'How to Convert Excel to PDF',
      steps: [
        'Upload your .xlsx Excel workbook (up to 25 MB).',
        'Click "Convert to PDF" to lay out rows and columns neatly across PDF pages.',
        'Download the formatted PDF ready for sharing or archiving.',
      ],
      benefitsHeading: 'Benefits of Converting XLSX to PDF',
      benefits: [
        'Landscape page formatting helps wide spreadsheet tables fit comfortably.',
        'Prevents accidental formula or cell edits by recipients.',
        'Runs directly in your browser without Microsoft Excel installed.',
      ],
      faqHeading: 'Excel to PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'What Excel files are supported?',
          answer: 'SimplPDF converts modern Microsoft Excel .xlsx files up to 25 MB.',
        },
        {
          question: 'Can I extract PDF tables back into Excel later?',
          answer: 'Yes. Use our PDF to Excel converter to pull table rows from PDFs back into .xlsx format.',
        },
        {
          question: 'Are my spreadsheet numbers stored online?',
          answer: 'No. Files are processed ephemerally and are not permanently stored.',
        },
      ],
      relatedHeading: 'Related Spreadsheet & PDF Tools',
      relatedTools: [
        { label: 'PDF to Excel', route: '/to-excel', summary: 'Extract tabular data from PDF files into .xlsx spreadsheets.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Shrink large financial PDFs for faster sharing.' },
        { label: 'Watermark PDF', route: '/watermark', summary: 'Stamp CONFIDENTIAL or DRAFT across exported financial PDFs.' },
        { label: 'Protect PDF', route: '/protect', summary: 'Password-protect sensitive spreadsheet reports.' },
      ],
    },
  },
  '/ppt-to-pdf': {
    path: '/ppt-to-pdf',
    title: 'PowerPoint to PDF – Convert PPTX Slides to PDF | SimplPDF',
    description:
      'Convert PowerPoint (.pptx) presentations to portable PDF handouts online for free with SimplPDF. Fast conversion with no software install.',
    canonicalPath: '/ppt-to-pdf',
    robots: 'index, follow',
    pageName: 'PowerPoint to PDF',
    breadcrumbLabel: 'PowerPoint to PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Document Converter',
    guide: {
      introHeading: 'Convert PowerPoint (.pptx) Presentations to PDF',
      introBody:
        'Sending a PowerPoint deck as a PDF guarantees recipients can view every slide reliably without needing presentation software installed. SimplPDF converts .pptx slides into compact, portable PDF pages in seconds.',
      howToHeading: 'How to Convert PowerPoint to PDF',
      steps: [
        'Select or drop your .pptx presentation file (up to 25 MB).',
        'Click "Convert to PDF" to transform each slide into a PDF page.',
        'Download your presentation PDF for easy distribution or printing.',
      ],
      benefitsHeading: 'Why Convert PPTX to PDF with SimplPDF?',
      benefits: [
        'Creates universal PDF slide handouts readable on phones, tablets, and desktops.',
        'No PowerPoint license or desktop application needed.',
        'Quick workflow integration with PDF compression and watermarking.',
      ],
      faqHeading: 'PowerPoint to PDF FAQs',
      faqs: [
        {
          question: 'Which PowerPoint format can I upload?',
          answer: 'Upload standard .pptx PowerPoint files up to 25 MB.',
        },
        {
          question: 'Does each PowerPoint slide become its own PDF page?',
          answer: 'Yes. Slides are rendered sequentially as individual pages inside the output PDF.',
        },
        {
          question: 'Can I shrink the converted presentation PDF?',
          answer: 'Yes. Open Compress PDF right after converting to reduce file size.',
        },
      ],
      relatedHeading: 'Related Presentation Tools',
      relatedTools: [
        { label: 'PDF to PowerPoint', route: '/to-ppt', summary: 'Convert PDF decks back into editable .pptx slides.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce slide deck PDF size for email attachments.' },
        { label: 'Watermark PDF', route: '/watermark', summary: 'Add presentation watermarks across every slide page.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Combine slide handouts with supporting PDF reports.' },
      ],
    },
  },
  '/edit': {
    path: '/edit',
    title: 'Edit PDF Online Free – Add Text & Page Numbers | SimplPDF',
    description:
      'Add custom text stamps, headers, colors, and automatic footer page numbers to your PDF online for free using SimplPDF.',
    canonicalPath: '/edit',
    robots: 'index, follow',
    pageName: 'Edit PDF',
    breadcrumbLabel: 'Edit PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Editor',
    guide: {
      introHeading: 'Add Text Annotations and Page Numbers to Any PDF',
      introBody:
        'Whether you need to stamp a document "APPROVED", label a header across specific pages, or add "Page 1 of N" numbering to a compiled report, SimplPDF lets you edit PDF online quickly without heavy desktop software.',
      howToHeading: 'How to Edit a PDF Document',
      steps: [
        'Upload your PDF file (up to 25 MB) into the editor.',
        'Customize your text stamp, placement position, color, font size, target pages, and optional footer page numbering.',
        'Click "Save Edited PDF" to download your updated document immediately.',
      ],
      benefitsHeading: 'Editing Capabilities on SimplPDF',
      benefits: [
        'Position text stamps at Top Left, Top Right, Bottom Left, Bottom Right, or Center.',
        'Apply edits across all pages or specific page ranges like "1-3, 5".',
        'Enable automatic "Page X of N" footer numbering in one checkbox.',
      ],
      faqHeading: 'Edit PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Can I add page numbers without adding a text stamp?',
          answer:
            'Yes. Leave the text stamp field blank and keep "Add footer page numbers" checked to number your PDF cleanly.',
        },
        {
          question: 'Can I limit edits to only certain pages?',
          answer:
            'Yes. Enter specific pages or ranges (for example "1-2") in the Pages field, or leave "all" to update every page.',
        },
        {
          question: 'Does Edit PDF work on mobile devices?',
          answer: 'Yes. The editor works in mobile and desktop browsers with no downloads needed.',
        },
      ],
      relatedHeading: 'Related Editing & Security Tools',
      relatedTools: [
        { label: 'Watermark PDF', route: '/watermark', summary: 'Stamp semi-transparent diagonal or header watermarks.' },
        { label: 'Sign PDF', route: '/sign', summary: 'Draw or type an electronic signature onto your PDF.' },
        { label: 'Rotate PDF', route: '/rotate', summary: 'Fix page orientation before adding stamps or page numbers.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Merge PDFs first, then add continuous page numbers with Edit PDF.' },
      ],
    },
  },
  '/to-jpg': {
    path: '/to-jpg',
    title: 'PDF to JPG Converter – Convert PDF Pages to Images | SimplPDF',
    description:
      'Convert PDF pages to high-quality JPG images online at 100, 150, or 200 DPI. Single-page JPG or multi-page ZIP download on SimplPDF.',
    canonicalPath: '/to-jpg',
    robots: 'index, follow',
    pageName: 'PDF to JPG',
    breadcrumbLabel: 'PDF to JPG',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Image Converter',
    guide: {
      introHeading: 'Render PDF Pages as Crisp JPG Images',
      introBody:
        'Converting PDF pages into JPG images makes it simple to embed document previews into slides, web pages, or chat apps. SimplPDF lets you choose output resolution from 100 to 200 DPI and downloads single pages directly as JPG or multi-page documents as a clean ZIP bundle.',
      howToHeading: 'How to Convert PDF to JPG',
      steps: [
        'Upload your PDF file (up to 25 MB) into the converter.',
        'Select your preferred image quality: Standard (100 DPI), High (150 DPI), or Ultra (200 DPI).',
        'Click "Convert to JPG" to render every page and download your image or ZIP archive.',
      ],
      benefitsHeading: 'Why Use SimplPDF for PDF to JPG?',
      benefits: [
        'Three DPI presets so you can balance sharp detail with compact image size.',
        'Single-page PDFs download straight as a .jpg image; multi-page PDFs bundle neatly into a ZIP.',
        'Instant browser-compatible rendering with zero software installs.',
      ],
      faqHeading: 'PDF to JPG Frequently Asked Questions',
      faqs: [
        {
          question: 'Which DPI setting should I select?',
          answer:
            '150 DPI (High) works well for most web and document previews. Choose 200 DPI for fine text detail or 100 DPI for smaller image files.',
        },
        {
          question: 'How are multi-page PDFs delivered?',
          answer:
            'Each page is rendered as its own numbered JPG image and packaged together in a single downloadable ZIP file.',
        },
        {
          question: 'Can I turn JPG images back into a PDF?',
          answer: 'Yes. Use our JPG to PDF tool to combine JPG and PNG images into a PDF.',
        },
      ],
      relatedHeading: 'Related Image & PDF Tools',
      relatedTools: [
        { label: 'JPG to PDF', route: '/jpg-to-pdf', summary: 'Combine JPG and PNG photos into a multi-page PDF document.' },
        { label: 'Split PDF', route: '/split', summary: 'Extract specific PDF pages before converting them to JPG.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce PDF size instead of converting to images.' },
        { label: 'Rotate PDF', route: '/rotate', summary: 'Straighten tilted PDF pages before rendering JPGs.' },
      ],
    },
  },
  '/jpg-to-pdf': {
    path: '/jpg-to-pdf',
    title: 'JPG to PDF Converter – Images to PDF Online Free | SimplPDF',
    description:
      'Convert JPG and PNG images to PDF online with custom page size, orientation, and margins. Combine multiple photos into one PDF on SimplPDF.',
    canonicalPath: '/jpg-to-pdf',
    robots: 'index, follow',
    pageName: 'JPG to PDF',
    breadcrumbLabel: 'JPG to PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Image Converter',
    guide: {
      introHeading: 'Convert JPG and PNG Photos into a Single PDF',
      introBody:
        'Sending ten separate receipt photos or scanned pages as loose images is messy. SimplPDF combines your JPG and PNG files into one organized PDF document with customizable A4, US Letter, or exact-fit page dimensions, portrait or landscape orientation, and clean margins.',
      howToHeading: 'How to Convert Images to PDF',
      steps: [
        'Drag and drop one or more JPG or PNG images (up to 25 MB each) into the upload box.',
        'Adjust layout settings including Page Size (A4, US Letter, or Fit), Orientation, and Margins.',
        'Click "Convert to PDF" to generate and download your multi-page PDF file.',
      ],
      benefitsHeading: 'Features of SimplPDF Image-to-PDF Converter',
      benefits: [
        'Supports both JPG/JPEG and PNG uploads in the same batch.',
        'Auto orientation matches each photo’s aspect ratio automatically.',
        'Clean margin controls (None, Small, Normal) for print-ready PDF sheets.',
      ],
      faqHeading: 'JPG to PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Can I combine PNG and JPG images in one PDF?',
          answer: 'Yes. Select multiple .jpg, .jpeg, or .png files together and SimplPDF places each image on its own PDF page.',
        },
        {
          question: 'What does "Fit to Image Size" do?',
          answer: 'It sizes each PDF page to match the exact dimensions of the image with no extra whitespace.',
        },
        {
          question: 'Can I compress the resulting photo PDF afterward?',
          answer: 'Yes. Run your generated PDF through Compress PDF if you need a smaller email attachment.',
        },
      ],
      relatedHeading: 'Related Image & PDF Tools',
      relatedTools: [
        { label: 'PDF to JPG', route: '/to-jpg', summary: 'Convert PDF pages back into individual JPG images.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce image-heavy PDF sizes after converting.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Combine your new photo PDF with existing PDF documents.' },
        { label: 'Rotate PDF', route: '/rotate', summary: 'Rotate sideways scanned pages quickly.' },
      ],
    },
  },
  '/sign': {
    path: '/sign',
    title: 'Sign PDF Online Free – Electronic Signature Tool | SimplPDF',
    description:
      'Draw or type your electronic signature and place it onto any PDF page online for free. Fast, private PDF signing in your browser with SimplPDF.',
    canonicalPath: '/sign',
    robots: 'index, follow',
    pageName: 'Sign PDF',
    breadcrumbLabel: 'Sign PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Signing',
    guide: {
      introHeading: 'Sign PDF Documents Electronically Without Printing',
      introBody:
        'Printing, signing with ink, and scanning paperwork back onto your computer wastes paper and time. SimplPDF lets you draw a signature using your mouse or touchscreen—or type your name in signature script—and stamp it neatly onto selected PDF pages.',
      howToHeading: 'How to Sign a PDF Online',
      steps: [
        'Upload the PDF contract, form, or agreement you need to sign (up to 25 MB).',
        'Draw your signature on the signature canvas or type your name, then choose placement and target pages.',
        'Click "Sign PDF" to embed your signature and download the signed PDF file.',
      ],
      benefitsHeading: 'Why Sign PDFs with SimplPDF?',
      benefits: [
        'Smooth touch and mouse drawing pad plus instant typed script option.',
        'Place signatures cleanly in Bottom Right, Bottom Left, Bottom Center, or Page Center.',
        'Apply to every page or just a single signature page (for example page "1").',
      ],
      faqHeading: 'Sign PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Can I draw my signature on a phone or tablet?',
          answer: 'Yes. The signature pad supports touch and stylus pointer input on mobile devices as well as desktop mice.',
        },
        {
          question: 'Can I sign only the last page of a multi-page PDF?',
          answer: 'Yes. Enter the exact page number in the Pages field instead of "all".',
        },
        {
          question: 'Are my signature images saved on SimplPDF servers?',
          answer: 'No. Your signature image is applied only during the active conversion and is not stored.',
        },
      ],
      relatedHeading: 'Related Security & Editing Tools',
      relatedTools: [
        { label: 'Protect PDF', route: '/protect', summary: 'Encrypt signed contracts with a password before sending.' },
        { label: 'Edit PDF', route: '/edit', summary: 'Add dates, approval labels, or footer page numbers.' },
        { label: 'Watermark PDF', route: '/watermark', summary: 'Mark signed copies as CONFIDENTIAL or COPY.' },
        { label: 'Word to PDF', route: '/word-to-pdf', summary: 'Convert .docx agreements to PDF before signing.' },
      ],
    },
  },
  '/watermark': {
    path: '/watermark',
    title: 'Add Watermark to PDF Online Free | SimplPDF',
    description:
      'Stamp custom text watermarks across PDF pages with adjustable placement, color, font size, and opacity. Free online PDF watermark tool by SimplPDF.',
    canonicalPath: '/watermark',
    robots: 'index, follow',
    pageName: 'Watermark PDF',
    breadcrumbLabel: 'Watermark PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Watermark',
    guide: {
      introHeading: 'Protect Branding and Status with Custom PDF Watermarks',
      introBody:
        'Marking drafts, confidential proposals, or copyrighted handouts helps prevent misuse and clarifies document status. SimplPDF lets you customize watermark text, diagonal or header/footer placement, color, opacity, and font size across every page.',
      howToHeading: 'How to Add a Watermark to a PDF',
      steps: [
        'Upload your PDF document (up to 25 MB) into the watermark tool.',
        'Enter your watermark label (such as CONFIDENTIAL or DRAFT) and adjust placement, color, opacity, and font size.',
        'Click "Add Watermark" to download your watermarked PDF immediately.',
      ],
      benefitsHeading: 'Watermark Customization Options',
      benefits: [
        'Supports Diagonal Center, Top Header, and Bottom Footer placements.',
        'Fine-grained opacity slider (10% to 90%) keeps underlying text readable.',
        'Adjustable font sizes from 16 pt to 84 pt in Gray, Red, Blue, or Dark Charcoal.',
      ],
      faqHeading: 'Watermark PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Will a watermark cover up the text on my PDF?',
          answer:
            'By adjusting opacity (default 30%), your watermark stays clearly visible without obscuring underlying paragraphs or tables.',
        },
        {
          question: 'Does the watermark apply to all pages?',
          answer: 'Yes. SimplPDF stamps your chosen text consistently across every page of the document.',
        },
        {
          question: 'Can I combine watermarking with password protection?',
          answer: 'Yes. After adding your watermark, open Protect PDF to encrypt the file with a password.',
        },
      ],
      relatedHeading: 'Related Editing & Security Tools',
      relatedTools: [
        { label: 'Edit PDF', route: '/edit', summary: 'Add targeted stamps or page numbers on specific pages.' },
        { label: 'Protect PDF', route: '/protect', summary: 'Lock watermarked files with password protection.' },
        { label: 'Sign PDF', route: '/sign', summary: 'Add your electronic signature to finalized documents.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Optimize file size after adding watermarks.' },
      ],
    },
  },
  '/rotate': {
    path: '/rotate',
    title: 'Rotate PDF Pages Online Free – 90, 180 & 270 | SimplPDF',
    description:
      'Rotate all PDF pages or specific page ranges clockwise by 90, 180, or 270 degrees online for free with SimplPDF.',
    canonicalPath: '/rotate',
    robots: 'index, follow',
    pageName: 'Rotate PDF',
    breadcrumbLabel: 'Rotate PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Organizer',
    guide: {
      introHeading: 'Fix Sideways or Upside-Down PDF Pages in Seconds',
      introBody:
        'Scanners and mobile cameras often save landscape charts or receipts rotated 90 or 180 degrees. SimplPDF rotates either every page in your document or only specific page numbers clockwise without degrading image or text quality.',
      howToHeading: 'How to Rotate PDF Pages',
      steps: [
        'Upload your PDF document (up to 25 MB).',
        'Select a clockwise rotation angle (90°, 180°, or 270°) and specify "all" or targeted page ranges such as "1-3, 5".',
        'Click "Rotate PDF" to save the corrected page orientation to a new PDF.',
      ],
      benefitsHeading: 'Why Rotate PDFs with SimplPDF?',
      benefits: [
        'Rotate only affected pages while leaving upright pages untouched.',
        'Lossless rotation updates PDF page orientation metadata without re-rendering text.',
        'Instant downloads with zero watermarks or page limits under 300 pages.',
      ],
      faqHeading: 'Rotate PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'How do I rotate a page counter-clockwise by 90 degrees?',
          answer: 'Select "270° Clockwise", which rotates the page the equivalent of 90 degrees counter-clockwise.',
        },
        {
          question: 'Can I rotate just one sideways page in a 20-page PDF?',
          answer: 'Yes. Enter that single page number in the "Pages to rotate" input field.',
        },
        {
          question: 'Does rotating pages change file quality?',
          answer: 'No. SimplPDF updates page rotation cleanly while keeping all text and graphics intact.',
        },
      ],
      relatedHeading: 'Related Organization Tools',
      relatedTools: [
        { label: 'Merge PDF', route: '/merge', summary: 'Combine freshly rotated documents into one clean PDF.' },
        { label: 'Split PDF', route: '/split', summary: 'Extract or separate specific pages from a document.' },
        { label: 'JPG to PDF', route: '/jpg-to-pdf', summary: 'Convert photos into properly oriented PDF pages.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Shrink scanned PDF files after fixing orientation.' },
      ],
    },
  },
  '/html-to-pdf': {
    path: '/html-to-pdf',
    title: 'HTML to PDF Converter – Convert Webpages & HTML | SimplPDF',
    description:
      'Convert pasted HTML markup or uploaded .html files into formatted PDF documents online for free with SimplPDF.',
    canonicalPath: '/html-to-pdf',
    robots: 'index, follow',
    pageName: 'HTML to PDF',
    breadcrumbLabel: 'HTML to PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Document Converter',
    guide: {
      introHeading: 'Turn HTML Markup and Files into Clean PDF Documents',
      introBody:
        'Generating printable invoices, documentation snapshots, or formatted reports from HTML markup is fast with SimplPDF. Paste raw HTML directly into the editor or upload an .html/.htm file to convert headings, paragraphs, and lists into a clean PDF.',
      howToHeading: 'How to Convert HTML to PDF',
      steps: [
        'Paste your HTML markup in the code editor, or upload an .html or .htm file (up to 25 MB).',
        'Review your input—uploaded HTML files automatically override the text box preview.',
        'Click "Convert HTML to PDF" to generate and download your formatted webpage.pdf file.',
      ],
      benefitsHeading: 'Key Features of HTML to PDF',
      benefits: [
        'Supports both direct HTML snippet pasting and .html / .htm file uploads.',
        'Sanitizes markup safely to convert headings, body copy, and lists cleanly.',
        'Produces portable PDF documents ready for archiving or printing.',
      ],
      faqHeading: 'HTML to PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Can I upload a local .html file instead of pasting code?',
          answer: 'Yes. Upload any .html or .htm file using the file picker below the markup editor.',
        },
        {
          question: 'Are scripts inside HTML executed during conversion?',
          answer: 'No. SimplPDF safely parses structural markup without executing embedded scripts.',
        },
        {
          question: 'Is there a charge for converting HTML to PDF?',
          answer: 'No. The HTML to PDF converter is 100% free with no account required.',
        },
      ],
      relatedHeading: 'Related Conversion Tools',
      relatedTools: [
        { label: 'Word to PDF', route: '/word-to-pdf', summary: 'Convert Word .docx documents into PDF files.' },
        { label: 'Excel to PDF', route: '/excel-to-pdf', summary: 'Turn Excel .xlsx spreadsheets into clean PDFs.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce exported PDF file sizes for sharing.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Append generated HTML PDFs onto existing documents.' },
      ],
    },
  },
  '/unlock': {
    path: '/unlock',
    title: 'Unlock PDF Online – Remove PDF Password Free | SimplPDF',
    description:
      'Remove open password restrictions from authorized PDF files online for free using the document password on SimplPDF.',
    canonicalPath: '/unlock',
    robots: 'index, follow',
    pageName: 'Unlock PDF',
    breadcrumbLabel: 'Unlock PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Security',
    guide: {
      introHeading: 'Remove Known Password Protection from Your PDFs',
      introBody:
        'Typing a long password every time you open a bank statement, payslip, or archived invoice slows down everyday work. When you know the document password, SimplPDF removes the encryption cleanly so you can save an unlocked copy or process the PDF with other tools.',
      howToHeading: 'How to Unlock a Password-Protected PDF',
      steps: [
        'Upload your encrypted PDF file (up to 25 MB).',
        'Enter the current password that opens the PDF.',
        'Click "Unlock PDF" to decrypt the document and download the unlocked copy.',
      ],
      benefitsHeading: 'Why Use SimplPDF Unlock PDF?',
      benefits: [
        'Creates a standard, unencrypted PDF copy compatible with Merge, Split, and Compress.',
        'Passwords are used strictly in-memory for decryption and are never logged or saved.',
        'Instant download directly in your browser.',
      ],
      faqHeading: 'Unlock PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Do I need the current password to unlock a PDF?',
          answer:
            'Yes. SimplPDF respects document encryption and requires the authorized password to decrypt and save an unlocked copy.',
        },
        {
          question: 'Can I merge or compress the PDF after unlocking it?',
          answer: 'Yes. Once unlocked, the PDF works smoothly with every editing, splitting, and conversion tool.',
        },
        {
          question: 'Is my password saved anywhere?',
          answer: 'No. SimplPDF never logs or retains document passwords or decrypted files.',
        },
      ],
      relatedHeading: 'Related PDF Security Tools',
      relatedTools: [
        { label: 'Protect PDF', route: '/protect', summary: 'Add new password encryption to sensitive PDF files.' },
        { label: 'Sign PDF', route: '/sign', summary: 'Add an electronic signature once your PDF is unlocked.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Reduce file size on unlocked statements and reports.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Combine unlocked statements into one annual archive.' },
      ],
    },
  },
  '/protect': {
    path: '/protect',
    title: 'Protect PDF Online – Encrypt PDF with Password | SimplPDF',
    description:
      'Protect PDF files with a strong password online for free. Prevent unauthorized opening of confidential documents with SimplPDF.',
    canonicalPath: '/protect',
    robots: 'index, follow',
    pageName: 'Protect PDF',
    breadcrumbLabel: 'Protect PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Security',
    guide: {
      introHeading: 'Lock Confidential PDFs with Password Encryption',
      introBody:
        'Before emailing tax forms, HR files, contracts, or personal records, adding a password ensures only recipients who know the passphrase can open the document. SimplPDF encrypts your PDF right in the browser or ephemeral worker with no permanent storage.',
      howToHeading: 'How to Password-Protect a PDF',
      steps: [
        'Upload the PDF file you want to secure (up to 25 MB).',
        'Enter and confirm a strong password for opening the document.',
        'Click "Protect PDF" to download the encrypted PDF file.',
      ],
      benefitsHeading: 'Security Features on SimplPDF',
      benefits: [
        'Password confirmation check prevents accidental typos before encrypting.',
        'Zero password logging or persistent storage of protected documents.',
        'Compatible with standard PDF readers on Windows, macOS, iOS, and Android.',
      ],
      faqHeading: 'Protect PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'What happens if I forget the password I set?',
          answer:
            'SimplPDF does not store your password or keep unencrypted backups, so please record your password safely before sharing the encrypted PDF.',
        },
        {
          question: 'Can I remove the password later if needed?',
          answer: 'Yes. Use the Unlock PDF tool together with your password to save an unlocked copy.',
        },
        {
          question: 'Should I compress or edit my PDF before protecting it?',
          answer: 'Yes. Complete any merging, compressing, or signing steps first, then apply password protection as your final step.',
        },
      ],
      relatedHeading: 'Related PDF Security & Editing Tools',
      relatedTools: [
        { label: 'Unlock PDF', route: '/unlock', summary: 'Remove password protection using the document password.' },
        { label: 'Watermark PDF', route: '/watermark', summary: 'Stamp CONFIDENTIAL across pages before encrypting.' },
        { label: 'Sign PDF', route: '/sign', summary: 'Sign agreements before locking them with a password.' },
        { label: 'Privacy & Retention', route: '/privacy', summary: 'Read how SimplPDF handles files and encryption.' },
      ],
    },
  },
  '/workflows': {
    path: '/workflows',
    title: 'PDF Workflows – Automate Multi-Step PDF Tasks | SimplPDF',
    description:
      'Chain Merge, Split, Compress, PDF to Word, and PDF to Excel into reusable multi-step PDF workflows online with SimplPDF.',
    canonicalPath: '/workflows',
    robots: 'index, follow',
    pageName: 'PDF Workflows',
    breadcrumbLabel: 'Workflows',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'PDF Automation',
    guide: {
      introHeading: 'Automate Repeated PDF Tasks in One Pipeline',
      introBody:
        'Instead of downloading and re-uploading files between three separate tools, SimplPDF Workflows lets you chain up to 6 sequential steps—such as Merge + Compress, Split + Compress, or Merge + PDF to Word—in a single execution. Save reusable presets locally or sync them when signed in.',
      howToHeading: 'How to Run a PDF Workflow',
      steps: [
        'Upload one or more PDF files (up to 25 MB each, 50 MB total).',
        'Pick a built-in preset or add and reorder up to 6 custom steps (Merge, Split, Compress, PDF to Word, PDF to Excel).',
        'Click "Run Workflow" to execute every step sequentially and download the final PDF, DOCX, XLSX, or ZIP output.',
      ],
      benefitsHeading: 'Workflow Automation Benefits',
      benefits: [
        'Eliminates tedious manual file downloads between chained operations.',
        'Supports built-in presets and custom saved presets (local or account-synced).',
        'Validates step order automatically so multi-file merges and terminal conversions run cleanly.',
      ],
      faqHeading: 'PDF Workflows Frequently Asked Questions',
      faqs: [
        {
          question: 'How many steps can I add to a workflow?',
          answer: 'Each workflow supports up to 6 sequential processing steps.',
        },
        {
          question: 'Can I save my custom workflows to reuse later?',
          answer:
            'Yes. Presets save automatically in your browser storage, and if you sign in with a verified account, presets sync privately to your account.',
        },
        {
          question: 'Why must PDF to Word or PDF to Excel be the last step?',
          answer:
            'Converting a PDF into .docx or .xlsx changes its format from PDF to an Office document, so any PDF merge, split, or compress steps should come before conversion.',
        },
      ],
      relatedHeading: 'Individual Tools in Workflows',
      relatedTools: [
        { label: 'Merge PDF', route: '/merge', summary: 'Run standalone PDF merging without a multi-step pipeline.' },
        { label: 'Split PDF', route: '/split', summary: 'Split pages or extract custom ranges quickly.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Compress individual PDF files with size metrics.' },
        { label: 'PDF to Word', route: '/to-word', summary: 'Convert standalone PDFs into Word documents.' },
      ],
    },
  },
  '/summarize': {
    path: '/summarize',
    title: 'Summarize PDF Online – Extract Key Points & Stats | SimplPDF',
    description:
      'Analyze text-based PDFs to extract key takeaways, top keywords, word count, and estimated reading time online with SimplPDF.',
    canonicalPath: '/summarize',
    robots: 'index, follow',
    pageName: 'Summarize PDF',
    breadcrumbLabel: 'Summarize PDF',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Document Analysis',
    guide: {
      introHeading: 'Extract Key Takeaways and Reading Metrics from PDFs',
      introBody:
        'Skimming lengthy reports, manuals, or research papers takes valuable time. SimplPDF inspects text-based PDFs to calculate page count, word count, and estimated reading time while surfacing top keywords and representative takeaway sentences you can download as a .txt summary.',
      howToHeading: 'How to Summarize a PDF Document',
      steps: [
        'Drag and drop a text-based PDF file (up to 25 MB) into the analyzer.',
        'Click "Summarize PDF" to scan pages and score key sentences and topics.',
        'Read the summary right on screen or download the plain-text summary (.txt) file.',
      ],
      benefitsHeading: 'What the PDF Summarizer Provides',
      benefits: [
        'Instant page count, word count, and reading-time estimates.',
        'Extracts prominent topic keywords and structured bullet takeaways.',
        'One-click export to a clean .txt notes file.',
      ],
      faqHeading: 'Summarize PDF Frequently Asked Questions',
      faqs: [
        {
          question: 'Does Summarize PDF send my document to third-party AI training?',
          answer: 'No. SimplPDF extracts text and scores key sentences directly without training external models on your files.',
        },
        {
          question: 'Does it work on scanned PDFs?',
          answer: 'The summarizer works on PDFs that contain selectable text. Image-only scans require OCR text first.',
        },
        {
          question: 'Can I save the generated summary?',
          answer: 'Yes. Click "Download Summary (.txt)" to save all takeaways, keywords, and reading stats.',
        },
      ],
      relatedHeading: 'Related Document Tools',
      relatedTools: [
        { label: 'PDF to Word', route: '/to-word', summary: 'Export full PDF text into an editable Word document.' },
        { label: 'Split PDF', route: '/split', summary: 'Extract key chapters from long reports.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Shrink large research PDFs before sharing.' },
        { label: 'Edit PDF', route: '/edit', summary: 'Add notes, stamps, and page numbers directly on PDFs.' },
      ],
    },
  },
  '/mobile': {
    path: '/mobile',
    title: 'SimplPDF Mobile – Free PDF Tools on iOS & Android | SimplPDF',
    description:
      'Use SimplPDF on smartphones and tablets. Merge, compress, scan JPGs to PDF, edit, and sign PDFs directly from iOS and Android browsers.',
    canonicalPath: '/mobile',
    robots: 'index, follow',
    pageName: 'SimplPDF Mobile',
    breadcrumbLabel: 'Mobile',
    schemaType: 'WebPage',
  },
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy, File Retention & Terms | SimplPDF',
    description:
      'Learn how SimplPDF protects your documents with encrypted transport, browser-side processing, ephemeral memory handling, and clear terms.',
    canonicalPath: '/privacy',
    robots: 'index, follow',
    pageName: 'Privacy, Retention & Terms Policy',
    breadcrumbLabel: 'Privacy & Terms',
    schemaType: 'WebPage',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms of Service & Usage Guidelines | SimplPDF',
    description:
      'Read SimplPDF Terms of Service, permitted usage guidelines, technical file quotas, and privacy commitments.',
    canonicalPath: '/privacy',
    robots: 'index, follow',
    pageName: 'Terms of Service',
    breadcrumbLabel: 'Terms of Service',
    schemaType: 'WebPage',
  },
  '/retention': {
    path: '/retention',
    title: 'File Retention & Automatic Deletion Policy | SimplPDF',
    description:
      'Review how SimplPDF handles uploaded PDFs in memory with zero permanent disk storage and automatic temporary cleanup.',
    canonicalPath: '/privacy',
    robots: 'index, follow',
    pageName: 'File Retention Policy',
    breadcrumbLabel: 'File Retention',
    schemaType: 'WebPage',
  },
  '/sitemap-generator': {
    path: '/sitemap-generator',
    title: 'Free XML Sitemap Generator Online | SimplPDF',
    description:
      'Generate clean, valid XML sitemaps for your website online. Preview, copy, or download sitemap.xml for Google and Bing Webmaster Tools.',
    canonicalPath: '/sitemap-generator',
    robots: 'index, follow',
    pageName: 'XML Sitemap Generator',
    breadcrumbLabel: 'Sitemap Generator',
    schemaType: 'SoftwareApplication',
    applicationSubCategory: 'Webmaster Utility',
    guide: {
      introHeading: 'Generate Clean XML Sitemaps for Search Engines',
      introBody:
        'A valid sitemap.xml file helps search engines like Google and Bing discover your site URLs efficiently. Enter your domain URL below to preview, copy, or download a formatted XML sitemap template ready to customize for your site.',
      howToHeading: 'How to Create Your Sitemap XML',
      steps: [
        'Enter your full website base URL starting with https:// or http://.',
        'Inspect the live XML preview generated automatically with clean XML escaping.',
        'Copy the XML snippet or download sitemap.xml directly to upload to your web root.',
      ],
      benefitsHeading: 'Sitemap Generator Highlights',
      benefits: [
        'Instant client-side XML generation with protocol and URL validation.',
        'One-click copy to clipboard and direct sitemap.xml download.',
        'Produces standards-compliant http://www.sitemaps.org/schemas/sitemap/0.9 XML.',
      ],
      faqHeading: 'XML Sitemap Generator FAQs',
      faqs: [
        {
          question: 'Where should I place the downloaded sitemap.xml file?',
          answer: 'Upload sitemap.xml to the root directory of your website so it is accessible at https://yourdomain.com/sitemap.xml.',
        },
        {
          question: 'Where do I submit my sitemap after uploading it?',
          answer: 'Submit your sitemap URL inside Google Search Console and Bing Webmaster Tools.',
        },
        {
          question: 'Can I convert a site report or HTML page to PDF as well?',
          answer: 'Yes. Try our HTML to PDF tool to turn HTML snippets or files into PDF documents.',
        },
      ],
      relatedHeading: 'More SimplPDF Utilities',
      relatedTools: [
        { label: 'HTML to PDF', route: '/html-to-pdf', summary: 'Convert HTML markup or .html files into formatted PDFs.' },
        { label: 'Merge PDF', route: '/merge', summary: 'Combine documentation and reports into one PDF.' },
        { label: 'Compress PDF', route: '/compress', summary: 'Shrink PDF assets hosted on your website.' },
        { label: 'All PDF Tools', route: '/', summary: 'Return to the complete SimplPDF homepage.' },
      ],
    },
  },
  '/keyword-research': {
    path: '/keyword-research',
    title: 'PDF Keyword Research Reference | SimplPDF',
    description:
      'Browse common PDF search queries, intent categories, and phrase match ideas for document workflows on SimplPDF.',
    canonicalPath: '/keyword-research',
    robots: 'noindex, follow',
    pageName: 'PDF Keyword Research',
    breadcrumbLabel: 'Keyword Research',
    schemaType: 'WebPage',
  },
  '/user': {
    path: '/user',
    title: 'My Account Dashboard | SimplPDF',
    description: 'Manage your SimplPDF account profile, workflow presets, and preferences.',
    canonicalPath: '/user',
    robots: 'noindex, nofollow',
    pageName: 'Account Dashboard',
    breadcrumbLabel: 'Dashboard',
    schemaType: 'WebPage',
  },
  '/user/settings': {
    path: '/user/settings',
    title: 'Account Preferences & Tool Settings | SimplPDF',
    description: 'Manage default compression, language, and regional preferences for SimplPDF.',
    canonicalPath: '/user',
    robots: 'noindex, nofollow',
    pageName: 'Account Settings',
    breadcrumbLabel: 'Settings',
    schemaType: 'WebPage',
  },
  '/user/profile': {
    path: '/user/profile',
    title: 'Account Profile | SimplPDF',
    description: 'Manage your SimplPDF display name and connected authentication profile.',
    canonicalPath: '/user',
    robots: 'noindex, nofollow',
    pageName: 'Account Profile',
    breadcrumbLabel: 'Profile',
    schemaType: 'WebPage',
  },
  '/user/security': {
    path: '/user/security',
    title: 'Account Security | SimplPDF',
    description: 'Review your SimplPDF authentication and security settings.',
    canonicalPath: '/user',
    robots: 'noindex, nofollow',
    pageName: 'Account Security',
    breadcrumbLabel: 'Security',
    schemaType: 'WebPage',
  },
}

export function getSeoConfig(pathname: string): RouteSeoConfig {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ROUTE_SEO_MAP[normalized] || ROUTE_SEO_MAP['/']
}
