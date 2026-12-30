import { Download, FileSpreadsheet, FileText, Presentation, ShieldCheck } from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const ARTIFACTS = [
  {
    id: 'master_excel',
    title: 'CSE Political News Master Dataset (20 Sheets)',
    filename: 'CSE_Political_News_Master_Dataset.xlsx',
    type: 'XLSX',
    size: '12.4 MB',
    icon: FileSpreadsheet,
    description:
      'Comprehensive 20-sheet Excel workbook with cleaned trades, 141 political events, event-stock impact studies, Top 20 sensitivity rankings, and model metrics.',
  },
  {
    id: 'research_report',
    title: 'Academic Research Thesis (49 Sections)',
    filename: 'Final_Research_Report.docx',
    type: 'DOCX',
    size: '1.2 MB',
    icon: FileText,
    description:
      'Full-length academic dissertation covering Literature Review, Sri Lankan Political History, Market Model [-120, -21], Two-Stage NLP, and XGBoost Validation.',
  },
  {
    id: 'presentation',
    title: 'Research Presentation Deck (30 Slides)',
    filename: 'CSE_NewsPredict_Research_Presentation.pptx',
    type: 'PPTX',
    size: '2.8 MB',
    icon: Presentation,
    description:
      'Structured 30-slide deck for academic evaluation and oral defense covering quantitative findings, model comparisons, and live system demonstration.',
  },
  {
    id: 'viva_qa',
    title: 'Viva Defense Comprehensive Guide (40+ Q&As)',
    filename: 'Viva_Questions_and_Answers.docx',
    type: 'DOCX',
    size: '450 KB',
    icon: ShieldCheck,
    description:
      'Exhaustive examination guide across Methodology, Market Microstructure, NLP Classification, Time-Series ML, and Practical Limitations.',
  },
  {
    id: 'top_stocks',
    title: 'Top 20 Selected Stocks Dataset',
    filename: 'Top_20_Selected_Stocks.xlsx',
    type: 'XLSX',
    size: '380 KB',
    icon: FileSpreadsheet,
    description:
      'Rankings and sensitivity metrics for the 20 CSE equities exhibiting highest empirical responsiveness to political shocks.',
  },
  {
    id: 'events',
    title: 'Verified Political Events Dataset (2000–2025)',
    filename: 'Combined_Political_Events.xlsx',
    type: 'XLSX',
    size: '250 KB',
    icon: FileSpreadsheet,
    description:
      'Master catalog of 141 verified Sri Lankan political shocks: 66 Policy changes, 34 Political Arrests, and 41 Elections with source citations.',
  },
  {
    id: 'technical_doc',
    title: 'System Technical Architecture & API Manual',
    filename: 'Technical_Documentation.docx',
    type: 'DOCX',
    size: '620 KB',
    icon: FileText,
    description:
      'Software engineering manual detailing pipeline architecture, SQLite schema, FastAPI REST endpoints, and React frontend specifications.',
  },
  {
    id: 'user_guide',
    title: 'CSE NewsPredict User Operation Guide',
    filename: 'User_Guide.docx',
    type: 'DOCX',
    size: '510 KB',
    icon: FileText,
    description:
      'Step-by-step operator guide for running live news scans, inspecting stock event overlays, and executing custom scenario simulations.',
  },
];

export default function DownloadsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Academic Deliverables & Dataset Exports"
        description="Download verified research datasets, Excel workbooks, thesis documentation, and viva defense materials directly from the backend."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Downloads' }]}
      />

      <div className="grid gap-5 md:grid-cols-2">
        {ARTIFACTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-button bg-blue-ice text-blue-vibrant">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-text-primary">
                        {item.title}
                      </h3>
                      <span className="font-mono text-[11px] text-text-subtle">
                        {item.filename}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" size="sm">
                    {item.type} • {item.size}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-text-muted">{item.description}</p>
              </CardContent>

              <div className="border-t border-border bg-surface-subtle/40 px-5 py-3">
                <a
                  href={api.getDownloadUrl(item.id)}
                  download
                  className="transition-standard inline-flex items-center gap-2 rounded-button bg-blue-vibrant px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-cobalt"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {item.type}
                </a>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
