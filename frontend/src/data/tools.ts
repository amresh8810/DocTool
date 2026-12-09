export type ToolCategory =
  | 'workflows'
  | 'organize'
  | 'optimize'
  | 'convert'
  | 'edit'
  | 'security'
  | 'intelligence'

export interface PdfTool {
  id: string
  name: string
  category: ToolCategory
  description: string
  status: 'available' | 'coming-soon'
  route?: string
  icon: string
}

export const CATEGORIES: { key: 'all' | ToolCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'workflows', label: 'Workflows' },
  { key: 'organize', label: 'Organize PDF' },
  { key: 'optimize', label: 'Optimize PDF' },
  { key: 'convert', label: 'Convert PDF' },
  { key: 'edit', label: 'Edit PDF' },
  { key: 'security', label: 'PDF Security' },
  { key: 'intelligence', label: 'PDF Intelligence' },
]

export const TOOLS: PdfTool[] = [
  {
    id: 'merge',
    name: 'Merge PDF',
    category: 'organize',
    description: 'Combine PDFs in the order you want with the easiest PDF merger available.',
    status: 'available',
    route: '/merge',
    icon: 'merge',
  },
  {
    id: 'split',
    name: 'Split PDF',
    category: 'organize',
    description: 'Separate one page or a whole set for easy conversion into independent PDF files.',
    status: 'available',
    route: '/split',
    icon: 'split',
  },
  {
    id: 'compress',
    name: 'Compress PDF',
    category: 'optimize',
    description: 'Reduce file size while optimizing for maximal PDF quality.',
    status: 'available',
    route: '/compress',
    icon: 'compress',
  },
  {
    id: 'to-word',
    name: 'PDF to Word',
    category: 'convert',
    description: 'Easily convert your PDF files into easy to edit DOC and DOCX documents.',
    status: 'available',
    route: '/to-word',
    icon: 'pdf-to-word',
  },
  {
    id: 'to-ppt',
    name: 'PDF to PowerPoint',
    category: 'convert',
    description: 'Turn your PDF files into easy to edit PPT and PPTX slideshows.',
    status: 'available',
    route: '/to-ppt',
    icon: 'pdf-to-ppt',
  },
  {
    id: 'to-excel',
    name: 'PDF to Excel',
    category: 'convert',
    description: 'Pull data straight from PDFs into Excel spreadsheets in a few short seconds.',
    status: 'available',
    route: '/to-excel',
    icon: 'pdf-to-excel',
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    category: 'convert',
    description: 'Make DOC and DOCX files easy to read by converting them to PDF.',
    status: 'available',
    route: '/word-to-pdf',
    icon: 'word-to-pdf',
  },
  {
    id: 'ppt-to-pdf',
    name: 'PowerPoint to PDF',
    category: 'convert',
    description: 'Make PPT and PPTX slideshows easy to view by converting them to PDF.',
    status: 'available',
    route: '/ppt-to-pdf',
    icon: 'ppt-to-pdf',
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    category: 'convert',
    description: 'Make EXCEL spreadsheets easy to read by converting them to PDF.',
    status: 'available',
    route: '/excel-to-pdf',
    icon: 'excel-to-pdf',
  },
  {
    id: 'edit-tool',
    name: 'Edit PDF',
    category: 'edit',
    description: 'Add custom text stamps, headers, and automatic page numbers to your PDF.',
    status: 'available',
    route: '/edit',
    icon: 'edit',
  },
  {
    id: 'to-jpg',
    name: 'PDF to JPG',
    category: 'convert',
    description: 'Convert each PDF page into a JPG image or download all pages as a ZIP.',
    status: 'available',
    route: '/to-jpg',
    icon: 'pdf-to-jpg',
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    category: 'convert',
    description: 'Convert JPG and PNG images to PDF in seconds with orientation and margins.',
    status: 'available',
    route: '/jpg-to-pdf',
    icon: 'jpg-to-pdf',
  },
  {
    id: 'sign',
    name: 'Sign PDF',
    category: 'security',
    description: 'Draw or type your electronic signature and place it onto your PDF.',
    status: 'available',
    route: '/sign',
    icon: 'sign',
  },
  {
    id: 'watermark',
    name: 'Watermark',
    category: 'edit',
    description: 'Stamp custom text watermarks over your PDF with size, color, and opacity.',
    status: 'available',
    route: '/watermark',
    icon: 'watermark',
  },
  {
    id: 'rotate',
    name: 'Rotate PDF',
    category: 'organize',
    description: 'Rotate all or selected PDF pages by 90, 180, or 270 degrees clockwise.',
    status: 'available',
    route: '/rotate',
    icon: 'rotate',
  },
  {
    id: 'html-to-pdf',
    name: 'HTML to PDF',
    category: 'convert',
    description: 'Convert HTML markup or uploaded .html files into clean PDF documents.',
    status: 'available',
    route: '/html-to-pdf',
    icon: 'html-to-pdf',
  },
  {
    id: 'unlock',
    name: 'Unlock PDF',
    category: 'security',
    description: 'Remove PDF password security using the document password.',
    status: 'available',
    route: '/unlock',
    icon: 'unlock',
  },
  {
    id: 'protect',
    name: 'Protect PDF',
    category: 'security',
    description: 'Protect PDF files with a password to prevent unauthorized opening.',
    status: 'available',
    route: '/protect',
    icon: 'protect',
  },
  {
    id: 'workflow-builder',
    name: 'Create a Workflow',
    category: 'workflows',
    description: 'Automate repeated PDF tasks by chaining merge, split, compress, and convert steps.',
    status: 'available',
    route: '/workflows',
    icon: 'workflow',
  },
  {
    id: 'ai-summarize',
    name: 'Summarize PDF',
    category: 'intelligence',
    description: 'Extract key takeaways, topics, and reading stats from PDF documents.',
    status: 'available',
    route: '/summarize',
    icon: 'intelligence',
  },
  {
    id: 'sitemap-generator',
    name: 'Sitemap Generator',
    category: 'workflows',
    description: 'Generate automated XML sitemaps for your website to improve search engine crawling and keyword indexing.',
    status: 'available',
    route: '/sitemap-generator',
    icon: 'sitemap',
  },
]
